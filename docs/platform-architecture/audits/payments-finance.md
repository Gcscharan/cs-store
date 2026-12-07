# Backend orders, payments, refunds and finance audit

## Scope and evidence

This is a source-level audit of the active Express mounts and backend implementations under `backend/src/domains/{operations,orders,payments,finance}`, plus order/payment models and runtime initialization. It does not assert a live Razorpay or database run. Existing tests are listed as evidence of coverage, not treated as runtime proof. Inspection focused on implementation paths and noted parallel legacy paths rather than treating documentation as authority.

## Runtime boundaries and route map

`backend/src/createApp.ts:207-226, 286-316` loads/mounts all of these under `/api`:

| Mount | Route behavior | Guard / status |
|---|---|---|
| `/orders` | List/detail/create/COD/cancel/tracking/payment status and assignment endpoints (`backend/src/routes/orders.ts`) | Auth; creation rate limited; some handlers also enforce owner or role. `POST /:orderId/payment-callback` is intentionally `410` (orders.ts:80-100). |
| `/payment-intents` | `POST /` creates Razorpay intent; `POST /verify` returns `404` because verification is webhook-only (`domains/payments/controllers/paymentIntents.controller.ts`) | Auth + payment verification limiter; ownership checked in service. Creation has kill switch. |
| `/webhooks/razorpay` | Signed Razorpay webhook (`domains/payments/routes/webhooks.routes.ts`) | Raw body/signature middleware; webhook processor verifies signature again. |
| `/payments` | Legacy polling verification and metrics (`domains/payments/routes/payments.routes.ts`) | Auth. Metrics routes explicitly note missing admin-only authorization. |
| `/payment` | Legacy create/verify/details/admin-payment-list/callback (`domains/finance/routes/paymentRoutes.ts`) | Entire mount wrapped in deprecated-route middleware; callback additionally signed. |
| `/payment-status` | Get order payment status | Auth; source comment says order-owner only. |
| `/internal` | Admin refund create/execute/history | Auth + admin role + audit log. Refund execution kill-switch gated. |
| `/internal/finance` | Health, revenue/refund/net-revenue/gateway-performance JSON + CSV | Auth + admin role + audit log. |
| `/internal/payments` | Reconciliation, recovery, verification routes | Multiple routers mounted together; individual guards need route-level review. |

The `/orders/:orderId/payment-intent` handler in `backend/src/routes/orders.ts:103-137` is a separate legacy stub: authenticated user checks order existence/payment paid status but does not check ownership, creates a timestamp-based in-document `paymentIntent` with `pending` status, and does not call Razorpay. It is not the canonical `/payment-intents` service. The route is reachable in the mounted orders router and should be explicitly labeled legacy/unverified. The disabled unauthenticated payment callback is a 410 safety endpoint.

## Order creation and order state

`domains/operations/controllers/orderController.ts:220-318` accepts `cod`, `upi`, or `razorpay`, requires an idempotency key from `x-idempotency-key`/`Idempotency-Key`/body, delegates to `createOrderFromCart`, and returns created-vs-reused response. The order builder performs checkout snapshots and payment-mode-specific creation; see its full audit in the orders/checkout workstream. COD has a separate `placeOrderCOD` handler. Order reads are owner-scoped except admin detail. Detail includes refund requests and refund ledger completion timestamps. Customer exposure hides delivery partner identifiers and most rider details outside transit.

`domains/orders/services/orderStateService.ts` is the main order lifecycle authority. Allowed states: `CREATED→CONFIRMED|CANCELLED`, `CONFIRMED→PACKED|CANCELLED`, `PACKED→ASSIGNED|CANCELLED`, `ASSIGNED→PICKED_UP|PACKED`, `PICKED_UP→IN_TRANSIT`, `IN_TRANSIT→DELIVERED|FAILED`, `ARRIVED→DELIVERED|FAILED`, `FAILED→RETURNED`; terminal states do not transition. Role guards constrain customer cancellation to CREATED, admins to confirmation/packing/assignment/reassignment/cancellation/return, and delivery partners to pickup/transit/deliver/fail. The delivery UI advertises `IN_TRANSIT→ARRIVED`, but the authoritative role guard permits delivery partner only `IN_TRANSIT→DELIVERED|FAILED`; comments acknowledge the UI/authoritative discrepancy. Order-state transitions write history/timestamps and publish typed events, while cancellation attempts inventory reservation restoration/release. `Order.ts` pre-save/update middleware rejects unauthorized direct orderStatus transitions unless `orderStateService.transition` sets the authorization symbol; direct database writes remain possible for non-status fields.

