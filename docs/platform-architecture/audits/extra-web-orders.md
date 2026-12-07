# Web post-purchase, tracking, review and support audit

Static source review only. This is a bounded audit of customer web post-purchase surfaces and the admin support inbox. It does not establish backend runtime behavior or complete route/controller reachability.

## Order history and detail

- Customer order surfaces are guarded by authenticated customer role: `/orders`, `/orders/:orderId`, `/order/:id` (`frontend/src/App.tsx:463-486`).
- `OrdersPage` fetches `GET /api/orders` directly with `Authorization: Bearer <Redux accessToken>` and JSON content type; it manages loading, error/retry, client-side status filtering, and empty states (`pages/OrdersPage.tsx:68-109, 127-131, 272-345`). It consumes `data.orders || []` and has no pagination in the inspected UI.
- Display status mapping is partial: CREATED/PENDING→pending, ASSIGNED→processing, PICKED_UP/IN_TRANSIT→shipped, DELIVERED→delivered, CANCELLED→cancelled; other statuses pass through raw (`OrdersPage.tsx:112-124`). Payment labels cover paid, refund_pending, refunded and partially_refunded; paid timestamps are formatted with `en-GB` locale. These are presentation mappings, not state transitions.
- Order rows navigate to detail; cancelled orders omit that detail action in the inspected branch (`OrdersPage.tsx:496-498`). Non-cancelled orders show details. Order-success page links back to order details (`OrderSuccessPage.tsx:30-41`).
- `OrderDetailsPage` fetches `GET /api/orders/:id` using Redux token, accepts either `{order}` or a bare order, distinguishes HTTP 404 and 400, and renders a generic failure for other errors (`pages/OrderDetailsPage.tsx:89-145`). It presents item/price/payment information and optional refunds. Refund UI is gated by a feature flag and only appears when returned `order.refunds` is a nonempty array (`:151-170, 194-204, 605-660`). It computes displayed refunded amount by summing statuses COMPLETED and PARTIAL; known status copy also includes REQUESTED, INITIATED, PROCESSING, FAILED. This is read-only customer display; no customer refund mutation was found in these surfaces.
- No invoice/GST invoice download link or API call was found in `OrdersPage`/`OrderDetailsPage` inspected source. Invoice availability must be mapped elsewhere or treated as an unresolved UI/API connection, not assumed absent platform-wide.

## Tracking and timeline

- `OrderTrackingPage` calls `GET /api/orders/:id` with token from `localStorage`, refreshes after order status socket changes, applies payment status socket updates locally, and verifies a `paid` event with a second order fetch before showing “Payment confirmed” (`pages/OrderTrackingPage.tsx:34-47, 94-149`). This credential source differs from `OrdersPage`/`OrderDetailsPage` Redux token source.
- **Critical demo fallback:** any non-OK HTTP response causes the tracking page to substitute a hard-coded sample order, including synthetic address, rider phone/name, paid status, future ETA and completed milestones (`OrderTrackingPage.tsx:43-88`). A fetch exception only logs and leaves the order unset (`:89-91`). Production errors can therefore show fabricated tracking data rather than a failure state.
- Live tracking starts while an order ID/status exists and order status is not DELIVERED/CANCELLED/REFUNDED (`:22-32`). `useCustomerLiveTracking` joins a socket room with order/user data; listens for `order:location:update`; starts polling fallback when socket is disconnected/stale; polling calls `GET /api/orders/:orderId/tracking`, aborts on cleanup, and caches latest location in sessionStorage (`hooks/useCustomerLiveTracking.ts:79-154, 179-263, 271-299`).
- Client join payload and backend authorization are not fully reconciled here. The hook logs connection and receive activity; exact privacy/access guarantees require the tracking backend report. Client stop list omits FAILED/RETURNED, unlike other order timeline terminal handling, so tracking may remain enabled for those statuses unless `shouldStopTracking` captures them.
- Shared customer timeline builder maps order milestones and status aliases. Notably ORDER_RETURNED maps to FAILED; status normalization and timestamp coalescing can affect the displayed milestone state (`utils/customerOrderTimeline.ts:42-92, 132-180`). The timeline is a projection, not a backend state machine.

## Cancellation, returns and refund policy UI

- `CancellationReturnsPage` is static policy copy, not a mutation flow. It says cancellation is available before shipment, directs customers to `support@yourstore.com`, claims full refund, describes seven-day returns and manual review/pickup/refund steps (`pages/CancellationReturnsPage.tsx:63-118`). No order ID lookup, cancel API, return API, eligibility validation, refund calculation or state tracking is present in this page.
- Policy copy conflicts with source-mapped backend order transition scope: customer cancellation is described in backend audit as only CREATED→CANCELLED, while this page describes a broad “before shipped” threshold. This needs product/business reconciliation. Policy email `support@yourstore.com` also differs from the Help Support page's `support@csstore.com`.
- Refund status UI in order detail is conditional and observational only. Backend refund admin/manual amount semantics and refund state are covered in the payments audit; do not infer a customer return workflow from that backend capability.

## Reviews

