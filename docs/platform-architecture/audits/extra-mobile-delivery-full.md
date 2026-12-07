# Mobile delivery partner workflow audit (additional deep pass)

Static source inspection only. No app/server/API execution was performed. This report complements `mobile-delivery.md` and `delivery-deep.md`; it focuses on mounted mobile screens, local persistence, endpoint contracts and route execution. Paths and line references are relative to repository root.

## Role entry and data flow

`apps/customer-app/src/navigation/RootNavigator.tsx` routes role `delivery` into `DeliveryNavigator.tsx`. The navigator mounts `DeliveryDashboardScreen` plus profile, emergency, selfie, settings, help, KYC and route screens. It calls `useDeliveryLocation(isOnline,true)` for the lifetime of the delivery navigator. `useDashboardData` is only a derived wrapper around `useDeliveryState` / `useOrders`; `isOnline` means the DeliveryBoy `availability` string equals `available`. The app bundles the rider role inside the customer app; there is no separate delivery application package in this tree.

The dashboard tab host (`DeliveryDashboardScreen.tsx`) renders Home, Route, Earnings and Alerts tabs (Alerts reuses help/alerts surface). Home combines `useOrders`, RTK Query delivery mutations, delivery socket cache updates, connectivity detection, an offline action queue, local route arrangement and persisted attempt counters. This is more than presentation: its cache, local guard and status enum each affect which actions are visible or replayable.

## Home tab order operations

`deliveryApi.ts` defines the client contract. It queries `GET /delivery/orders`; writes accept, reject, pickup, start-delivery, arrived, deliver, verify-otp, attempt, escalate, COD collection, location and online status; and reads earnings, profile, selfie and current route. These map to `/api/delivery/...` router paths when mounted. Several mutation endpoints intentionally omit RTK invalidation and rely on local optimistic cache patching; reject/accept, delivery attempt, COD and failure attempt do invalidate.

`DeliveryHomeTab.tsx` registers callbacks for action queue replay. It uses per-order action guards / in-flight refs to prevent double taps and incompatible concurrent actions. It handles network failure differently by action: selected state changes are queued in AsyncStorage; HTTP `409` is treated as a stale/conflict response and can remove the order from cache; server errors may be terminal to the current action. The queue serializes only metadata, then reconstructs functions using an in-memory handler registry.

The persistent queue key is `@delivery_action_queue`; each item includes action, target status, args, idempotency key, enqueue time, retries and retry deadline. TTL is 2 hours, max 50 actions (oldest are dropped on overflow), and max retries is 5. Replay orders actions by enqueue time, first fetches current status, and only runs a configured local transition (`pending→assigned`, `assigned→picked_up`, `picked_up→in_transit`, `in_transit→arrived`, `arrived→delivered|failed|escalated`). Unknown state/network errors get exponential backoff from 30s; 409 and other HTTP errors are removed after an alert. It flushes debounced persistence when app backgrounds/unmounts. Queue-level `idempotencyKey` is passed for normal registered mutations, but the `recordDeliveryAttempt` callback registered under `escalate` does not accept/send it; replay conflict is the remaining protection. Lost/corrupt queue data is logged/reset rather than recovered from server.

A separate `@delivery_attempt_tracker` AsyncStorage record keeps per-order failed attempt count and `retryAvailableAt`. Local backoff is 600s and MAX_DELIVERY_ATTEMPTS is 3. It reads the store again before increment to avoid stale local closure, merges only a higher server count and cleans entries for inactive orders. However the attempt count and cooldown are local client state; backend `deliveryFailureService` separately stores attempt/cooldown state. The source does not establish that the two stores stay synchronized after reinstall, storage loss, multi-device use, or concurrent attempts.

The Home tab performs order-arrival, COD and final delivery as separate steps. `deliveryOrderFlow.ts` gates final COD delivery on `arrivedAt` plus an existing COD collection. It queries COD collection after a COD order is marked arrived. The backend `/cod-collection` mutation requires assigned rider, order `IN_TRANSIT`/`OUT_FOR_DELIVERY`, persisted `arrivedAt`, COD method, valid CASH/UPI mode and idempotency key; duplicate order collection returns success only when the idempotency key matches, otherwise 409. COD amount is the order `totalAmount`. `/verify-otp` server limits failed OTP checks to 5 then locks for 300s, checks issued rider, delegates to `orderStateService.transition(DELIVERED)`, clears OTP fields and updates rider load/route. `/resend-otp` permits at most 3 resends at 30s intervals and expires OTP in 5 minutes. SMS/email delivery errors are logged while API still returns, with booleans indicating which channel was sent.

## Confirmed endpoint contradiction: Accept