## Canonical Razorpay payment intent

`POST /api/payment-intents` extracts user/order/method/idempotency key and checks the creation kill switch (`paymentIntents.controller.ts`). Only `RAZORPAY` is accepted. Service checks key required, Mongo ObjectId, order exists, numeric `totalAmount`, order owner equality, order payment state not PAID, and order status in CREATED/PENDING/PENDING_PAYMENT with PENDING payment except test mode. Existing status normalization in order model treats legacy PENDING values as CREATED for order transitions.

Before creating/reusing an intent, it reserves order items in a Mongo transaction (`paymentIntentService.ts:218-247`; `inventoryReservationService.ts`). Guard is `stock - reservedStock >= qty`; reservation TTL passed by PI creation is 20 minutes (helper default 15 minutes). Reservations are unique/idempotent by `(orderId, productId)`, reactivate RELEASED/EXPIRED reservations with CAS, and bump `reservedStock` atomically. Notably this transaction is performed before idempotency lookup, so even a retry/reuse extends or reattempts inventory reservation first.

The service reuses matching idempotency key, then a non-test active intent for same order with gateway order id; max three attempts via count. Amount is `Number(order.totalAmount ?? order.grandTotal ?? 0)`, paise `Math.round(amount*100)`, INR only; rejects nonfinite/nonpositive and under ₹1 (100 paise). Intent TTL is 15 minutes. Unique indexes enforce idempotency key and `(orderId, attemptNo)` (`PaymentIntent.ts`). New intent is persisted before gateway call. Atomic `gatewayCreateAttemptedAt` CAS claims exactly one caller; losers poll for gatewayOrderId up to 30 sec in 500ms sleeps and return 503 if winner does not finish. Razorpay order payload has paise amount, INR, receipt derived from PI id, notes order/intent/attempt, `payment_capture:true`.

When provider is unavailable, service transitions to PAYMENT_PENDING_EXTERNAL and returns 503; other gateway creation failures transition to FAILED (version CAS best effort) and propagate 502/provider status. Gateway response gets saved in `checkoutPayload`, and PI transitions CREATED→GATEWAY_ORDER_CREATED; version CAS avoids overwriting a webhook transition. Existing `verifyRazorpaySignature` uses HMAC-SHA256 of `orderId|paymentId` and timingSafeEqual, but canonical `/payment-intents/verify` deliberately returns 404, so signature verification is not authoritative there.

PI state machine: CREATED→GATEWAY_ORDER_CREATED/PAYMENT_PENDING_EXTERNAL/PAYMENT_RECOVERABLE/FAILED/CANCELLED/EXPIRED; GATEWAY_ORDER_CREATED→PAYMENT_PROCESSING/PAYMENT_RECOVERABLE/CAPTURED/FAILED/CANCELLED/EXPIRED; PAYMENT_PROCESSING→VERIFYING/CAPTURED/FAILED/CANCELLED/EXPIRED; PAYMENT_RECOVERABLE→VERIFYING/PAYMENT_PROCESSING/CAPTURED/FAILED/CANCELLED/EXPIRED; PAYMENT_PENDING_EXTERNAL→GATEWAY_ORDER_CREATED/PAYMENT_PROCESSING/PAYMENT_RECOVERABLE/FAILED/CANCELLED/EXPIRED; VERIFYING→CAPTURED/FAILED/CANCELLED/EXPIRED. CAPTURED/FAILED/CANCELLED/EXPIRED terminal. Model separately stores `paymentState` enum and version. `assertNotExpired` CAS-writes EXPIRED but swallows transition/update errors and then rejects request.