- Product detail uses `getProductReviews` and `createProductReview` RTK Query endpoints (`frontend/src/store/api.ts:290-321`); read GET `/products/:productId/reviews?page=1&limit=10` and POST same path with rating/comment. Review tag invalidation refetches review and product data.
- UI requires nonzero rating and nonblank text; unauthenticated users are prompted to log in; HTTP 401 triggers login, 409/duplicate code gets duplicate-review messaging, other failures display API error (`pages/ProductDetailPage.tsx:51-73, 236-273`). The submitted UI does not include review images despite displaying image fields from API data.
- If review API returns no aggregate, product card heading can show hard-coded fallback rating/count (`ProductDetailPage.tsx` around line 509); distinguish this presentation placeholder from persisted review data. Backend review ownership, duplicate index and product/purchase eligibility are covered in `catalog-search.md`; purchase-eligibility enforcement was not observed in that bounded backend review.

## Support request lifecycle

- Customer `/customer-care` form is a separate path from `/help-support`. It requires authenticated user before submission, message length ≥3 after trim, and optional phone exactly ten digits. It embeds supplied name/email into the free-text message, sends `POST /api/support/requests` with category, optional subject, message and phone, then clears fields on success. `orderId` is supported by API schema but is not supplied by this form (`pages/CustomerCarePage.tsx:52-113`, `store/api.ts:719-728`). 401 redirects to login; other errors toast; submit shows success copy promising response within 24 hours.
- `HelpSupportPage` provides phone/mail actions and routes its “live chat” action to customer-care/delivery help page because live-chat infrastructure is not available per code comment (`pages/HelpSupportPage.tsx:80-91`). Contact address there is `support@csstore.com`, inconsistent with cancellation policy email.
- Admin `/admin/support` is admin-role gated (`App.tsx:707-712`). Inbox queries `GET /api/admin/support-requests` filtered by status (`OPEN` default, `ALL` uses limit 100) and supports `POST /api/admin/support-requests/:id/resolve` with `IN_PROGRESS` or `RESOLVED`, optional prompt-based admin note. Failures use `window.alert`; no assignment/owner action appears in reviewed UI (`admin/support/SupportInboxPage.tsx:22-40`).
- API cache invalidates support inbox after resolve. Backend persistence, authorization and notification behavior are not traced in this frontend slice; see backend-specific report.

## Source/API map

| Surface | Trigger | Client path | API / transport | Status / caveat |
|---|---|---|---|---|
| Order list | Customer opens `/orders` | `pages/OrdersPage.tsx` | `GET /api/orders` | No pagination surfaced; partial status aliases |
| Order detail | Row click `/orders/:id` | `pages/OrderDetailsPage.tsx` | `GET /api/orders/:id` | Refund array is read-only and feature gated |
| Tracking | `/order/:id` | `pages/OrderTrackingPage.tsx` | order GET + socket + tracking GET | Synthetic hard-coded order on non-OK response |
| Live rider location | Active tracking status | `hooks/useCustomerLiveTracking.ts` | socket `join_order_room`, event `order:location:update`; polling `/api/orders/:id/tracking` | Access contract not reconciled here |
| Customer review | Product detail form | `ProductDetailPage.tsx` | GET/POST `/api/products/:id/reviews` | 401/409 handling; no image submit |
| Customer support | `/customer-care` submit | `pages/CustomerCarePage.tsx` | POST `/api/support/requests` | Requires login; name/email embedded in message |
| Admin support | `/admin/support` | `admin/support/SupportInboxPage.tsx` | GET `/api/admin/support-requests`; POST resolve | Admin guarded; prompt/alert interaction |
| Cancellation/returns policy | `/cancellation` | `pages/CancellationReturnsPage.tsx` | None | Static claims conflict with backend cancellation guard |
| Invoice | Order details | No link/request found in reviewed pages | None found in these files | Requires verification elsewhere |

## Unresolved checks

1. Trace mounted support request routes through controller/service/model, persistence and customer notification.
2. Confirm tracking socket room authorization and polling route ownership checks against this UI's join payload.
3. Replace or explicitly gate the tracking mock fallback; verify why all non-OK responses become demo order data.
4. Reconcile client terminal statuses and shared milestone aliases with authoritative backend states.
5. Find invoice endpoints and customer consumer, or record missing customer invoice connection.
6. Reconcile cancellation policy terms, support email destinations, backend eligibility and refund mechanics.
7. Verify `orderId` should be included in support form and whether customer can view prior tickets.

## Reviewed paths

`frontend/src/App.tsx`; `frontend/src/pages/OrdersPage.tsx`; `frontend/src/pages/OrderDetailsPage.tsx`; `frontend/src/pages/OrderTrackingPage.tsx`; `frontend/src/pages/OrderSuccessPage.tsx`; `frontend/src/pages/CancellationReturnsPage.tsx`; `frontend/src/pages/HelpSupportPage.tsx`; `frontend/src/pages/CustomerCarePage.tsx`; `frontend/src/components/OrderTimeline.tsx`; `frontend/src/hooks/useCustomerLiveTracking.ts`; `frontend/src/hooks/useOrderWebSocket.ts`; `frontend/src/utils/customerOrderTimeline.ts`; `frontend/src/pages/ProductDetailPage.tsx`; `frontend/src/store/api.ts`; `frontend/src/admin/support/SupportInboxPage.tsx`.
