# Cancellation, return and refund cross-flow audit

Static source audit only. This report traces the current customer and admin UI calls to backend route/state/refund behavior. It does not execute an API, database transaction, or payment provider.

## Customer cancellation

- The mobile order detail screen shows Cancel for raw statuses `CREATED`, `PENDING`, and `CONFIRMED`; it requires a reason, then calls `PUT /orders/:id/cancel` with `{reason}` and refetches on success (`apps/customer-app/src/screens/orders/OrderDetailScreen.tsx:99-113`; `apps/customer-app/src/api/ordersApi.ts:36-43`). `PENDING` is normalized to `CREATED` by the backend state service.
- The mounted backend order route requires authentication (`backend/src/routes/orders.ts:25-32`). `cancelOrder` maps an admin role to ADMIN and every other authenticated role to CUSTOMER, then delegates to `orderStateService.transition` (`backend/src/domains/operations/controllers/orderController.ts:188-213`). The transition service verifies customer ownership and permits a CUSTOMER to cancel only from CREATED (`orderStateService.ts:156-168`, ownership check around lines 302-315). Thus the mobile UI also offers CONFIRMED cancellation, but the authoritative backend rejects it; it does not offer cancellation for some later statuses.
- Web customer pages include a policy page, but this audit found no customer order-detail cancellation mutation wired in the reviewed web pages. Admin orders UI exposes cancel for CREATED/CONFIRMED/PACKED; backend ADMIN transitions match those states (`frontend/src/pages/AdminOrdersPage.tsx:847-883`; `orderStateService.ts:181-199`). The backend cancellation endpoint itself is only authenticated, not router-level admin restricted; state/role transition rules are relied on for the admin/customer distinction.

## Cancellation effects

Cancellation transitions are executed through `orderStateService` with a Mongo session/transaction when the service owns the session, and the order history/event are written with the state update. For cancellation from CREATED, CONFIRMED, PACKED, or ASSIGNED it releases active reservations and invokes idempotent committed-stock restoration with reason `CANCELLED` (`backend/src/domains/orders/services/orderStateService.ts:400-423`). A unique adjustment makes stock restoration once-only in the reservation service. Note that the role guard currently allows ADMIN cancellation from CREATED/CONFIRMED/PACKED and CUSTOMER only from CREATED, while the state transition map itself does not allow cancellation from ASSIGNED; the broader inventory branch includes ASSIGNED but is unreachable through that map as audited.

After commit, the service publishes cancellation event/notification, then always invokes `refundPaidOrderOnCancellation` as a best-effort post-commit step (`orderStateService.ts:707-720`). Failure is logged and swallowed, so successful cancellation and stock restoration do not guarantee a completed refund.

For paid orders, the helper finds the payment intent and captured ledger amount, alerts and skips if there is no positive capture, then creates an idempotent full-capture refund request using key `cancel_refund:<orderId>`. It executes the gateway refund only when the refund execution kill switch is enabled; ambiguous failures are deferred to reconciliation and never thrown back into cancellation (`backend/src/domains/payments/refunds/refundService.ts:595-690`). The helper does not derive refund amount from returned line items; cancellation amount is the captured total.

## Refund request UI/API mismatch

- Mobile presents Request Refund only when status is DELIVERED and paymentStatus is PAID, and sends `{reason}` to `POST /orders/:id/refund` (`OrderDetailScreen.tsx:99-125`; `apps/customer-app/src/api/ordersApi.ts:45-52`).
- The mounted `backend/src/routes/orders.ts` route list has no `POST /:id/refund` handler (lines 25-32); the refund paths found are admin-only `/refunds`, `/refunds/execute`, and `/refunds/:orderId` in `backend/src/routes/internalRefunds.ts:13-22`. Consequently the customer mobile request appears unimplemented/unmounted in this route tree. It does not call the internal admin refund API.
- The customer-facing web Cancellation & Returns page describes cancellation before shipping and a post-inspection return/refund process as policy copy, but is static content, not a return-request form or API workflow (`frontend/src/pages/CancellationReturnsPage.tsx:63-125`). Its policy promises broader cancellation eligibility than the backend customer guard (CREATED only).

## Return lifecycle

The backend has an admin-only `POST /orders/:id/return` route which calls the transition service with `toStatus: RETURNED` and a `returnReason` (`backend/src/routes/admin.ts:631-654`). The state machine allows FAILED→RETURNED, with ADMIN role guard; transition code records `returnReason`, releases active reservations and restores committed stock once using reason `RETURNED` (`backend/src/domains/orders/services/orderStateService.ts:67`, role guard lines 181-199, inventory branch 432-444). No customer return-request workflow, return eligibility window, returned-item inspection/quantity selection, or return-specific refund amount calculation was found in the inspected UI/route paths. A return status transition is not itself a refund request.

## Refund request and execution safeguards

Internal refund APIs are authenticated, require admin role and write audit log middleware. Request creation requires order ID, payment intent ID, positive amount, currency and idempotency key. The service verifies paid order, payment intent/order relationship and positive CAPTURE ledger sum, and rejects if REQUESTED/PROCESSING/COMPLETED amounts plus new amount exceed captured total. Allowed refund states are REQUESTED→PROCESSING/FAILED and PROCESSING→COMPLETED. Completion writes a negative REFUND ledger event and marks the request completed transactionally. The API applies a global refund execution kill switch. These are administrative/provider refund controls, separate from customer self-service return requests.

## Confirmed gaps and questions

1. Mobile customer refund request posts to an unmounted route; either wire a customer-authorized request workflow or remove/replace the UI action.
2. Mobile cancellation advertises CONFIRMED while backend permits customer cancellation only from CREATED; align UX/policy or rule after a business decision.
3. Policy promises pre-shipping cancellation and inspection-based returns, but backend rules allow customer cancellation only at CREATED and expose no customer return-request flow.
4. Clarify whether FAILED→RETURNED is an operational failed-delivery return-to-hub transition or a customer product return. Current state name conflates concepts.
5. Define return item quantities, inspection outcome, refund amount/tax/delivery proration, and inventory disposition. No source-backed rule found in audited path.
6. Cancellation commits order/inventory before best-effort refund; expose refund request/status to the customer and define operator recovery for skipped/no-capture/error cases.
7. The inventory cancellation code handles ASSIGNED although transition matrix/actor guards do not allow cancellation from ASSIGNED; verify if this branch is intentionally unreachable or stale.
8. Source audit did not establish whether cancellation notifications/outbox failures are retried successfully or whether a customer can see cancellation-refund reconciliation state.

## Reviewed source files

`backend/src/routes/orders.ts`, `backend/src/routes/admin.ts`, `backend/src/domains/operations/controllers/orderController.ts`, `backend/src/domains/orders/services/orderStateService.ts`, `backend/src/domains/orders/services/inventoryReservationService.ts`, `backend/src/routes/internalRefunds.ts`, `backend/src/domains/payments/controllers/internalRefunds.controller.ts`, `backend/src/domains/payments/refunds/refundService.ts`, `backend/src/domains/payments/models/RefundRequest.ts`, `frontend/src/pages/CancellationReturnsPage.tsx`, `frontend/src/pages/AdminOrdersPage.tsx`, `apps/customer-app/src/screens/orders/OrderDetailScreen.tsx`, `apps/customer-app/src/api/ordersApi.ts`.