## Webhook capture/failure lifecycle

`processRazorpayWebhook` verifies raw-body signature using adapter, parses event, acknowledges unsupported types, rejects missing event ID. For payment captured/failed it creates a deduplicated WebhookEventInbox entry using `razorpay:payment.{captured|failed}:<paymentId>`; duplicate processed event is acknowledged, failed/incomplete entry can be retried. It resolves intent by gatewayOrderId; missing intent is durably FAILED and acknowledged to stop provider retry (ops alert, no order finalization).

Within Mongo transaction it appends CAPTURE/FAIL ledger event (unique `dedupeKey`; CAPTURE additionally unique per PI), loads fresh PI, uses optimistic version status transitions, releases active reservations on payment failure, and publishes stable-ID failure event. On capture, it checks current `Order.activePaymentIntentId`; stale attempt is marked processed but does not mark paid. It verifies Razorpay amount in rupees exactly equals order.totalAmount; mismatch stores FAILED inbox reason and throws, transaction rolls back other writes, webhook controller returns error to trigger retry. Then it re-reserves if needed, commits stock by decrementing stock and reservedStock with nonnegative guards, and only after commit calls exactly-once order finalizer. Inventory unavailable after gateway capture is special: CAPTURE ledger persists, order gets `capturedNoStock`, inbox processed, order is not marked PAID; post-commit stable-key refund request is created/executed and customer/ops notified. Unexpected inventory/database failures roll back transaction for provider retry/reconciliation.

`finalizeOrderOnCapturedPayment` atomically CASes `finalizedAt:{$exists:false}` and sets paymentStatus PAID, Razorpay ids, received/captured time, confirming source and finalization time. A duplicate finalizer reports `updated:false`. Invoices/events/metrics are added on the successful path (noncritical metrics and post-commit socket delivery). Webhook inbox stores hash and headers, not necessarily body. `WebhookEventInbox`, `LedgerEntry` unique dedupe indexes plus transaction and PI/order CAS are layered deduplication controls.

Important discrepancy to verify in adapter/reconciliation integration: the code comments state event.amount is rupees, matching order totals; reconciliation synthesizes a webhook from Razorpay's paise amount and appears to pass `amountPaise` directly as `amount` in the synthetic event (see `paymentReconciliationService.ts` synthetic event, and compare adapter conversion). If it reaches processor without normalization, exact amount guard rejects reconciliation captures by 100x. Inspect adapter parsing/branch to confirm before production reliance.

## Inventory reservation operations tied to payment

`inventoryReservationService.ts`: reserve availability formula is `stock - ifNull(reservedStock,0) >= qty`, then `$inc reservedStock += qty`. Commit finds ACTIVE reservations, CASes ACTIVE→COMMITTED, verifies `stock>=qty && reservedStock>=qty`, then `$inc stock -= qty, reservedStock -= qty`; on failed product update reservation status is reverted and conflict thrown. Release CASes ACTIVE→RELEASED and clamps reserved stock to max(0, reservedStock-qty). Sweeper expires/release stale reservation records. Return/cancel restoration uses adjustment guard logic later in same service. Payment failure releases reservation in transaction; capture commits before PAID. Capture-no-stock compensates with refund.

## Ledger, refunds and recovery

`LedgerEntry` is append-only by convention, with unique `dedupeKey`, unique CAPTURE per PI, signed amount validation (REFUND must be negative; other event types nonnegative), gateway/currency/occurredAt/recordedAt/raw. `appendLedgerEntry` treats duplicate-key as `{created:false}`. Mongo transactional use is passed for payment capture, though dashboard-refund synthetic append is outside a transaction with inbox status update.

Admin refund create (`POST /api/internal/refunds`) is kill-switch gated and validates ObjectIds, amount > 0, currency uppercased, optional reason min length 5 if supplied, idempotency key. Transaction requires order paymentStatus PAID, matching PI/order, positive CAPTURE ledger total; sum of REQUESTED+PROCESSING+COMPLETED refund request amounts plus proposed amount cannot exceed captured amount. Unique key conflict resolves by reading winner; idempotency-key reuse for different inputs returns 409.

