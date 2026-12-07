# Web admin routes and delivery operations

Static source inspection; no live API calls. This report covers the web admin route assignment, route detail/map and delivery partner management screens. It complements, rather than replaces, `admin.md` and `delivery-deep.md`.

## Entry and route flow

`frontend/src/pages/AdminRoutesPreviewPage.tsx` gates its initial request on auth loading, authenticated user, and either `isAdmin` or role `admin` (146–157). It posts `vehicle.type=AUTO` to `/api/admin/routes/compute?mode=preview`, then renders clusters and unclustered orders returned by the backend (159–189). Page text explicitly identifies this as preview only and displays backend-supplied cluster limits. It computes item totals and gross/net display amounts defensively from variant response shapes; fallback net is `max(0,gross−discount)` (70–143).

Partner choices load on opening the assignment modal. The page fetches up to 10 pages of 100 from `/api/admin/delivery-boys-list`, stopping using pages/total/short page (192–245). Client eligibility requires a user and delivery profile, vehicle `AUTO` or `CAR`, `isActive`, user status exactly `active`, and availability `available` (247–262). This is a convenience filter, not an authorization boundary. It posts selected driver ID, preview order IDs and route path to `/api/admin/routes/assign` (271–309), then navigates to routes list on success. API errors clear preview/driver data or show toast. No idempotency header is sent on assignment; server-side duplicate protection is essential.

`AdminRoutesPage.tsx` lists `/api/admin/routes`, fetches the same paginated driver list for manual assignment, and posts `/api/admin/routes/:routeId/assign`. It filters out riders already associated with an ASSIGNED or IN_PROGRESS route in local state, in addition to active/available/vehicle checks. Server must repeat all checks because the list may be stale and other admins can assign concurrently. The single-route request sends driver ID only; it does not carry a UI idempotency key.

`AdminRecentRoutesPage.tsx` polls `/api/admin/routes/recent?limit=50` every 15 seconds while document is visible and backs off to 60 seconds while hidden. It aborts in-flight polling on unmount/token changes. It computes a clamped progress percent from backend count fields when no supplied percentage is valid. Fetch errors clear rows; refresh errors therefore replace prior visible results with empty state.

Route detail and map pages both fetch `/api/admin/routes/:routeId/detail`. `AdminRouteDetailPage.tsx` has a manual refresh and alive guard, normalizes OUT_FOR_DELIVERY as IN_TRANSIT for display, and renders route orders/checkpoints. `AdminRouteMapPage.tsx` renders route/checkpoint map components and uses `useAdminLiveTracking` for updates. The hook reads `accessToken` from `localStorage` independently of Redux, opens Socket.IO with websocket/polling and 10 reconnect attempts, emits `join_room` for `admin_room` with role admin, and filters `driver:location:update` by driver and route. It marks stale location after a configured timeout and tears down socket on unmount. This duplicates token storage/ownership with app auth state; token rotation/logout coordination should be verified. The route page's REST detail endpoint also returns a live-location seed, so map correctness depends on both REST schema and socket event field names agreeing.

## Partner lifecycle and KYC management

`AdminDeliveryBoysPage.tsx` calls `/api/admin/delivery-boys-list`, filters by account status and name/email/phone locally, and exposes approval, suspension and KYC review. Approval uses `PUT /api/admin/delivery-boys/:id/approve`; suspension uses `PUT /api/admin/delivery-boys/:id/suspend`; KYC review uses `POST /api/admin/delivery-boys/:deliveryBoyId/kyc/review` with decision and optional rejection reason. The page refreshes the partner list after successful mutation. KYC rejection is blocked in UI unless a nonempty reason is supplied; backend validation remains authoritative. Document links are delivered by list response and presented for review.

Backend route wiring is confirmed in `backend/src/routes/admin.ts`, mounted by `createApp.ts` at `/api/admin`. The delivery partner list, approval, suspension and KYC review endpoints require JWT and `requireRole(['admin'])`; KYC review also applies `auditLog`. Route compute, preview assignment, list, recent, assign, status and detail endpoints likewise require admin authentication/role and use audit logging. `approveDeliveryBoy` changes User status to active and then updates the DeliveryBoy profile to active/available. These are sequential independent saves, not one transaction: if profile lookup/save fails after user save, user account can be active while delivery profile remains missing/inactive.

KYC review updates state on the delivery profile; approval is a separate action. UI/backend should preserve this distinction, especially if approval can occur without verified KYC. No source evidence in this scoped path guarantees that `approveDeliveryBoy` requires KYC VERIFIED. This should be checked as a policy invariant, not inferred from the UI flow.

## Admin APIs observed

| UI action | Request | Backend route / controller |
|---|---|---|
| Compute preview | `POST /api/admin/routes/compute?mode=preview` | `routes/admin.ts` → `computeRoutes` |
| Fetch partner choices | `GET /api/admin/delivery-boys-list?page=&limit=` | `getAdminDeliveryBoys` |
| Persist preview cluster assignment | `POST /api/admin/routes/assign` | `assignComputedCluster` |
| List persisted routes | `GET /api/admin/routes` | `listRoutes` |
| Manually assign persisted route | `POST /api/admin/routes/:routeId/assign` | `assignRoute` |
| Recent assignments | `GET /api/admin/routes/recent?limit=50` | `listRecentAssignedRoutes` |
| Route detail and map seed | `GET /api/admin/routes/:routeId/detail` | route detail controller |
| Route status | `GET /api/admin/routes/:routeId/status` | `getRouteStatus` |
| Approve/suspend rider | `PUT /api/admin/delivery-boys/:id/{approve,suspend}` | approval/suspension controllers |
| Review KYC | `POST /api/admin/delivery-boys/:deliveryBoyId/kyc/review` | `reviewKyc` |

## Findings and verification needs

- Preview computation and persistence are intentionally separate. A preview cluster object is not itself a persisted route.
- Rider list filtering is duplicated across preview/manual route screens and backend assignment paths. UI lists are stale-able; atomic server claims and conflict responses must be treated as canonical.
- Preview assignment accepts `orderIds` and `routePath` from the client; server must validate membership, current order state, coordinates, capacity, driver eligibility, route ID uniqueness and concurrent assignment.
- Preview/manual routes and route detail screens use several distinct assignment APIs; audit which route generation mode is active in deployment.
- Web route management screen assumptions differ from backend error/transition state values; route enums and status polling should be checked for CREATED/ASSIGNED/IN_PROGRESS/COMPLETED consistency.
- Route map joins a broad `admin_room`, then filters client-side. Validate server-side authorization and avoid broadcasting customer/rider precise location to unauthorized room members.
- Browser localStorage token use in socket hook can diverge from auth Redux state and has no explicit token refresh handler in the reviewed hook.
- Admin user/profile approval saves are not atomic; partial failure can leave mismatched account/profile status.
- UI requires rejection reason, but review route and service must enforce allowed decisions and reason policy.
- No runtime proof of live socket event delivery, route assignment races, KYC document access control, or polling behavior was collected.

## Sources inspected

- `frontend/src/pages/AdminRoutesPreviewPage.tsx`
- `frontend/src/pages/AdminRoutesPage.tsx`
- `frontend/src/pages/AdminRecentRoutesPage.tsx`
- `frontend/src/pages/AdminRouteDetailPage.tsx`
- `frontend/src/pages/AdminRouteMapPage.tsx`
- `frontend/src/pages/AdminDeliveryBoysPage.tsx`
- `frontend/src/hooks/useAdminLiveTracking.ts`
- `backend/src/routes/admin.ts`
- `backend/src/controllers/adminController.ts`
- `backend/src/createApp.ts`
