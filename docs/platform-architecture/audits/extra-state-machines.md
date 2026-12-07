# Status and state machine audit

Static source inspection only. Scope is status-bearing models and transition logic for user/product/order/payment/inventory/delivery/route/refund/support/notification/background/tracking, with cross-checks against web/mobile UI. This is a bounded state audit, not a runtime test or a claim that every enum in the repository is listed.

## Highest impact state inconsistencies

### Order: persisted enum, authoritative machine, delivery UI and clients differ

- `backend/src/domains/orders/enums/OrderStatus.ts:1-18` defines `CREATED`, `CONFIRMED`, `PACKED`, `ASSIGNED`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `ARRIVED`, `DELIVERED`, `FAILED`, `RETURNED`, `CANCELLED`.
- The Mongoose `Order.orderStatus` enum also permits `PENDING_PAYMENT` (`backend/src/models/Order.ts:487-504`), while `orderStateService.normalizeOrderStatus` maps `PENDING` and `PENDING_PAYMENT` to `CREATED` (`backend/src/domains/orders/services/orderStateService.ts:104-121`). The model migration helper separately maps legacy lowercase `pending` to `PENDING_PAYMENT` (`backend/src/models/Order.ts:641-665`). Consequently the compatibility mapper and transition service do not share one canonical representation.
- Authoritative transitions are `CREATED→CONFIRMED/CANCELLED`, `CONFIRMED→PACKED/CANCELLED`, `PACKED→ASSIGNED/CANCELLED`, `ASSIGNED→PICKED_UP/PACKED`, `PICKED_UP→IN_TRANSIT`, `IN_TRANSIT→DELIVERED/FAILED`, `ARRIVED→DELIVERED/FAILED`, `FAILED→RETURNED`; `OUT_FOR_DELIVERY` and terminal states have no outgoing transition (`orderStateService.ts:55-71`). `OUT_FOR_DELIVERY` is normalized to `IN_TRANSIT` for transition checks (`:104-121`).
- A second `DELIVERY_ALLOWED_TRANSITIONS` map describes `IN_TRANSIT→ARRIVED→DELIVERED/FAILED` (`orderStateService.ts:73-93`), but the delivery-partner role guard does not authorize `IN_TRANSIT→ARRIVED`; it permits direct delivery/failure from `IN_TRANSIT` (`:171-181`). `ARRIVED` is documented as a UI substate backed by `arrivedAt`, not the usual persisted order status. Any caller that treats the UI map as an orderStatus write contract can get a 403/409.
- Mobile admin derives `CREATED` and `PENDING_PAYMENT` actions identically, but its local action list does not model all server role/ownership guards (`apps/customer-app/src/utils/orderStateUtils.ts:11-25`). Admin list filters omit several valid states (`apps/customer-app/src/screens/admin/AdminOrdersScreen.tsx:35-45`). Mobile delivery includes `cancelled` among active-list statuses (`apps/customer-app/src/utils/deliveryOrderFlow.ts:8-25`), although its action derivation then suppresses most actions.
- Customer socket tracking treats only `DELIVERED` and `FAILED` as terminal (`apps/customer-app/src/hooks/useOrderTrackingSocket.ts:28,49-64`), while the full tracking screen includes `CANCELLED`, `CANCELED`, and `RETURNED` (`apps/customer-app/src/screens/orders/OrderTrackingScreen.tsx:30`). This can leave the socket alive for cancelled/returned orders. The shared `useCustomerLiveTracking` stops at `DELIVERED|CANCELLED|REFUNDED` (`frontend/src/hooks/useCustomerLiveTracking.ts:37-53`), so it omits `FAILED|RETURNED` and includes `REFUNDED`, which is not an `OrderStatus` enum value.

### Payment: four unrelated vocabularies coexist

