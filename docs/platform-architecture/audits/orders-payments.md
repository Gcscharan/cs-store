# Backend audit: orders, inventory, payments, finance

Static source inspection only; no database, gateway, runtime, build or test execution. Line references refer to this checkout (branch `main`, commit `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`).

## Scope inspected

Focused trace from mounted order/payment/finance routes through controllers, services, key Mongoose models and related state machines. This is a bounded domain review, not a claim to have read every file in those directories. See `orders-payments-ledger.json` for reviewed paths and line spans. Excluded generated dependencies, binaries and unrelated application domains.

## Execution paths

### Customer order creation

Mounted in `backend/src/createApp.ts`: `/api/orders` is `backend/src/routes/orders.ts`. `POST /` and `/create`, `/cod` require `authenticateToken`; creation is checkout rate limited. Main POST `/` calls operations controller `createOrder`; legacy `/cod` calls `placeOrderCOD`.

`createOrder` accepts only `cod`, `upi`, `razorpay`, requires authenticated user and idempotency key from `x-idempotency-key`, `Idempotency-Key`, or body. It calls `createOrderFromCart`; COD responds placed, UPI/Razorpay respond awaiting payment. `placeOrderCOD` calls the same builder with COD. Error handling returns client errors if `statusCode` 4xx; some unexpected errors return 500 and include `realError` message in response. Source: `backend/src/domains/operations/controllers/orderController.ts` around 229–370.

`createOrderFromCart` (`backend/src/domains/operations/services/orderBuilder.ts:151-875`) executes:

1. Reads Mongo `User` by ID; requires a default address. Validates required address fields, Indian mobile `^[6-9]\\d{9}$`, six-digit pin, pin numeric in `500001..599999`, resolved pin and state delivery availability, finite coordinates. Production requires pincode resolution. No customer-selected address ID is passed to backend create call: builder chooses `isDefault` address.
2. Reads Mongo Cart. Rejects empty cart and invalid product/qty. Loads each Product under `deletedAt:null` and `isSellable != false`; additionally rejects deleted/inactive/not sellable. Uses current `pricePerUnit || price`, not stale cart price; records snapshots and qty aliases.
3. Calculates each line subtotal `round2(priceAtOrderTime * quantity)`, item subtotal sum rounded to two decimals. GST per item is `round2(subtotal * rate/100)`, where rate is product GST or env `DEFAULT_GST_RATE` or 18. Sum is rounded to two decimals. Seller state comes from `SELLER_STATE` or Telangana; buyer state from resolved postal data. Case-insensitive equal state → CGST=SGST=`round2(totalGST/2)`; otherwise IGST=totalGST. Potential half-cent rounding means rounded component sum could differ from GST total by one paisa.
4. Calls `calculateDeliveryFee` using saved address coordinates and **pre-tax subtotal**. Free delivery eligibility therefore depends on item subtotal excluding GST and coupon/discount (discount currently hardcoded 0). Adds subtotal+GST+delivery-discount and rounds final grand total to two decimals; clamps at >=0.
5. Creates cart hash SHA256 over sorted product IDs/qty/prices, pincode and coordinates rounded to 6 decimals, total rounded to 2 decimals. Transaction creates Order (`CREATED`,`PENDING`) and for UPI precreates PaymentIntent. It reserves stock transactionally: COD TTL 48 hours, non-COD 20 minutes. COD empties Cart in transaction. Emits stable ORDER_CREATED event in transaction; duplicate event ID is suppressed, other publish errors are logged but swallowed (order transaction continues).
6. After transaction, UPI calls Razorpay intent service, then writes gateway order/active intent ID to Order. External API deliberately occurs post-transaction. If this later call fails, an order + reservation may exist without gateway order; retry by same idempotency key can try recovery if order lacks `razorpayOrderId`.

Concurrency/idempotency: unique user+idempotency key and user+cartHash/time indexes in Order; transaction fast-path reads existing order; duplicate key retries up to 3 times with 50ms increments plus up to 25ms jitter for key conflict; cart hash duplicate query considers last 5m. Unknown transaction errors are rethrown as “requires MongoDB replica set”. The creation function runs all validation/pricing before idempotency transaction, so an identical retry still incurs reads and delivery quote/API work.

### Inventory lifecycle

`InventoryReservation` unique `(orderId,productId)`, qty minimum 1, statuses `ACTIVE/COMMITTED/RELEASED/EXPIRED`, expiry/status indexes. `Product` holds `stock` and `reservedStock`.

