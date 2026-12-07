# Inventory lifecycle audit

**Scope:** stock creation/edit, cart availability checks, order reservations, payment commit, expiry, cancellation, failed delivery, returns, manual adjustment, monitoring and operational drift checks.  
**Method:** static source inspection of the current checkout at `main` / `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`; no database calls, tests, or runtime flows executed.  
**Coverage:** 13 source files are listed in `extra-inventory-lifecycle-coverage.json`. This is a bounded subsystem audit, not proof of full inventory coverage.

## Ownership and data model

- `Product.stock` is numeric, required, minimum 0, default 0. `Product.reservedStock` is numeric, minimum 0, default 0. There is no schema rule that `reservedStock <= stock` (`backend/src/models/Product.ts:145-154`).
- `InventoryReservation` stores `(orderId, productId, qty, status, expiresAt, committedAt, releasedAt)` with status `ACTIVE | COMMITTED | RELEASED | EXPIRED`, a unique `(orderId, productId)` index, plus product and `(status, expiresAt)` indexes. Quantity has minimum 1 (`backend/src/models/InventoryReservation.ts:3-45`).
- `InventoryAdjustment` stores only restore adjustments (`CANCELLED | RETURNED`, type `RESTORE`) and a unique `uniqueKey`; current key is `${orderId}:${reason}` (`backend/src/models/InventoryAdjustment.ts:3-45`, `inventoryReservationService.ts:265-325`). It is not a general ledger for manual stock edits, receipts, shrinkage, or reconciliation.

## Order inventory path

### Stock reservation

`createOrderFromCart` runs in a Mongo transaction and calls `reserveForOrder` after it constructs the order. COD reservations get a 48-hour TTL; other order-builder payments get 20 minutes (`backend/src/domains/operations/services/orderBuilder.ts:665-674`). Payment-intent setup refreshes an existing active reservation for 20 minutes (`backend/src/domains/payments/services/paymentIntentService.ts:220-244`). Webhook capture has another reserve-and-commit path, refreshing for 30 minutes before commit (`backend/src/domains/payments/services/webhookProcessor.ts:370-405`). Payment reconciliation and verification controller also call reserve/commit (`paymentReconciliationService.ts:233-240`, `verificationController.ts:162-169`). The shared reservation default is 15 minutes when a caller does not pass TTL (`inventoryReservationService.ts:26-35`).

`reserveForOrder` rejects missing product IDs and non-finite/non-positive normalized quantities. It upserts a single reservation row for each product. New reservations increment `Product.reservedStock` only when an atomic predicate `stock - ifNull(reservedStock,0) >= qty` succeeds. A failed product update deletes the newly created reservation in the caller's transaction and throws a 409 conflict (`inventoryReservationService.ts:36-60,121-148`).

Existing ACTIVE rows refresh expiry and replace `qty` without changing `reservedStock` (`inventoryReservationService.ts:69-79`). This is safe only if order line quantities are immutable after the first reservation. The service does not enforce or adjust that invariant. Existing COMMITTED rows are treated as already handled. RELEASED/EXPIRED rows are conditionally reactivated; the service increments reserved stock using the same guard and reverts the row to RELEASED if insufficient stock is found (`inventoryReservationService.ts:82-116`). Unknown status does not mutate and continues, which can make the overall method return `{reserved:true}` despite an unsupported row state.

### Commit

`commitReservationsForOrder` reads ACTIVE reservations, conditionally changes each to COMMITTED, then decrements both `Product.stock` and `Product.reservedStock` under guards requiring each counter to cover the quantity. If Product update fails, it reverts the reservation to ACTIVE and throws 409 (`inventoryReservationService.ts:152-208`). No ACTIVE rows returns `{committed:false}`; callers decide whether prior COMMITTED records are sufficient evidence of a previous commit.

The payment webhook commits inventory before finalizing the order PAID state, within the webhook processing transaction; if stock cannot be reserved/committed after a capture, the payment flow has a captured-without-stock compensation path in `webhookProcessor.ts` (`webhookProcessor.ts:370-405` and the surrounding capture compensation path). This does not establish that every legacy payment route uses the same canonical transaction.

### Release and expiration

`releaseActiveReservationsForOrder` conditionally changes ACTIVE → RELEASED and subtracts the quantity from `reservedStock` using a Mongo pipeline expression clamped at zero (`inventoryReservationService.ts:210-263`). The state CAS makes repeated release/sweeper races no-op for the loser.

