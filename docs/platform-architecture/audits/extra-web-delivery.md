# Web delivery partner surfaces: source audit

Static source review only. The web delivery UI is a role-gated React surface in the shared `frontend` app. It is not a separate delivery web application. Findings below trace the active route entry and the home, earnings, notification, location, socket, and order-action paths. This is a bounded review, not a complete audit of every delivery page or runtime deployment.

## Role entry and dashboard

- `frontend/src/App.tsx` mounts `/delivery/signup` and `/delivery/login` publicly; `/delivery`, `/delivery/dashboard`, `/delivery/profile`, `/delivery/earnings-info`, `/delivery/refer`, `/delivery/support`, `/delivery/messages`, `/delivery/settings`, `/delivery-selfie`, `/delivery-profile`, `/delivery/emergency`, `/delivery/help-center`, and `/delivery-settings` use `AuthGate` with required role `delivery` (around lines 732–834).
- `DeliveryDashboard` independently checks Redux auth state and role, then fetches `GET /api/delivery/orders` to gate the dashboard. On 401 it deletes `localStorage.auth` and redirects, without using the Redux logout action. A 403 becomes “Account not ready”; transient failures are only logged and leave the dashboard renderable after loading ends. The response's deliveryBoy value is stored in an unused state variable. `EnhancedHomeTab` then performs another orders fetch, duplicating the initial request (`DeliveryDashboard.tsx:37–100`).
- The active bottom tabs are Home, Earnings, Notifications and More. `HomeTab.tsx` and `EarningsTab.tsx` are legacy alternatives: dashboard renders `EnhancedHomeTab` and `EnhancedEarningsTab` instead.

## Home, order actions and backend wiring

`EnhancedHomeTab` calls `GET /api/delivery/orders`, splits assigned orders into UI groups, listens to Socket.IO refresh events, and exposes pickup, start-delivery, arrived, delivery attempt, OTP verification, failure attempt, COD collection and navigation actions. `backend/src/createApp.ts:279–280` mounts `/api/delivery` to `routes/deliveryAuth.ts`, whose routes require `authenticateToken` and delivery role for protected actions.

- **Accept is broken in the active path:** the client POSTs `/api/delivery/orders/:orderId/accept`, and the mounted route points to `acceptOrder`; the handler unconditionally throws “Order status mutation is frozen. Use orderStateService.transition()” (`backend/src/domains/operations/controllers/deliveryOrderController.ts:625–632`). The UI reports an error and keeps the assignment visible.
- **Reject:** client POSTs `/reject`; backend route is mounted. The handler checks the user and approved delivery profile and finds the order, but inspected implementation does not show an ownership check that the rider owns the active offer before recording rejection. This is a server-side follow-up item, not a claim that the route is unreachable.
- Pickup/start/arrived, COD, attempt, OTP and route endpoints are mounted under `/api/delivery`; client method/path pairs in `EnhancedHomeTab` align for the reviewed actions. Backend source contains additional `/complete` and `/fail` endpoints that this home component does not call directly. The UI's “cancel” action posts a `FAILED` attempt with a failure reason, so its label should not be read as a separate order-cancellation API.
- `getDeliveryOrders` returns orders matching the rider's `DeliveryBoy._id`, user `_id` legacy mapping, or `deliveryPartnerId`; it includes active workflow statuses and computes `allowedActions` using route-next-stop, COD and location state (`deliveryOrderController.ts:486+`). This is the backend's authoritative action data; client status conditionals also independently determine which buttons render.

## Availability, location and tracking

- The enhanced home derives `isOnDuty` only from `deliveryInfo?.availability === "available"` and passes that to `useLiveLocationTracker`. No call to `PUT /api/delivery/status` was found in the reviewed web delivery dashboard/home/settings paths. The backend has a protected status endpoint. The home empty-state tells an offline rider to “Go online”, but the inspected component exposes no corresponding status mutation control. Availability must therefore be changed through another surface or externally; web parity needs verification.
- When authenticated, enabled and available, the hook polls `GET /api/delivery/routes/current`; browser visibility/status selects polling delays (5s OUT_FOR_DELIVERY, 15s ASSIGNED, otherwise 60s or 10s). It uses `navigator.geolocation.watchPosition` with high accuracy, maxAge 5s and timeout 10s. Location samples require a route ID, finite coordinates, accuracy ≤50m, at least 10m movement, speed ≤120km/h, and at least 3s between sends (`useLiveLocationTracker.ts:90–183, 234–352`). Payload includes lat/lng/accuracy/speed/heading/timestamp/routeId and is PUT to `/api/delivery/location`.
- On offline, network error **or any non-2xx server response**, the hook queues the location sample for later replay (`useLiveLocationTracker.ts:185–229`). This includes permanent validation/authorization failures, so replay can retry stale/invalid samples. It does not visibly distinguish transient from terminal errors.
- Tracking is browser foreground geolocation; no background browser tracking is established. GPS permission denial is logged but the hook has no visible user recovery UI in the audited hook. Admin/customer tracking are separate hooks and APIs, not part of this rider location source.