The mobile RTK mutation and Home card call `POST /api/delivery/orders/:id/accept`; the mounted route points to `acceptOrder`, whose controller body immediately throws `Order status mutation is frozen. Use orderStateService.transition()`. The client still treats the request as an operation and queues it when offline. Therefore online accept is broken at the current source head; offline queueing cannot repair the endpoint mismatch. This agrees with existing delivery audit findings.

## Separate `DeliveryRouteScreen` is not equivalent to Home flow

This screen has its own current-stop persistence, GPS polling, arrival distance threshold, navigation links, and its own second offline queue (`@delivery_route_offline_queue`). It filters backend orders by active statuses and sorts by `routeSequence`, restores a current order ID only if it remains active, and chooses the first active order as a fallback. GPS readings are foreground permission based, accuracy-filtered and throttled; map directions open through external URL schemes with fallback links and timeouts.

The route screen’s online “Deliver” handler invokes `useDeliverAttemptMutation` (`POST /delivery/orders/:id/deliver`). In the backend, `deliverAttempt` is an OTP-start operation: it requires persisted `arrivedAt`, checks rider/order ownership and status, creates a 4-digit OTP that expires in 5 minutes, sends it to customer channels, and creates an in-app notification. It does **not** mark the order delivered. The route screen instead handles the mutation success as delivery success, removes/pivots the persisted current stop, toasts “Delivery synced” and navigates to dashboard. It does not pass OTP and does not call `verifyDeliveryOtp`/`orderStateService.transition`; thus it can leave a delivered customer order in `IN_TRANSIT` while the rider UI advances. Its local “hasArrived” is computed from two close GPS readings but that calculation does not itself call backend `markArrived`, while the OTP-start endpoint requires persisted `arrivedAt`; unless Home flow previously persisted arrival, `deliverAttempt` rejects with `ARRIVAL_REQUIRED_BEFORE_OTP`.

Worse, `drainOfflineQueue` for this screen checks a ping, logs `QUEUE_DRAIN_SUCCESS`, clears `pendingSyncIds`, displays a success toast and removes an offline queued delivery; the code comment says “actual delivery API call would go here” and no mutation is invoked in the drain success branch. It can falsely claim a delivery was synced and permanently drop that queued entry. It has single-flight/per-item guards and exponential jittered retries (base 1s doubling, capped 30s, plus jitter), but the retry machinery only retries reachability, not delivery.

This route-only flow is distinct from Home’s `/arrived → COD collect → verify OTP` path. It must not be merged into the architecture as a successful alternate delivery implementation without resolving the endpoint contract.

## On-device route arrangement

`useRouteArrangement.ts` is a local routing heuristic rather than backend route optimization. It uses warehouse `(17.0956,80.6089)`, filters picked-up/in-transit/out-for-delivery/arrived orders with valid non-(0,0) coordinates, locks re-arrangement until explicit reset, keeps current in-progress order first, then greedily selects the next stop by Haversine distance. First-stop score combines warehouse and rider distances with weights; subsequent picks are nearest-neighbor, with a warehouse penalty for the last three remaining. A 2-opt pass tries to reduce Haversine path length, and sorted/current/arranged flags are stored in three AsyncStorage keys. It has a synchronous ref mutex. The `getRoadDistances` helper builds a direct Google Distance Matrix API request, but it has no call sites in the hook; `roadMetres` is always set to Infinity. Therefore the actual mobile arrangement path is straight-line Haversine, not road-matrix optimized. The Maps key is a client public environment setting if that helper is used elsewhere.

Persisted route restoration runs asynchronously without an explicit “loading restored arrangement” gate. A user action before the three keys finish loading could arrange a new path and later overwrite local state with the stored route. This is a race possibility inferred from effects; runtime timing was not tested.

## Earnings, profile, KYC and selfie

`DeliveryEarningsTab` queries `/delivery/earnings`, supports pull-to-refresh and an error retry, then displays backend `earnings.total`, summed `deliveryFees`, `tips`, and completed count. Each card displays `deliveryFee + tip`; UI date is `createdAt`, not `deliveredAt`. The backend query filters delivered orders assigned through several rider-ID fields and optionally accepts `from`/`to`; totals come from persisted DeliveryBoy lifetime earnings, while listed fee/tip sums are recomputed from returned delivered orders. No pagination is exposed on the client, and there is no date filter UI; amounts/timestamps are not runtime reconciled.

`DeliveryProfileScreen` gets profile and selfie URL through RTK Query and validates non-empty name/email, a basic email regex, and a 10-digit Indian phone beginning 6–9. It updates trimmed name, lowercases email, trims phone/vehicle, and refetches. The displayed rating falls back to `4.8` when absent, so that is a UI placeholder, not verified server data. API failures show a generic alert. Profile update response/status authorization and field constraints should be reconciled with backend controller/schema; it is not proven here that displayed rating is database-backed.