1. Backend high-level `PAYMENT_STATES`: `CREATED`, `AUTHORIZED`, `PAID`, `FAILED` (`backend/src/domains/payments/types.ts:1-6`).
2. Backend gateway `PaymentIntentStatus`: `CREATED`, `GATEWAY_ORDER_CREATED`, `PAYMENT_PROCESSING`, `PAYMENT_RECOVERABLE`, `PAYMENT_PENDING_EXTERNAL`, `VERIFYING`, `CAPTURED`, `FAILED`, `CANCELLED`, `EXPIRED` (`types.ts:8-21`) with its own allowed-transition matrix (`paymentIntentStateMachine.ts:3-14`).
3. `Order.paymentStatus`: only `PENDING`, `PAID`, `FAILED`; embedded legacy `Order.paymentIntent.status` is lowercase `pending|processing|completed|failed|expired` (`backend/src/models/Order.ts:310-312,475-483`).
4. Shared package `PaymentStatus`: `PENDING`, `PROCESSING`, `PAID`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`, `CANCELLED` and event-based transitions (`packages/shared-utils/src/payment/paymentStateMachine.ts:12-29,55-76`). Separately, web checkout uses local `IDLE`, `ORDER_CREATED`, `PAYMENT_INITIATED`, `PAYMENT_PROCESSING`, `PAYMENT_CONFIRMED`, `PAYMENT_FAILED`, `PAYMENT_RECOVERABLE` (`frontend/src/payments/paymentStateMachine.ts:1-21`).

These layers are not interchangeable: e.g. backend gateway `CAPTURED` is not the same enum token as order `PAID`; frontend local `PAYMENT_CONFIRMED` is not persisted backend `AUTHORIZED`/`PAID`; shared utility supports partial refund states that the order field does not. Treat the backend intent + order + ledger records as distinct machines and require explicit mapping at their boundaries. No single shared mapping table was found in this scope.

### Support request: terminal metadata can become stale

`SupportRequest` stores `OPEN|IN_PROGRESS|RESOLVED` (`backend/src/models/SupportRequest.ts:3,36-40`). Admin update accepts `IN_PROGRESS` or `RESOLVED` and sets `resolvedAt/resolvedBy` only when resolving; changing a resolved row back to `IN_PROGRESS` leaves those resolution fields intact (`backend/src/controllers/supportRequestController.ts:118-132`). No reopen or closed terminal state exists in this model.

## State inventory from inspected source

| Domain | Persisted / authoritative states | Transition or derived state source | Notes |
|---|---|---|---|
| User account | `pending`, `active`, `suspended` | `backend/src/models/User.ts:285-294`; auth middleware guards active/suspended | Separate from delivery partner `isActive`, KYC, availability. |
| Product | `draft`, `published`; also `isActive`, `isSellable`, `deletedAt` | `backend/src/models/Product.ts:155-173` | Multiple booleans and publication status can represent overlapping availability. No single transition machine found. |
| Order | 13 enum values plus legacy `PENDING_PAYMENT` schema value | `OrderStatus.ts`, `orderStateService.ts`, `Order.ts` | `ARRIVED` substate and `OUT_FOR_DELIVERY` normalization are compatibility seams. |
| Delivery status | `unassigned`, `assigned`, `picked_up`, `in_transit`, `arrived`, `delivered`, `cancelled` | `Order.ts:506-509`; mobile `deliveryOrderFlow.ts` | Parallel to `orderStatus`; updates are not guaranteed to be atomic together by enum declaration alone. |
| Payment intent | 10 uppercase statuses | `payments/types.ts`, `paymentIntentStateMachine.ts` | `CAPTURED`, `FAILED`, `CANCELLED`, `EXPIRED` have no outgoing transitions. |
| Order payment | `PENDING`, `PAID`, `FAILED` | `Order.ts:475-483` | Differs from intent and shared payment machine. |
| Embedded legacy payment intent | lowercase `pending`, `processing`, `completed`, `failed`, `expired` | `Order.ts:310-312` | `completed` does not match uppercase gateway state `CAPTURED`. |
| Legacy Payment model | lowercase gateway lifecycle | `backend/src/models/Payment.ts` | Separate from `PaymentIntent`; legacy endpoints coexist. |
| Refund request | `REQUESTED`, `PROCESSING`, `COMPLETED`, `FAILED` | `RefundRequest.ts:3-8`; refund service | Processing can be ambiguous after provider failure; state change needs reconciliation. |
| Inventory reservation | `ACTIVE`, `COMMITTED`, `RELEASED`, `EXPIRED` | `InventoryReservation.ts:3-8`; reservation service | Unique `(orderId, productId)` reservation; terminal/re-activation paths. |
| Delivery partner KYC | `NOT_STARTED`, `PENDING`, `VERIFIED`, `REJECTED` | `DeliveryBoy.ts:20,93-99` | Independent of `User.status` and partner `isActive`. |
| Partner availability | `available`, `busy`, `offline` plus `isActive` | `DeliveryBoy.ts:136-141` | No shift state in this model; several booleans/statuses gate eligibility. |
| Route | `CREATED`, `ASSIGNED`, `IN_PROGRESS`, `COMPLETED` | `Route.ts:5,79-84` | Route state is separate from each contained order state. |
| Delivery attempt | `SUCCESS`, `FAILED`; reasons `CUSTOMER_NOT_AVAILABLE`, `CUSTOMER_REJECTED`, `ADDRESS_ISSUE` | `DeliveryAttempt.ts:3-8,44-56` | Unique `orderId` index and immutable record hook mean only one row per order; retry semantics need reconcile against “attempt” naming. |
| Support | `OPEN`, `IN_PROGRESS`, `RESOLVED` | `SupportRequest.ts:3,36-40`; controller | Reopening from resolved retains resolution audit fields. |
| Notification channel lifecycle | `sent`, `delivered`, `opened`, `clicked`, `failed`; channels push/socket/inApp | `Notification.ts:3,89-99` | Per-channel lifecycle; not same as push retry job status. |
| Push retry | `pending`, `succeeded`, `dead_letter` | `PushRetry.ts:23,64-69` | Separate delivery retry status. |
| Outbox event | `PENDING`, `DISPATCHING`, `DISPATCHED`, `FAILED`, `DEAD_LETTER` | `OutboxEvent.ts:3,34-38`; dispatcher | Dispatcher dead-letters after `deliveryAttempts > 10`, but also marks a record `FAILED` when `totalAttempts >= maxAttempts` (default 25) (`outboxDispatcher.ts:18,33,118,206-227`). These are two distinct counters and terminal statuses; confirm intended operator semantics and recovery visibility. |
| Reconciliation run | `RUNNING`, `COMPLETED`, `FAILED`, `ABANDONED` | `domains/payments/models/ReconciliationRun.ts:3-10` | Subservice categories are a separate enum. |
| Tracking internal semantic | `AT_PICKUP`, `PICKED_UP`, `IN_TRANSIT`, `NEAR_DESTINATION`, `DELIVERED_CANDIDATE` | `trackingProjectionStore.ts:3-21`; `phase2/fsm.ts` | Derived projection states; not order writes. Customer checkpoints collapse to `PICKED_UP`, `ON_THE_WAY`, `NEARBY`, `DELIVERED`. |
| Tracking freshness/movement | `LIVE|STALE|OFFLINE`; `MOVING|STATIONARY|UNKNOWN`; confidence `HIGH|MEDIUM|LOW` | `trackingProjectionStore.ts:3-15` | Telemetry state, separate from fulfillment lifecycle. |
| Tracking incident | `OPEN`, `ACKED`, `CLOSED` | `domains/tracking/phase5/incidents/types.ts:15` | Escalation/ack state distinct from order status. |

## Other state interpretation gaps

- User access is modeled by `User.status`; delivery eligibility additionally uses `DeliveryBoy.isActive`, KYC, availability, current load and assignment. Admin filters/screens often label these as one status dimension, so the displayed filter must be checked against the actual query field before relying on it.
- Product `status='published'` is not sufficient alone to infer customer-visible; catalog also filters soft delete and `isSellable`, while schema carries `isActive` separately.
- Order `deliveryStatus` and `orderStatus` duplicate lifecycle information. Tracking, active-order lists and action gates selectively consult one or both; casing normalization is inconsistent across consumers.
- Refund, payment capture, inventory reservation, COD, route, outbox, and support statuses belong to different aggregates. A string status on one aggregate is not evidence that a related aggregate transition completed.
- `packages/shared-utils/src/payment/paymentStateMachine.ts` is exported from the shared utility index, but no app/backend source import was found in this focused search; web uses its own `frontend/src/payments/paymentStateMachine.ts`. Confirm package consumer scope before treating the shared enum as canonical.

## Files reviewed

The machine-readable ledger lists the source paths inspected. Generated output, `node_modules`, compiled `dist`, tests and third-party source were excluded from this bounded state audit.
