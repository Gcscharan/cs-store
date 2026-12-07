# Independent backend order mutation and consistency audit

Static source inspection of order routes, order controllers, the order state service, assignment controller, and the Order Mongoose model. No endpoint or database was run. This report adds route/security and read-side details to `orders-payments.md`; overlapping files are not counted as new coverage.

## Mounted order API surface

`backend/src/createApp.ts` mounts `backend/src/routes/orders.ts` at `/api/orders`; it also mounts separate tracking and invoice routers under the same prefix. The focused order router exposes:

| Method/path | Middleware/handler | Observation |
|---|---|---|
| `GET /` | JWT → `getOrders` | Always scopes query to authenticated user. `page`, `limit`, `status` are not validated/clamped here. |
| `GET /:id` | JWT → `getOrderById` | Customer ownership filter; admin may fetch any order. Includes legacy write-on-read payment-intent expiry. |
| `POST /` | JWT, checkout limiter → `createOrder` | Accepts `cod`, `upi`, `razorpay`; requires idempotency header/body key; delegates to order builder. |
| `POST /create`, `/cod` | JWT, checkout limiter → `placeOrderCOD` | Duplicate COD creation aliases; same order builder, always returns HTTP 200 on success. |
| `PUT /:id/cancel` | JWT → state service | Actor role reduced to ADMIN or CUSTOMER; ownership/state guard lives in service. |
| `GET /:id/tracking` | JWT → inline handler | Customer ownership only; returns `HIDDEN` unless tracking kill switch is `CUSTOMER_READ_ENABLED`; projection may return offline. |
| `GET /:orderId/payment-status` | JWT → `getPaymentStatus` | Owner check works; attempted delivery partner check compares unlike IDs (see below). |
| `PUT /:orderId/payment-status` | JWT → disabled handler | Always 410, so the legacy mutation is not active. |
| `POST /:orderId/payment-callback` | No auth → inline 410 | Disabled legacy callback; it does not update payment state. |
| `POST /:orderId/payment-intent` | JWT → inline legacy stub | No order ownership check; writes a timestamp-derived nested legacy intent rather than calling canonical PaymentIntent service. |
| `POST /:orderId/assign` | JWT + admin role → assignment handler | Explicitly role-protected. |
| `DELETE /:orderId/assign` | JWT only → unassign handler | Handler does not verify role/ownership; any authenticated account knowing the ID can reach a state-changing unassign operation. |
| `GET /:orderId/optimal-delivery-boy` | JWT only → preview handler | No order ownership/admin check; returns candidate rider phone, precise currentLocation and assigned-order count. |

The secure order lookup is `findOne({_id, userId})` for non-admins. Admin access is decided using the DB-hydrated request role from auth middleware. The `getOrders` list is owner-scoped but has unbounded request pagination: `limit` can be zero, negative, nonnumeric, or arbitrarily large; `skip` can also become negative/NaN. This can cause errors, expensive queries, or bad pagination metadata. Status is passed directly to Mongo as a query value rather than validated against the enum.

## Concrete access-control and integrity findings

1. **Unassign assignment route lacks a role guard.** `DELETE /:orderId/assign` installs `authenticateToken` only. `unassignDeliveryBoyFromOrder` checks only that an actor ID exists, then loads the order, clears rider references and load, and transitions ASSIGNED back to PACKED. It has no ADMIN role check and no customer ownership/assignment rule. This is a confirmed authorization gap in this router/handler pair.
2. **Optimal rider preview exposes rider data without role/resource checks.** Authenticated caller can supply any order ID; handler loads it by ID and returns chosen rider name, phone, current GPS location and load count. The route has no role guard or owner check. This exposes a third party's operational/location PII.
3. **Legacy payment-intent route is an IDOR write.** `POST /:orderId/payment-intent` authenticates a user but does not compare order owner or role. It writes `{id: pi_<timestamp>, status:'pending', amount, currency...}` to an arbitrary order. It does not mark the order PAID, but can overwrite the nested compatibility field and confuse clients/reconciliation. Canonical PaymentIntent creation is elsewhere.
4. **Delivery-partner payment-status predicate compares IDs across collections.** Handler finds DeliveryBoy by `{userId}` and then tests `order.deliveryBoyId === request userId`. `deliveryBoyId` references `DeliveryBoy._id`; request user ID is `User._id`. The schema has `deliveryPartnerId` for `User._id`. A rider may therefore be denied status access to an order assigned to them; compare the DeliveryBoy `_id` or `deliveryPartnerId` instead.
5. **Order error logging/response leaks internal details.** `createOrder` logs full request body including optional UPI VPA and logs full error/stack. Its 500 response always includes `realError: error.message`, even when `NODE_ENV` is not development. COD error responses also include `error.message`, and controller logs stack. This may disclose database/provider details and customer/payment values in logs/responses.