`DeliveryKYCScreen` directly uses `fetch`, not RTK Query, to status/upload/submit routes. It selects image-library documents (Aadhaar front/back, PAN, selfie), tracks upload state only in component memory, and sends each as `document` multipart with `documentType`. It hardcodes `image/jpeg` and filename `.jpg`, irrespective of selected asset encoding. A 404 status is treated as “backend not ready” and shows `NOT_STARTED`; other fetch exceptions also become `NOT_STARTED`, hiding outage vs genuine absence. UI requires all four uploads before submit; backend independently requires all four, prevents resubmission only when VERIFIED, marks PENDING and stores submit timestamp. After REJECTED, UI re-marks previously uploaded docs from backend; server reupload replaces one document and resets REJECTED to NOT_STARTED. Upload failure is generic and supports retry; submissions report backend message when available.

Backend KYC route has authentication + delivery-role guard, then Multer memory storage with 10MB size cap and no visible route file MIME filter. Controller validates enumerated doc type and file buffer; Cloudinary upload uses image resource type, authenticated visibility and fixed public ID per doc type; it stores URL/public ID/time on DeliveryBoy. This keeps submitted KYC private from normal public image delivery; exact authenticated retrieval/admin review permissions require separate audit. User PII document bytes pass through backend memory and external Cloudinary.

`DeliverySelfieScreen` is separate from KYC selfie: it requests camera/gallery permissions, compresses to width 800 JPEG base64, then sends data URL in `/update-selfie` JSON; on success returns after 2 seconds. The KYC selfie document uses multipart instead. These are two different selfie records/paths; do not conflate them.

## Live socket and cache behavior

`useDeliverySocket` authenticates Socket.IO with Redux access token and user ID, joins `delivery:<userId>`, retries indefinitely (1s to 30s), and falls back to 30-second API invalidation polling while disconnected. It deduplicates event IDs for 60s, persists last event timestamp in AsyncStorage, requests missed event sync after reconnects, fully invalidates cache after >60s outage, and version-guards status events. Unknown order IDs trigger invalidation. It patches assigned/new/status/cancelled/reassigned events into RTK Query cache. Event delivery is at-least-once/reconnect-based; local cache remains a projection, not authority.

## Reviewed source ledger

Core inspected paths:

- `apps/customer-app/src/navigation/DeliveryNavigator.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryDashboardScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryHomeTab.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryRouteScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryEarningsTab.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryKYCScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliveryProfileScreen.tsx`
- `apps/customer-app/src/screens/delivery/DeliverySelfieScreen.tsx`
- `apps/customer-app/src/api/deliveryApi.ts`
- `apps/customer-app/src/hooks/delivery/useDeliveryState.ts`
- `apps/customer-app/src/hooks/delivery/useDashboardData.ts`
- `apps/customer-app/src/hooks/delivery/useActionQueue.ts`
- `apps/customer-app/src/hooks/delivery/useAttemptTracker.ts`
- `apps/customer-app/src/hooks/delivery/useRouteArrangement.ts`
- `apps/customer-app/src/hooks/delivery/useDeliverySocket.ts`
- `apps/customer-app/src/utils/deliveryOrderFlow.ts`
- `apps/customer-app/src/constants/deliveryConfig.ts`
- `backend/src/routes/deliveryAuth.ts`
- `backend/src/controllers/deliveryKycController.ts`
- `backend/src/domains/operations/controllers/deliveryOrderController.ts` (selected handlers)

A machine-readable path ledger is in `extra-mobile-delivery-full-coverage.json`. Existing tests describe edge cases for queueing, attempt tracking, route arrangement and offline state; they were not executed in this audit and are not runtime proof.

## Unresolved verification

1. Decide the canonical rider delivery UI and remove/fix the separate route screen's false completion path.
2. Resolve `acceptOrder` frozen backend handler versus still-mounted client action.
3. Establish device-local versus server-authoritative attempt count/backoff and multi-device behavior.
4. Verify KYC authenticated Cloudinary reads, admin reviewer authorization and MIME enforcement; separate candidate PII exposure from confirmed risk.
5. Validate earnings units and whether per-order earnings use delivery time or order creation time; add range/pagination semantics if required.
6. Confirm route arrangement restore is gated before rider actions and whether local Haversine ordering is acceptable operationally.
7. Confirm `/deliver` API use means OTP issue, not delivery completion, and align UI labels, COD gating and server `arrivedAt` transition.