The production bootstrap calls `initializeInventoryReservationSweeper()` only outside test mode after transaction capability checks (`backend/src/index.ts:744-766`). It starts immediately and every 30 seconds, scans the oldest 50 expired ACTIVE reservations, then transactionally CASes each ACTIVE → EXPIRED and clamps the corresponding reserved stock counter down by the reservation quantity (`inventoryReservationSweeper.ts:10-99`). After 10 consecutive tick failures it calls `process.exit(1)` (`:17-18,80-90`). The computed worker ID is unused; there is no distributed lease, and `setInterval` has no in-flight guard, though per-row ACTIVE CAS limits duplicate release effects. There is no visible alert/retry backoff before the fatal threshold.

`GET /api/admin/ops/reservations/stuck` reports expired ACTIVE reservations only; it does not repair them (`backend/src/routes/adminOps.ts:57-80`). `GET /api/admin/ops/inventory/drift` compares `Product.reservedStock` against the sum of ACTIVE reservation quantities and reports differences; it does not repair them (`:82-123`). Ops metrics also compute drift and negative reserved-stock gauges (`backend/src/ops/opsMetrics.ts:105,195-207,298-310`).

### Cancellation, failed delivery and return

`orderStateService` updates order status and inventory inside the same transaction (`backend/src/domains/orders/services/orderStateService.ts`, transition transaction around lines 350-455):

- Cancellation from CREATED, CONFIRMED, PACKED or ASSIGNED releases ACTIVE reservations, then restores COMMITTED stock once with reason `CANCELLED`.
- IN_TRANSIT → FAILED releases any ACTIVE reservation; it does not restore committed stock at this point.
- FAILED → RETURNED releases any ACTIVE reservation and restores COMMITTED stock once with reason `RETURNED`.

`restoreCommittedReservationsOnce` records the adjustment first, increments stock for committed rows, then marks them RELEASED. A duplicate unique adjustment means the restore is treated as already completed; committed rows are marked RELEASED and the method returns `{restored:false}` (`inventoryReservationService.ts:265-325`). Order cancellation may subsequently initiate a paid-order refund after the transaction as a best-effort side effect; that refund result is not part of the inventory transaction (order state service post-commit path). This means inventory restoration and refund outcome can diverge temporarily.

A separate `inventoryService.restoreOnce` helper writes the same adjustment key then increments stock, but no production caller was found outside its definition. It does not update reservation statuses itself, so it should not be substituted for the reservation-aware method without an explicit caller transaction and state update (`backend/src/domains/orders/services/inventoryService.ts:19-69`).

## Manual stock mutation and low-stock alert path

Stock is set directly when creating/updating products in multiple admin paths: `backend/src/routes/admin.ts:196-305`, `backend/src/controllers/adminController.ts:1314-1350`, and catalog controller CRUD `backend/src/domains/catalog/controllers/productController.ts:304-405,472-500`. Some paths use `runValidators`; the admin PATCH path does not. None of the inspected updates atomically checks `new stock >= reservedStock`, creates an inventory adjustment/audit entry, reconciles active reservation quantities, or calls the reservation service. Since the model has no cross-field invariant, setting stock below reserved stock can make available quantity negative (`stock - reservedStock`), while cart checks and reservation guard behavior differ.

`StockMonitorService` defines low stock at `<10` and critical at `<3`, suppressing a new alert while an unread one exists (`backend/src/services/stockMonitorService.ts:15-67`). Repository search found no production call site for `evaluateStockLevel`; the service is therefore not established as an active low-stock alert mechanism. It receives `currentStock`, not available stock after reservations. No visible connection from product stock update, reservation commit, or restore invokes it.

## Concurrency and consistency assessment

- **Good controls observed:** atomic conditional reserve/decrement predicates, reservation state compare-and-set, transaction use at callers/bootstrap, unique per-order/product reservation, unique per-reason restoration, release clamp, and guarded commit.
- **Confirmed integrity risk:** ACTIVE reservation quantity can be overwritten without delta adjustment to `reservedStock`.
- **Confirmed gap:** direct admin stock edits can reduce stock below already reserved quantities; no compare-and-set or reserved-stock guard appears in inspected paths.
- **Multiple payment implementations:** webhook, reconciliation, verification and legacy routes are separate callers; all must be reconciled before describing a single payment/inventory contract.
- **Recovery is observational in admin ops:** stuck and drift endpoints report; no administrative repair workflow was found in these endpoints.
- **No reservation audit for manual changes:** ordinary stock edits do not produce `InventoryAdjustment` history.
- **TTL ambiguity:** caller TTLs differ (15m default, 20m online, 30m webhook reconciliation branch, 48h COD); verify these are intentional for all payment and COD transitions.

## Source ledger and status

Exact paths, line counts and audit status are recorded in `extra-inventory-lifecycle-coverage.json`. No behavior is runtime verified. Additional review is needed for all legacy payment routes, all stock mutation callers, transaction availability in deployed MongoDB, admin repair workflows, and the intended TTL policy.