These are source-confirmed findings; exploitability/runtime configuration was not tested.

## Read and mutation behavior

### Order list

`getOrders` uses `{ userId }` plus optional `orderStatus: req.query.status`, sorts newest first, calculates skip from unvalidated page/limit, and populates delivery partner name/phone/vehicle plus product name/images. It returns `orders` and pagination totals. It does not expose all users' orders because user ID is always attached.

### Order detail and legacy expiry side effect

`getOrderById` validates ObjectId, scopes non-admin to owner, populates rider and product data, and builds a timeline/refund summary. Customer response suppresses rider identifiers; only when current timeline step is IN_TRANSIT does it expose rider name/phone/vehicle, and otherwise removes partner and ETA fields.

However, a **GET request mutates** `Order.paymentIntent.status` to lowercase `expired` once order age exceeds 120 seconds while high-level `paymentStatus` is PENDING. This is not routed through the canonical PaymentIntent state service and is much shorter than the 15-minute/20-minute intent expiries recorded by the payment audit. It changes a legacy nested projection, not the PaymentIntent row. Repeated reads may persist this independent status even when gateway intent/payment processing has another lifecycle. There is no compare-and-set, transaction, or cross-record reconciliation in this read-side branch.

The response then fetches refund request docs and matching REFUND ledger rows to derive `completedAt`; it currently leaves `failureReason` undefined. Timeline comes from `buildOrderTimeline(orderObj)`.

### Create and COD aliases

`createOrder` logs request body, validates payment method string, accepts optional UPI VPA, requires an idempotency key from either header or body, then delegates to `createOrderFromCart`. New order returns 201, idempotent reuse returns 200. COD, Razorpay and UPI return distinct messages but the same order shape. `placeOrderCOD` duplicates key extraction and builder invocation, but always returns 200 for success even if newly created.

Order builder internals and GST/payment transaction traces are documented in `orders-payments.md`; this report does not restate that entire analysis. It does confirm two order-API entrypoints for COD (`/create`, `/cod`) in addition to `POST /` accepting COD, which makes client compatibility and idempotency headers important.

### Cancellation and state service

Cancellation delegates to `orderStateService.transition(CANCELLED)`. The service loads order in a Mongo session, normalizes current status, checks transition map and actor permissions, verifies owner for CUSTOMER and rider assignment for DELIVERY_PARTNER, and checks OTP for IN_TRANSIT→DELIVERED. It writes timestamps, history, an `OrderEvent`, order document, inventory release/restoration and outbox event using a session. Owned sessions retry transient transaction errors up to three times. After DB commit, event publishing/direct notifications and paid-order cancellation refund are attempted in a catch-and-log block. Thus durable transition can succeed when postcommit delivery/refund work is incomplete; idempotent downstream reconciliation is required.

For cancellation before pickup, active reservations are released and committed stock restored exactly once via inventory adjustment. Failure releases active holds; FAILED→RETURNED releases and restores committed stock. Cancelled paid orders invoke refund after commit; this is compensating behavior, not a single transaction with the gateway.

### State enforcement and schema controls

`Order` has pre-save/query middleware that blocks direct orderStatus changes and requires the authorization symbol set by `orderStateService`. It also blocks direct transition to `paymentStatus=PAID` unless source option/local is `WEBHOOK_PAYMENT_CAPTURED`. This protects `save`, `updateOne`, `updateMany`, and `findOneAndUpdate` paths covered by hooks. Check alternate bulk-write/replace/raw collection paths separately; they are outside the reviewed call graph. The query orderStatus middleware throws for any attempted orderStatus assignment; normalization is handled on document save for legacy lowercase status. Query `paymentStatus` guard only examines direct or `$set` fields.

