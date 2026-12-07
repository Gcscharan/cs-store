# Backend inventory, reservation and stock audit

Static source inspection only. No database or API runtime was invoked. Scope covers product stock fields and writers, cart stock checks, order reservation/commit/release/restore, reservation expiry, low-stock monitoring, admin drift diagnostics and app startup activation. This is a bounded source trace, not a whole-repository inventory audit.

## Data model and stock semantics

`backend/src/models/Product.ts:144-154` stores `stock` as required Number, minimum 0/default 0, and `reservedStock` as Number, minimum 0/default 0. The schema does not enforce `reservedStock <= stock`. Application availability in cart flows is `stock - reservedStock`; cart service rejects a requested quantity when this is below requested quantity (`backend/src/domains/cart/services/CartService.ts:146-153,218-234`). The cart check is a read-then-cart-write and does not reserve inventory, so checkout reservation remains the enforcement point under concurrency.

`InventoryReservation` (`backend/src/models/InventoryReservation.ts:1-54`) stores orderId, productId, qty, status (`ACTIVE|COMMITTED|RELEASED|EXPIRED`), expiry and lifecycle timestamps. Unique `(orderId,productId)` index enforces one reservation row per product per order; a `(status,expiresAt)` index supports expiry scans. `InventoryAdjustment` (`backend/src/models/InventoryAdjustment.ts:1-44`) stores only RESTORE records with reason CANCELLED/RETURNED and a unique `uniqueKey`, plus item quantities. It is an idempotency record for restoration, not a general append-only ledger for admin stock changes or receipts.

## Reservation creation and concurrency

`inventoryReservationService.reserveForOrder` (`backend/src/domains/orders/services/inventoryReservationService.ts:25-150`) requires a caller-supplied Mongo session. It normalizes quantity with `Number`, rejects non-finite/zero/negative values and missing product IDs, and sets expiry to supplied TTL or 15 minutes. For each item it upserts by `(orderId,productId)`, inserting ACTIVE reservation state. It then conditionally increments `Product.reservedStock` only when Mongo `$expr` verifies:

`stock - ifNull(reservedStock,0) >= requested quantity`

If the product guard fails, the reservation is deleted in-session, an inventory error is captured, and a 409 conflict is thrown. The unique compound index plus conditional update limits duplicate reservation rows and prevents overselling at reservation time. A simultaneous operation can still surface Mongo transaction/write conflicts; caller retry policy is outside this service.

Existing ACTIVE reservations refresh expiry and set `qty` without changing Product.reservedStock (`:69-80`). This can desynchronize the counter when quantity changes for a stable orderId/productId. It appears safe only if order item quantity is immutable across payment retries; the service does not enforce that invariant. Existing COMMITTED reservations are treated as idempotent no-op. RELEASED/EXPIRED records are reactivated with conditional status update (`:82-117`) and then the same stock guard/increment. If the guard fails the row is moved back to RELEASED and a 409 is thrown. Unknown status is silently skipped rather than rejected.

## Commit, release, restore

- `commitReservationsForOrder` loads ACTIVE rows and conditionally CASes each to COMMITTED, then decrements both `Product.stock` and `Product.reservedStock` under a second guard that both counters are at least quantity (`:152-208`). If product mutation fails, it resets the reservation to ACTIVE and throws 409. Because updates use the caller’s session, callers must provide a transaction boundary for these mutations to roll back as one unit. Empty ACTIVE set returns `{committed:false}`.
- `releaseActiveReservationsForOrder` conditionally transitions ACTIVE to RELEASED and decrements `reservedStock` with an update pipeline clamped at zero (`:210-263`). A race lost at reservation status CAS skips counter adjustment. Clamp prevents negative reserved count but can mask pre-existing counter drift.
- `restoreCommittedReservationsOnce` selects COMMITTED rows, inserts an `InventoryAdjustment` keyed `<orderId>:<reason>`, increments Product.stock for each item, then moves those reservations to RELEASED (`:265-end`). Duplicate adjustment key returns `{restored:false}` and also marks remaining COMMITTED rows RELEASED. The unique record and product writes use the passed session. It only restores committed rows and does not increment reservedStock.
- A second utility, `inventoryService.restoreOnce` (`backend/src/domains/orders/services/inventoryService.ts:17-68`), takes an explicit item list, inserts the same unique adjustment shape before incrementing stock, and errors for invalid quantities or missing products. It also requires a transaction from its caller; when a later product update fails, the adjustment insert must be rolled back by that transaction.

`orderStateService` is a consumer: on cancellation/failure paths it releases ACTIVE rows; on cancellation or return it restores COMMITTED inventory once (`backend/src/domains/orders/services/orderStateService.ts:409-438`). Payment/order orchestration also commits reservations; see the Payments and Finance audit for its exact capture flow.

## Reservation expiry worker and operations