`reserveForOrder` (`inventoryReservationService.ts:25-149`) upserts unique reservation. Existing ACTIVE refreshes expiry and qty without stock increment; COMMITTED is no-op; RELEASED/EXPIRED reactivation uses conditional state update then atomic Product update guard `stock - ifNull(reservedStock,0) >= qty`, `$inc reservedStock`. New reserve uses same guard. On failure deletes reservation or restores RELEASED and throws 409. **Potential integrity risk:** if an existing reservation has a different qty, ACTIVE path refreshes reservation qty without adjusting `reservedStock` delta. Normal order contents should be immutable, but method itself does not enforce that invariant.

`commitReservationsForOrder` conditional ACTIVE→COMMITTED then atomically decrements stock and reservedStock only if both sufficient. If Product update misses, it reverts reservation to ACTIVE and throws 409. `releaseActiveReservationsForOrder` conditional ACTIVE→RELEASED and clamps reservedStock at zero using aggregation update. `restoreCommittedReservationsOnce` creates unique InventoryAdjustment `orderId:reason`, increments stock, marks committed rows RELEASED; duplicate adjustment returns false and also marks COMMITTED rows RELEASED. Alternative `inventoryService.restoreOnce` accepts provided items and writes unique adjustment before increments; callers must use a transaction so invalid item/failed product rolls the adjustment back.

`InventoryReservationSweeper` exists and is included in ledger; its detailed caller/scheduling belongs to background audit. Ops endpoints `/api/admin/ops/reservations/stuck` and `/inventory/drift` inspect expired ACTIVE reservations and compare summed active reservation qty to Product.reservedStock. There is no full admin stock adjustment UI confirmed.

### Payment intent and capture

`PaymentIntentStatus` lifecycle is `CREATED -> GATEWAY_ORDER_CREATED/PAYMENT_PENDING_EXTERNAL/PAYMENT_RECOVERABLE/FAILED/CANCELLED/EXPIRED`; active states may transition to VERIFYING/CAPTURED/terminal. CAPTURED/FAILED/CANCELLED/EXPIRED have no outgoing transitions. Separate `paymentState` enum is CREATED/AUTHORIZED/PAID/FAILED; both `status` and `paymentState` are stored, creating synchronization obligation.

`createRazorpayPaymentIntent` checks ObjectId, order existence, order owner, not already paid, order `CREATED/PENDING/PENDING_PAYMENT` and payment PENDING (nonpending exception in tests only). Extends/reserves inventory in a Mongo transaction. Active intent reuse includes latest nonterminal nonlocked status if gateway order exists. Maximum 3 attempts (`attemptNo <= 3`); expiry is 15m in service (orderBuilder precreated row uses 20m). This discrepancy can cause precreated expiry and service expiry semantics to diverge. Payable amount = `totalAmount ?? grandTotal`; paise = `Math.round(amount * 100)`; must be >= ₹1. Gateway payload uses `payment_capture:true`, notes order/intent/attempt. Creation slot atomically claimed by setting `gatewayCreateAttemptedAt` only if missing and status CREATED; loser waits up to 30sec for winner. If gateway creation outcome is ambiguous after timeout/crash, claim timestamp may prevent retry; scanner/zombie recovery paths are intended recovery, inspect scanner files.

Webhook route is `/api/webhooks/razorpay` (mounted `apiRouter.use('/webhooks', paymentWebhooksRoutes)` with child `/razorpay`) and uses raw body before JSON parsing. Adapter verifies signature; unhandled signed event types acknowledged to avoid retries. Inbox dedupe key is event-type + gateway event ID; processed duplicate acknowledged; failed/incomplete event may be reprocessed. Captures require matching PaymentIntent by gatewayOrderId; missing intent is marked failed and ACKed, deliberately no order finalization.

Capture path transaction appends ledger CAPTURE, transitions intent with version compare-and-set, rejects stale intent if not current active, validates exact amount equality in rupees to Order total. Then reserve/commit inventory before marking PAID. If stock conflict after payment captured, marks `capturedNoStock`, commits capture ledger/event state, does not mark order PAID and schedules auto-refund and notification after transaction. Unexpected errors roll back for retry. Finalizer compare-and-set only where `finalizedAt` absent; sets PAID, gateway IDs, payment timestamp/source and finalization timestamp atomically. This protects exactly-once finalization across poll/webhook/reconciliation.

Payment failure transitions PI to FAILED via optimistic version increment and releases active reservations; publishes payment failed event. Expired intent capture path is acknowledged and inbox marked processed; check reconciliation/auto-refund policy for captured funds on expired intent.

### Refund lifecycle