## Earnings and notifications

- Active earnings tab calls `/api/delivery/earnings` (optionally with `from`) and expects `earnings` plus `orders`; the route is mounted and guarded in `deliveryAuth.ts:94`. It computes summary average as `(deliveryFees + tips) / completedOrders`. Its daily chart independently groups returned orders by `createdAt` and sums `order.deliveryFee + order.tip` (`EnhancedEarningsTab.tsx:80–120, 146–175`). Since `deliveryFee` is customer charge while rider earnings are persisted separately, the chart's amount basis does not match a rider earning formula unless the API explicitly remaps it. Backend report source should confirm returned projection before treating the chart as settlement evidence.
- Active notification tab GETs `/api/delivery/notifications`. No corresponding route appears in the mounted `deliveryAuth` router; notification APIs are mounted under the general `/api/notifications` domain. The component intentionally substitutes hardcoded mock notifications on any non-OK response or network failure (`NotificationsTab.tsx:39–104`). It also marks read state locally in the component (around 122+) rather than proving a persisted mutation. The visible list can therefore show invented “payment received”/system notifications when backend retrieval fails.
- Socket code connects after delivery info loads and emits `join_room` for `delivery:<userId>`, then listens for `order:assigned`, `route:order:removed`, `refresh_orders`, `order:cancelled`, `order:statusUpdate` and `notification:refresh` (`EnhancedHomeTab.tsx:450–507`). The exact server room/event names and authorization for joining must be reconciled with the socket audit; UI events trigger a full order refetch rather than applying state deltas.

## APIs mapped in this slice

| UI action | Request | Backend route / status |
|---|---|---|
| Dashboard and order list | `GET /api/delivery/orders` | Mounted, delivery role; returns delivery profile and assigned active orders |
| Accept assignment | `POST /api/delivery/orders/:id/accept` | Mounted; handler throws frozen mutation error (broken) |
| Reject assignment | `POST /api/delivery/orders/:id/reject` | Mounted; offer ownership guard unresolved |
| Pickup / start / arrived | `POST .../pickup`, `/start-delivery`, `/arrived` | Mounted, delivery role |
| Start OTP attempt / verify | `POST .../deliver`, `/verify-otp` | Mounted, delivery role |
| Record failed attempt | `POST .../attempt` | Mounted; UI “cancel” label actually records FAILED attempt |
| COD | `POST .../cod-collection` | Mounted, delivery role |
| Current route | `GET /api/delivery/routes/current` | Mounted; hook polls for route and status |
| Location | `PUT /api/delivery/location` | Mounted, delivery role |
| Availability | `PUT /api/delivery/status` | Mounted, but no caller found in reviewed web delivery surface |
| Earnings | `GET /api/delivery/earnings` | Mounted, delivery role |
| Notifications | `GET /api/delivery/notifications` | No matching mounted route found; UI falls back to mock data |

## Reviewed source ledger

- `frontend/src/App.tsx` — delivery role route registration
- `frontend/src/pages/DeliveryDashboard.tsx` — auth gate, duplicate initial fetch, tab composition
- `frontend/src/components/DeliveryBottomNav.tsx` — active tab navigation
- `frontend/src/components/delivery/EnhancedHomeTab.tsx` — order list/actions/socket/location hook
- `frontend/src/components/delivery/EnhancedEarningsTab.tsx` — earnings API and client aggregation
- `frontend/src/components/delivery/NotificationsTab.tsx` — notifications API and mock fallback
- `frontend/src/hooks/useLiveLocationTracker.ts` — route polling, browser GPS, validation, offline queue
- `frontend/src/store/api.ts` — shared API slice only has a delivery profile query in inspected section
- `backend/src/createApp.ts` — route mount
- `backend/src/routes/deliveryAuth.ts` — protected delivery route map
- `backend/src/domains/operations/controllers/deliveryOrderController.ts` — accept/reject/order list/earnings behavior

## Unresolved verification

- Trace room join authorization and exact event producer/consumer reachability; source labels differ in other socket modules.
- Verify availability mutation UX; the backend endpoint exists but no caller was found in the inspected active dashboard.
- Compare `getEarnings` response item shape and rider earning ledger values with `EnhancedEarningsTab` daily aggregation.
- Determine intended notification endpoint and persistence/read semantics; remove mock notifications from audit evidence or mark them presentation-only.
- Verify offline replay behavior for server 4xx location samples and stale route IDs.
- Inspect delivery profile/KYC/emergency/help pages and account-level activation separately; not exhaustively reviewed here.