Execute uses atomic REQUESTED→PROCESSING claim, resolves order Razorpay payment id, calls gateway with deterministic key `refund:<refundRequestId>` and notes. If provider says processed, it finalizes synchronously; otherwise webhook is authority. Ambiguous network/provider failures leave PROCESSING and return 503 for reconciliation; definite pre-send failures best-effort revert to REQUESTED. Refund completion requires PROCESSING→COMPLETED, validates captured amount against already recorded REFUND ledger plus this refund, appends negative REFUND ledger entry deduped by request+gateway refund id and changes request in one transaction, then stable event ID publishes customer notification postcommit. A subtle race guard gap merits review: complete path reads PROCESSING and calls `rr.save(session)` without a status compare-and-set update, and finalizer checks only current state in transaction; duplicate events are otherwise constrained by inbox/ledger keys.

Refund scanner runs every 5 minutes, picks PROCESSING > 2 minutes, batch 100, read-only fetches gateway refunds, matches notes.refundRequestId else matching amount+processed status, and calls completion. Repeated scan errors count toward process exit at 10 consecutive whole-scan failures. `markRefundFailed` exists but only allows REQUESTED→FAILED (though the transition helper says REQUESTED→PROCESSING or FAILED), and was not seen as reachable from the API workflow.

Refund webhook supports app-initiated completion and Razorpay dashboard refunds. App flow maps notes refundRequestId. Dashboard refund is attributed via order.razorpayPaymentId and captured PI then writes synthetic refund ledger. If unattributable, logs ops alert, stores FAILED inbox, acknowledges success (no automated retry). Dashboard path does not create RefundRequest or visibly enforce over-refund before ledger append; finance health detects over-refund afterward.

## Reconciliation and background work

`backend/src/index.ts:250-264, 756-764` initializes inventory reservation sweeper, stuck payment scanner, payment reconciliation, refund reconciliation and reconciliation system after boot (guarded by startup flows). Payment reconciler runs 5 min, scans stale nonterminal intents with gateway order ID older than 5 min (batch 100; 100ms inter-item delay), queries Razorpay, synthesizes capture/fail events and feeds normal webhook processor. Refund reconciler described above. Stuck/zombie scanners, recovery and reconciliation domains use limits/attempt/error thresholds declared in their own services/models (PI tracks zombie attempts max 3 and reconciliation error dead-letter threshold 5; broader reconciliation has specialized consistency scanners, audit and alert service). Full operational route matrix should be cross-checked against internal route mount.

## Finance source of truth and formulas

Finance reports read `LedgerEntry` CAPTURE/REFUND events plus immutable `CodCollection` records for collected cash. Event-time is `occurredAt` if valid, otherwise `recordedAt`; date windows are inclusive start/exclusive end. Default limit is 1000, capped at 5000. Revenue rows include capture sales and completed refunds (refund amounts shown absolute positive); COD only enters after collection timestamp. `computeFinanceTotals`: gross = eligible capture+COD sales; captured revenue = Razorpay capture subset; refunded = completed refund events; net = gross−refunded; refundRate = refunded/gross or 0; all displayed amounts and rate are `Math.round(n*100)/100`. Currency must match requested currency exactly (default INR). CSVs include explicit schema versions.

Gateway report reads PI createdAt and computes categories CAPTURED=success; FAILED/CANCELLED/EXPIRED=failed; all else pending. Reports are capped and sorted; filter supports optional gateway.

GST reporting (`domains/finance/services/gstReportService.ts`) separately aggregates orders, filtering `orderStatus=DELIVERED`, `paymentStatus=PAID`, `createdAt` in range. Itemized report unwinds invoiceItems and sums CGST/SGST/IGST/line total; order count is separately aggregated to avoid unwind inflation. Alternate order-level report sums gstBreakdown and grandTotal. Both round 2 decimals. This differs from finance revenue event recognition (payment capture/collection/refund time), and from invoice generated timestamp; make accounting basis explicit before treating as reconciled statements. No evidence in this workstream that report endpoints are mounted for these GST helper functions.