Refund request validation: valid order/intent ObjectIds; amount finite >0; currency normalized uppercase; nonempty idempotency key; optional reason min length 5. Existing idempotency key must match order, PI, amount, currency or 409. Transaction requires paid Order, PI belongs to Order, positive capture ledger sum; computes reserved refund amount over REQUESTED/PROCESSING/COMPLETED and blocks if `reserved + new amount > captured`. This reserves available captured funds at request creation.

Allowed request transitions are REQUESTED→PROCESSING/FAILED and PROCESSING→COMPLETED. `markRefundProcessing` reads then saves without version/CAS; concurrent workers may race. `markRefundCompleted` transaction verifies capture, checks completed refund ledger total + amount <= capture, appends negative REFUND ledger event (deduped), marks request COMPLETED, publishes refund event after commit. Idempotency on webhook path is by gateway refund ID/inbox and ledger dedupe. Manual Razorpay dashboard refund path resolves payment/order and adds synthetic negative ledger row; unmatched event is ops-alerted and ACKed.

Refund gateway execution is protected by config kill switch and code in `refundService.ts`; full route requires admin auth in `backend/src/routes/internalRefunds.ts`. Refund is not calculated from order line-item return quantities in this service; admin supplies amount. Business rule for partial returns/proration/tax/delivery refund remains unspecified.

### Finance definitions and reports

`financeMetrics.ts`: source truth is Razorpay LedgerEntry CAPTURE and immutable CodCollection; refund recognized only at completion, by negative ledger entries converted to positive refund amounts. Date ranges inclusive `from`, exclusive `to`; currency exact-match. Gross revenue = sum all SALE (capture + COD collected); capturedRevenue is Razorpay subset; refunded = completed refunds; net=gross-refunded; refundRate=refunded/gross or zero. Outputs currency numbers rounded to 2 decimals; daily rows use UTC `toISOString().slice(0,10)`. Gateway capture rate = successful captured / (success+failed+pending); statuses unknown/nonterminal count pending.

Finance report service queries LedgerEntry by occurredAt, fallback recordedAt when occurrence time absent/null; limit clamp defaults 1000 and max 5000, but each ledger and COD source separately gets limit, so combined count can exceed limit. Revenue and net reports also query COD collections. `getGatewayPerformance` selects PI created within date range and aggregates status; no currency or amount weighting. GST report filters delivered+paid orders, date on order.createdAt, requires invoiceItems for GST values; `orderCount` is separately counted all delivered+paid in range, including rows lacking invoiceItems, while GST/revenue sum only invoice-item orders. It names invoice item `totalAmount` as revenue, likely gross taxable plus GST; confirm intended accounting basis.

### COD

COD order starts PENDING payment; order creation reserves inventory with 48h expiry and empties cart. Delivery COD collection model stores one immutable row per order, mode CASH/UPI, amount, rider actor, idempotency key and optional UPI reference/device metadata; unique order index. Finance recognizes COD only when collected, not on order placement. Collection exact amount validation, payment state update and concurrency path is in deliveryOrderController and requires separate deeper audit by delivery domain. Do not infer COD collection amount correctness from model alone.

## State and consistency notes

Order state enum is CREATED, CONFIRMED, PACKED, ASSIGNED, PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, ARRIVED, DELIVERED, FAILED, RETURNED, CANCELLED. Authoritative transition map has CREATED→CONFIRMED/CANCELLED; CONFIRMED→PACKED/CANCELLED; PACKED→ASSIGNED/CANCELLED; ASSIGNED→PICKED_UP/PACKED; PICKED_UP→IN_TRANSIT; IN_TRANSIT→DELIVERED/FAILED; ARRIVED→DELIVERED/FAILED; FAILED→RETURNED. `OUT_FOR_DELIVERY` is inert in map and normalized to IN_TRANSIT. Separate delivery UI transition map contains IN_TRANSIT→ARRIVED. Role guards: customer only CREATED→CANCELLED and ownership checked; rider assignment checked and may transition assigned→picked up, picked up→transit, transit→delivered/failed; admin confirms/packs, can unassign to PACKED, return FAILED, cancel CREATED/CONFIRMED/PACKED. Delivery UI exposes ARRIVED but authoritative actor guard does not authorize rider to persist ARRIVED through `transition`; investigate specific controller handling. Customer cancel is only CREATED; admin cancels through PACKED, not ASSIGNED.

