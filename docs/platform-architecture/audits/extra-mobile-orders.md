# Mobile post-purchase flows: orders, tracking, cancellation, refund, invoice, support

Static source audit only. No app, API, database, payment provider or socket server was run. The companion `extra-mobile-orders-coverage.json` records the inspected paths.

## Order list and details

`OrdersNavigator` registers only `Orders`, `OrderDetail`, and `OrderTracking`. The list queries `GET /orders` through `useGetOrdersQuery(undefined)` and consumes the first response page; it does not request subsequent pages or expose pagination controls. Search is a 300ms local filter over the fetched orders and item names. The list maps statuses into a small friendly set: `PACKED`, `ASSIGNED`, `PICKED_UP`, `IN_TRANSIT`, and `OUT_FOR_DELIVERY` all become “On the way”; unknown statuses default to “Pending”. This hides distinctions such as returned/arrived states.

Backend `getOrders` defaults to page 1 and limit 20, sorts newest first, returns `{orders,pagination}`, and populates rider name/phone/vehicle and product images. Thus the app displays at most 20 orders with no explicit way to load older pages. Source: `OrdersListScreen.tsx:142-148, 185-218`; backend `domains/operations/controllers/orderController.ts:20-62`.

The detail screen reads `order.orderStatus` only through a `status` compatibility alias, and gates cancellation on `CREATED`, `PENDING`, or `CONFIRMED`; refund action is shown when status is `DELIVERED` and payment status is `PAID`. Client inputs include a cancellation reason and refund reason, but backend cancellation controller calls `orderStateService.transition` without passing `req.body.reason`. Refund is sent to `POST /orders/:id/refund`; no such handler appears in the inspected `routes/orders.ts`, and the invoice router mounted under `/orders` only adds `/:id/invoice`. Therefore the mobile request currently appears unserved (404), pending whole-router reconciliation. The success message claims a 3–5 business day refund timeline, while the static policy page states different method-specific timelines.

Source: `OrderDetailScreen.tsx:99-127`; `ordersApi.ts:36-59`; backend `routes/orders.ts:26-34, 76-77`; `domains/operations/controllers/orderController.ts:188-216`.

## Tracking contract mismatch

`OrderTrackingScreen` calls `GET /orders/:id/tracking` and, when the socket client is disconnected, polls every 30 seconds. It subscribes to socket delivery-location updates while focused. The UI also reads `status`, `timeline`, `refunds`, `partnerLocation`/`liveLocation`, `deliveryLocation`, `partner`, `eta`, and `distance` to build the timeline, map, ETA card and partner information.

The inspected mounted HTTP handler first verifies order ownership, then returns only one of:

- `{trackingState:"HIDDEN"}` when customer reads are disabled;
- `{trackingState:"OFFLINE",lastUpdatedAt:null,freshnessState:"OFFLINE"}` when no projection exists; or
- `{trackingState:"AVAILABLE",lastUpdatedAt,freshnessState}` when a projection exists.

It does not return the fields the screen renders. The socket can provide coordinates separately, but does not fill status, timeline, refund state, partner metadata, ETA or distance through this query. If no socket events arrive, the screen can show the map shell but lacks partner/customer coordinates and ETA. This is a connected-looking screen whose actual HTTP response contract does not supply its expected view model. Source: `OrderTrackingScreen.tsx:66-90, 125-153, 203-220, 258-325`; backend `routes/orders.ts:32-74`.

There is also a screen control-flow risk: if the tracking endpoint returns HTTP 200 with `trackingState:"HIDDEN"` or `"OFFLINE"`, RTK Query considers it successful. The screen's error fallback will not render, and it currently does not branch on `trackingState` before attempting status/map/timeline rendering. Runtime appearance needs browser/device verification.

## Cancellation, return and refund policy

`CancellationScreen` is static copy: it promises returns within seven days, pickup arrangement, cancellation before dispatch, and method-specific refund timing. It does not submit a return request, check item eligibility, or link the policy to an order. The detail screen offers a generic refund reason text box for any delivered paid order, without return item/quantity selection; the request omits an amount so even if a backend endpoint is added, the actual requested refund calculation/eligibility must be established server-side.

The cancellation modal requires a reason, but backend `cancelOrder` ignores that reason and only asks the state service for `CANCELLED`. Server state/role/ownership checks remain authoritative; frontend eligibility is a presentation convenience. Paid-order cancellation invokes a best-effort post-commit refund path in the state service (see order-state/payment audit), which is separate from this mobile refund mutation.

Source: `CancellationScreen.tsx:10-70`; `OrderDetailScreen.tsx:99-127`; `ordersApi.ts:36-51`; backend `domains/operations/controllers/orderController.ts:188-216`; `domains/orders/services/orderStateService.ts:700-720`.

## Invoice

Mobile API declares `GET /orders/:id/invoice` as returning `{invoiceUrl:string}`, but the mounted backend invoice route checks order owner/admin and `paymentStatus === PAID`, generates an invoice if absent, then streams a PDF with `Content-Type: application/pdf` and `Content-Disposition: attachment`. A search of mobile screens found no consumer of `useGetOrderInvoiceQuery`, so there is no invoice-download action in the inspected customer order screens. This is both a return-shape mismatch and an unconnected feature surface.

Source: `ordersApi.ts:54-59`; backend `domains/invoice/routes/invoice.routes.ts:25-84`; mount `backend/src/createApp.ts:229,276`.

## Support and success state

The order-detail “Contact Support” row has no `onPress`, so it is inert in this screen. A separate Help & Support screen opens phone, WhatsApp, and email through OS linking; FAQs are static. No order ID is attached to those contacts. The support screen embeds a literal phone number/email; verify these against approved support contacts before treating them as live production destinations.

On success, `OrderSuccessScreen` fetches the order and logs an analytics event, but displays a hardcoded “20–25 mins” estimate and automatically navigates to tracking after seven seconds without checking delivery status or tracking availability. Its recommendations query requests `{featured:true}`, while the catalog query’s supported parameters should be cross-checked. The two animation assets are remote URLs, so the screen is not fully offline-renderable.

Source: `OrderDetailScreen.tsx:264-285`; `HelpSupportScreen.tsx:8-24, 42-70`; `OrderSuccessScreen.tsx:43-92, 127-165`; `OrdersNavigator.tsx:8-15`.

## Main gaps and follow-up

1. Reconcile the tracking response type with the actual screen model. Add explicit `HIDDEN`/`OFFLINE` rendering and verify the socket event fills only the fields it actually carries.
2. Provide or remove the mobile refund mutation; define return eligibility, line-item quantities, amount/tax/delivery calculation, idempotency and refund status polling.
3. Decide and persist cancellation reason if required by support/analytics policy.
4. Implement invoice download against PDF bytes or correct the API contract; add an order-screen consumer and verify owner authorization.
5. Replace hardcoded ETA and static return/refund commitments with backend/business-approved values.
6. Connect the detail support row and pass order context if the support workflow expects it.
7. Add order-list pagination or make the intended 20-order limit explicit.

This audit does not establish runtime rendering, deployed feature-flag state, socket reachability, or whether another dynamically mounted refund route exists outside the inspected route assembly.