Important Order fields duplicate state/identity: `orderStatus`, `deliveryStatus`, `deliveryBoyId` (DeliveryBoy doc), `deliveryPartnerId` (User), `paymentStatus`, nested legacy `paymentIntent.status`, `activePaymentIntentId`, Razorpay IDs, and separate PaymentIntent rows. The user-facing response also aliases `status` to `orderStatus`. These are consistency invariants across multiple APIs and events.

The model declares a unique `{userId,idempotencyKey}` index while schema field remains optional; missing/null behavior depends on Mongo index semantics and existing data/index creation. It also defines time-based cartHash uniqueness via compound `{userId,cartHash,createdAt}` with partial filter on cartHash, but the index itself does not encode a five-minute TTL window; the builder's reuse query determines the time window. Both require deployed-index/data verification.

## Assignment transaction and recovery details

`assignPackedOrderToDeliveryBoy` validates active approved DeliveryBoy and active delivery User; it supports same-assignee retry as no-op, rejects conflicting assignment unless `allowReassign`, and only allows reassign from ASSIGNED/PACKED. It transactionally clears previous assignment/load on reassign, conditionally claims only PACKED (or ASSIGNED for reassign) unassigned order, calls state service to ASSIGNED unless status is already ASSIGNED, then adds order to rider list and increments load. If Mongo transactions are unsupported, this helper caches `transactionsSupported=false` and runs without transaction; conditional order claim still exists, but rider/load multi-document consistency is weaker. The no-session write sequence can partially apply on intermediate failures.

`unassignDeliveryBoyFromOrder` differs: it unconditionally uses `session.withTransaction` and has no unsupported-transaction fallback, so it fails on a standalone Mongo deployment even though assignment supports fallback. Its state guards allow ASSIGNED/PACKED only, decrements load with `$inc:-1`, pulls order from assigned array, and restores rider availability only when list becomes empty. It does not visibly clamp load at zero.

`getOptimalDeliveryBoy` is a preview, but its helper is named `assignDeliveryBoy`; confirm it does not reserve/increment rider load. It reads `order.address.lat/lng` without ObjectId validation or coordinate validation and may pass malformed/default-zero values to ranking logic.

## Retry, concurrency, and unresolved points

- Order creation uses idempotency key plus cart hash and unique indexes; review existing ledger for races. The controller doesn't validate key length/format beyond non-empty; service uniqueness/idempotency must remain authoritative.
- `orderStateService` no-op when current state equals target returns order without an event/history write inside the transaction; postcommit block still switches on requested target and may publish a stable event ID/notification again. Confirm the event bus/outbox uniqueness prevents duplicate side effects on repeated same-state requests.
- Assignment helper contains a conditional order claim and retry behavior; unassign can race with other assignment calls, with transaction capability determining safety.
- The `GET /payment-intent`-style legacy nested payment intent route does not call provider or enforce owner; verify no client still calls it.
- List status/page/limit validation should be added or explicit API contract documented.
- Route-level authentication/authorization gaps should be reviewed with exact router mount and any outer middleware; `orders` router itself does not install a blanket role guard.
- `orderStateService` catches all post-commit event/refund errors and returns the transitioned order. Operational replay/reconciliation path should be confirmed.
- Browser/mobile race behavior, replica-set availability, webhook retries and actual role policies remain unverified.

## Reviewed source ledger

Full source files reviewed: `backend/src/routes/orders.ts`, `backend/src/domains/operations/controllers/orderController.ts`, `backend/src/controllers/orderAssignmentController.ts`, `backend/src/domains/orders/services/orderStateService.ts`, and `backend/src/models/Order.ts`. Route mount verified at `backend/src/createApp.ts`. Additional relevant service call site skimmed in `backend/src/domains/operations/services/orderBuilder.ts`. Current line references are embedded in this report and refer to the recorded repository commit/current audit checkout.