`transition()` retries transient transaction errors up to 3 times; checks state/role/ownership and delivery OTP on IN_TRANSIT→DELIVERED. OTP must be present, unexpired, match the stored code and (when set) issued rider. On successful OTP delivery it records proof metadata (photo/signature/geo/device) and actor. IN_TRANSIT→FAILED records failure code/notes; FAILED→RETURNED records return reason. First IN_TRANSIT transition stores supplied ETA window or defaults to 30–90 minutes for distance ≤5km, else 60–150 minutes. In transaction, cancellation releases active reservations and restores committed stock once; failed delivery releases active reservations; return restores committed stock once. It appends history + OrderEvent and saves order. Postcommit status event publishing uses stable order/status event ID; failures are logged/swallowed. For CANCELLED, paid-order refund is invoked postcommit as best-effort (non-throwing path), so the order and stock restoration can succeed before the refund request/execution outcome is known. Direct PushNotification calls happen in status-event switch while the outer publish try/catch swallows errors; with `NOTIFICATION_ORCHESTRATOR_ENABLED=true`, direct pushes are skipped.

Major duplication/consistency surfaces:

- Order has `paymentStatus` PENDING/PAID/FAILED; nested legacy `paymentIntent.status`; separate PI `status` and `paymentState`; standalone Payment model and LedgerEntry also exist.
- Order has deliveryStatus plus orderStatus, `deliveryBoyId` and `deliveryPartnerId` references.
- Order item quantity/price duplicated as `qty/quantity`, `price/priceAtOrderTime`; downstream compatibility fallbacks are pervasive.
- Some business operations remain in legacy `backend/src/domains/finance/controllers/paymentController.ts` and `backend/src/routes/upi.ts`, in parallel with the new PI/webhook pipeline. Route-level authorization and canonicality need map against all mounts.

## Priority findings / verification questions

1. Resolve ACTIVE reservation quantity mutation without reservedStock delta (or document immutable order-item invariant and enforce it).
2. Align 15-minute and 20-minute intent expiry definitions; define whether 20m cart reservation and 15m PI expiry are intentionally different.
3. Verify recovery when gateway order creation crashes after `gatewayCreateAttemptedAt` claim but before gatewayOrderId persistence.
4. Confirm captured webhook for EXPIRED PI: inbox is processed but capture ledger was appended first; inventory/order remains unpaid and no shown auto-refund branch for this condition.
5. Confirm product returns/restores are authorized and amount/refund calculation rules exist outside refund service.
6. Validate admin cancellation/return consequences by state and payment state, including refund and reservation/committed stock path.
7. Audit direct payment listing APIs, manual payment-status mutators, older UPI callbacks and no-admin-role authenticated endpoints.
8. Align GST report revenue and date basis with accounting decisions; distinguish line-item GST revenue vs order-level grand total.
9. Resolve payment state dual representation and old Payment model ownership.
10. Test Mongo replica-set transaction requirements and Postgres identity ↔ Mongo user joins operationally.

## Reviewed-source ledger

Precise reviewed paths and inspected line spans are in `orders-payments-ledger.json`. Main files: orderBuilder, order controller, order state service, inventory services/sweeper, payment intent service/state machine, finalizer, webhook processor, refund service, ledger/report services, order/payment/PI/ledger/refund/inventory/COD models, order/payment routes and route assembly. Routes are statically observed; no HTTP invocation was made.

## Additional verified edge cases

- Capture webhook writes the CAPTURE ledger row before checking whether the PI is already `EXPIRED` (`webhookProcessor.ts:178-206`). That expired branch marks the inbox processed and returns without inventory/order finalization or explicit auto-refund. It can therefore leave captured money recorded while the order remains unpaid; reconcile/refund handling must be established elsewhere.
- The webhook checks stale `activePaymentIntentId` after transitioning the PI CAPTURED (around `webhookProcessor.ts:280-340`); this preserves capture evidence while avoiding payment finalization for an old attempt. Amount comparison is exact numeric equality in rupees; no tolerance/minor-unit normalization is visible there.
- Refund execution CASes REQUESTED→PROCESSING before the Razorpay call and uses deterministic `refund:<requestId>` key; if provider call errors, code marks FAILED for some paths and may leave PROCESSING for ambiguous provider outcomes. Provider reconciliation path must handle those outcomes.
- Both order creation and controller log full request bodies/errors (`orderController.ts:224-227`, `290-300`); review production log redaction because request payload may include customer/payment details.
- Gateway payment capture rate is intent-count weighted and ranges over `createdAt`; it is not a capture-value ratio or cohort by capture date. Also `getGatewayPerformance` applies the queried date range before aggregation (service lines 246-272).
- COD model evidence alone does not establish that collection is atomic with delivered state. Delivery controller path remains a separate domain audit; do not assert that collection and delivery transition share one transaction without tracing that caller.