`initializeInventoryReservationSweeper` (`backend/src/domains/orders/services/inventoryReservationSweeper.ts:10-99`) starts at backend bootstrap from `backend/src/index.ts:741-756` for every non-test environment after transaction capability assertion. It runs immediately and every 30 seconds by default, fetches up to 50 earliest expired ACTIVE reservations, starts a Mongo session/transaction, CASes each still-ACTIVE row to EXPIRED and clamps/decrements Product.reservedStock. Repeated or overlapping ticks do not double-decrement a row because only one ACTIVE→EXPIRED CAS can modify it. Per-process `started` prevents duplicate initialization only inside one node process; status CAS, not the generated `workerId`, is the effective claim protection (`workerId` is constructed but unused). Ten consecutive failures log fatal and call `process.exit(1)`; a successful tick resets the counter. Query/session failures flow to `safeTick` logging and retry on next interval.

`/api/admin/ops/reservations/stuck` (`createApp.ts:285`, `routes/adminOps.ts:57-80`) is authenticated/admin-gated and read-only. It lists expired rows still ACTIVE, capped at 500 rows and sorted by expiry. It does not replay or repair them.

`/api/admin/ops/inventory/drift` (`routes/adminOps.ts:82-123`) sums ACTIVE reservation quantities grouped by product and compares the sum with Product.reservedStock, returning nonzero differences. Product selection includes rows with positive reservedStock or IDs found in active reservations. Therefore, a product with negative stored reservedStock and no active reservations is omitted from this endpoint (Prometheus inventory metrics separately count negative reserved values). This endpoint reports; it does not reconcile/write repairs. `/api/admin/ops/metrics` is also admin-gated and emits metrics including reservation drift/negative counters (see `backend/src/ops/opsMetrics.ts`).

## Admin product stock writes

There is no dedicated stock-adjustment API discovered in the inspected mounted admin routes. Product creation accepts a stock count; `PATCH /api/admin/products/:id` in `backend/src/routes/admin.ts:203-314` accepts a direct absolute stock assignment and emits product-created/updated socket events. It does not visibly reject values below current reservedStock, does not write `InventoryAdjustment`, and does not show schema `runValidators:true` on its `findByIdAndUpdate`; this can leave `stock < reservedStock` and make computed available stock negative. The older catalog controller update (`backend/src/domains/catalog/controllers/productController.ts:478-500`) converts stock only when truthy, meaning numeric zero skips conversion, and uses `runValidators:true`; it also does not check reservedStock compatibility. Admin routes are mounted below `/api/admin` and adminOps below `/api/admin/ops`.

Product creation via catalog controller parses numeric stock and rejects missing/NaN quantities (`productController.ts:303-350`), saves Product (`:398-412`). Product schema enforces stock nonnegative when document validation runs, but this is not a stock-movement journal. Admin role middleware is applied to the direct admin products routes. Stock update visibility and Socket.IO product update emission do not establish reservation/accounting correctness.

## Low stock alerts: implementation versus reachability

`backend/src/services/stockMonitorService.ts:15-95` defines thresholds: `currentStock >= 10` creates no alert; `<10` triggers an unread-duplicate check; `currentStock <3` is CRITICAL, otherwise LOW. It fetches the product and calls `notificationService.createLowStockNotification`. Errors are wrapped and thrown. However, a repository search of first-party backend runtime source found no production caller of `stockMonitorService.evaluateStockLevel`; only the service itself and tests mention it. The low-stock notification service, model, socket broadcaster and device registration endpoints exist, but the stock-change producer path appears unconnected in current source. Do not describe low-stock alerting as automatically triggered by stock updates without a runtime caller.

## Reconciliation and open issues

1. Reservation counter can drift if an ACTIVE reservation qty is refreshed to a different value.
2. Admin stock writes are absolute assignments without an adjustment ledger or visible guard against `stock < reservedStock`.
3. The stuck-reservation and drift endpoints are diagnostics only; no admin repair action found here.
4. Drift endpoint misses negative `reservedStock` rows when they have no ACTIVE reservation, although metrics include a separate negative-counter query.
5. Low-stock monitor is not wired to current product stock mutations in production source; alert activation requires caller/integration work.
6. Application cart stock checks are non-reserving read-before-write checks; only order reservation conditionally changes stock reservation state.
7. Admin and catalog stock endpoints have different validation/update behavior; all mounted aliases/callers need final route reconciliation.
8. Reservation sweeper depends on Mongo transaction support, asserted at server startup; it has a bounded batch of 50 and 30-second interval, so large expiry backlogs can take multiple ticks to drain.

## Reviewed source ledger

Full source files reviewed: `backend/src/domains/orders/services/inventoryReservationService.ts`, `inventoryReservationSweeper.ts`, `inventoryService.ts`, `backend/src/models/InventoryReservation.ts`, `InventoryAdjustment.ts`, `Product.ts`, `backend/src/routes/adminOps.ts`, `backend/src/routes/admin.ts` (product create/update slices), `backend/src/domains/catalog/controllers/productController.ts` (product create/update slices), `backend/src/domains/cart/services/CartService.ts` (add/update stock slices), `backend/src/domains/orders/services/orderStateService.ts` (release/restore call site), `backend/src/services/stockMonitorService.ts`, `backend/src/index.ts` (worker activation), `backend/src/createApp.ts` (mounts), and `backend/src/ops/opsMetrics.ts` (inventory drift metric references). Test files were searched for caller context but not executed.