Finance health service checks duplicate ledger dedupe keys, refund without capture, refund total greater than capture, orphan ledger entries, and order-vs-ledger payment status consistency (see `financeHealthService.ts`). It samples max 20 examples. These are monitoring findings, not automatic correction. Reconciliation has a separate fix engine with audit records.

## Known gaps and verification requirements

1. **Mounted duplicate generations:** canonical PI flow and deprecated legacy `/api/payment` coexist; old `/api/orders/:orderId/payment-intent` stub is mounted and lacks ownership check/gateway create. Clarify client consumers and deprecate/disable unused path.
2. **Metrics authorization:** `/api/payments/metrics` routes require authentication but comments say admin restriction is absent; `reset` is especially sensitive.
3. **Webhook integrity/privacy:** inbox stores raw headers and body hash; ensure signature secrets/headers and any PII are excluded from logs and retention controls. No credentials are included in this audit.
4. **Reconciliation amount units:** confirm synthetic event’s paise-to-rupee conversion against adapter parser; exact equality guard is otherwise high risk.
5. **Refund concurrency:** reservation total calculation sums requests under transaction but concurrent refund request transactions can race unless a shared write/document lock serializes them. Validate Mongo transaction conflict/unique constraints under simultaneous partial refund requests.
6. **Refund dashboard path:** does not create RefundRequest or enforce local over-refund cap in observed branch; health report detects ledger overage after the fact.
7. **Completion CAS:** refund completion state transition uses read+save; validate simultaneous webhook/scanner invocations and exact status guard under transaction retries.
8. **Finance discrepancy:** GST source (delivered/paid order creation date) is not the capture/collection/refund-time net revenue source; refund and order cancellation treatment in GST report needs accounting approval.
9. **Report scope limits:** pagination is limit-only, with capped results and no cursor/total indicator in service; reports beyond 5000 rows are truncated.
10. **Runtime evidence absent:** this audit is source-backed only; provider/database transactions, secrets configuration, webhook delivery and full UI-to-endpoint path were not runtime exercised.

## Relevant source inventory (inspected)

- `backend/src/createApp.ts`, `backend/src/index.ts`
- `backend/src/routes/orders.ts`, `backend/src/domains/operations/controllers/orderController.ts`, `backend/src/domains/operations/services/orderBuilder.ts`
- `backend/src/domains/orders/enums/OrderStatus.ts`, `backend/src/domains/orders/services/orderStateService.ts`, `inventoryReservationService.ts`, `inventoryReservationSweeper.ts`
- `backend/src/domains/payments/routes/{paymentIntents.routes.ts,webhooks.routes.ts,payments.routes.ts,paymentStatus.routes.ts}`
- `backend/src/domains/payments/controllers/{paymentIntents.controller.ts,webhooks.controller.ts,verificationController.ts,paymentStatus.controller.ts,internalRefunds.controller.ts}`
- `backend/src/domains/payments/services/{paymentIntentService.ts,paymentIntentStateMachine.ts,orderPaymentFinalizer.ts,webhookProcessor.ts,ledgerService.ts,paymentReconciliationService.ts,refundReconciliationService.ts,stuckPaymentScanner.ts}`
- `backend/src/domains/payments/refunds/refundService.ts`, `adapters/RazorpayAdapter.ts`, models `PaymentIntent.ts`, `LedgerEntry.ts`, `WebhookEventInbox.ts`, `RefundRequest.ts`
- `backend/src/domains/finance/routes/paymentRoutes.ts`, `backend/src/routes/internalFinanceReports.ts`, `domains/finance/controllers/internalFinanceReports.controller.ts`, `services/financeReportsService.ts`, `financeMetrics.ts`, `services/gstReportService.ts`, `services/financeHealthService.ts`
- `backend/src/models/Order.ts`, `CodCollection.ts`, `WalletTransaction.ts`

Excluded from deep line-by-line treatment in this workstream: test fixtures and generated/compiled output. Tests were discovered for payment flow, PI state/concurrency, reconciliation and finance, but not executed per task instructions. Separate order/checkout and admin audits should reconcile client consumers and remaining routes.
