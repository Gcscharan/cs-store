# Mobile delivery application audit

Scope: source inspection of the rider experience inside `apps/customer-app` and its mapped Express routes/controllers. Static only; no device, API runtime, GPS, or test execution.

## App boundary and screens

There is no separate `apps/delivery-app`; rider features live in the customer Expo app. `RootNavigator` selects the delivery role navigator; `DeliveryNavigator` registers dashboard, profile, emergency, selfie, settings, help, KYC, and route screens. `DeliveryDashboardScreen` contains Home/Earnings/More tabs. `DeliveryHomeTab` is the operational hub, using `useDashboardData`, connectivity/socket hooks, route arrangement, action queue, and attempt tracking.

## Rider lifecycle and API map

| Rider action | Mobile API | Mounted backend handler | Main state/data |
|---|---|---|---|
| Signup/login | `POST /delivery/auth/signup`, `/delivery/auth/login` | `deliverySignup`, `deliveryLogin` in `deliveryAuthController.ts` | User role/status, delivery profile, JWT |
| Profile/selfie | `GET/PUT /delivery/profile`, `GET /delivery/selfie-url`, `PUT /delivery/update-selfie` | delivery auth controller | User + DeliveryBoy profile; media storage |
| KYC | `GET /delivery/kyc/status`, multipart `POST /delivery/kyc/upload`, `POST /delivery/kyc/submit` | `deliveryKycController.ts` | KYC docs/status in DeliveryBoy; authenticated Cloudinary images |
| Orders | `GET /delivery/orders` | `getDeliveryOrders` | Assigned offers/active Order list |
| Accept/reject | `POST /delivery/orders/:id/accept|reject` | accept/reject handlers | assignment and order status |
| Pickup/start/arrive | `POST /delivery/orders/:id/pickup`, `/start-delivery`, `/arrived` | state transition handlers | Order status/history |
| Deliver/OTP/fail | `/deliver`, `/resend-otp`, `/verify-otp`, `/complete`, `/fail`, `/attempt` | `deliveryOrderController.ts` functions | Attempt records, OTP, Order terminal state, delivery proof |
| COD | `GET/POST /delivery/orders/:id/cod-collection` | COD collection handlers | CodCollection and payment/order records |
| Location/on duty | `PUT /delivery/location`, `/delivery/status` | `updateLocation`, `toggleStatus` | Live location store, availability; current route ownership required |
| Earnings/current route | `GET /delivery/earnings`, `/delivery/routes/current` | getEarnings/getCurrentRoute | DeliveryEarning, DeliveryBoy, Route |

Every route under the router except signup/login uses `authenticateToken` and `requireDeliveryRole`. Detailed role is delivery, while approval/active account checks are implemented in operational handlers for sensitive operations.

## Order action execution and retries

`DeliveryHomeTab` has per-order in-flight locks that prevent simultaneous conflicting taps. It also blocks an action when another action for that order is queued. Mutations carry idempotency keys for accept/reject/pickup/start/arrive/OTP and COD. `useActionQueue` persists queued actions in AsyncStorage, deduplicates by action ID, has a 50 action cap, 2-hour TTL, max 5 retries and exponential backoff beginning at 30 seconds. Queue data omits functions and restores behavior via an action registry. Invalid/expired/exhausted queue items are dropped; missing registry handlers restore as placeholder functions, so replayability depends on handlers being registered.

The visible local transition map is `pending→assigned→picked_up→in_transit→arrived→delivered|failed|escalated`. Backend Order enum uses uppercase `CREATED`, `CONFIRMED`, `PACKED`, `ASSIGNED`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `ARRIVED`, `DELIVERED`, `FAILED`, `RETURNED`, `CANCELLED`; the app normalizes lower case in places. This duplicated map is not a complete authoritative transition graph. Backend `orderStateService` and individual delivery controllers must be treated as authoritative.

Delivery failure tracking persists attempt count/retry timestamps. App config defaults to 3 attempts and 600 second cooldown; backend owns server-side attempt/cooldown checks, so the duplicate values need parity tests. After delivery fails, the UI selects failure reason/notes and posts attempt/fail path; max attempts can lead to escalation/reassignment behavior. Do not assume local count is authoritative.

Offline action reset explicitly warns unsynced operations will be lost. Network restoration and force-sync replay queued actions after checking server order status. Notifications and socket refresh provide state convergence; server response remains canonical.

## Route arrangement and ETA

`useRouteArrangement` persists ordered IDs/current order/arranged flag in AsyncStorage; requires all three values to restore. It uses a synchronous ref lock against rapid duplicate arrange calls, ghost-order detection against active orders, and reset when no sorted active order remains. Stop ordering uses a nearest/2-opt style local optimization in the inspected helper; optional Google Distance Matrix returns road distances, with Haversine fallback when key/response is unavailable. This is client-side rider arrangement for active orders; it is distinct from admin backend CVRP computation.

`useDistanceEta` uses Haversine with Earth radius 6371 km. ETA formula is `(distanceKm / 25) * 60` minutes at assumed 25 km/h. It formats below 1km in rounded meters, otherwise one decimal km; ETA below 1 minute displays `< 1 min`. It rejects absent/non-finite/out-of-range coords and the exact (0,0) pair. A jitter rule smooths small distance increases and ETA jumps. It is an estimate and does not incorporate road matrices or actual traffic.

## Location tracking

`DeliveryNavigator` starts `useDeliveryLocation` while online/on-duty; tracking additionally requires an active route. Foreground permission is mandatory; background permission denial falls back to foreground. The hook checks GPS enabled, app foreground state before native service start, waits 300ms after permission acquisition, avoids duplicate same-route tasks, stores activeRouteId and uses Expo background updates at Balanced accuracy, 20m distance interval, 3s time interval.

`backgroundLocationTask.ts` rejects mocked positions and accuracy worse than 50m, rate limits locally to one send per 2 seconds, requires access token and active route, and PUTs location directly. On failure it queues a location update, except HTTP 422 clears route context and stops tracking. Backend `updateLocation` accepts coordinates within geographic bounds excluding (0,0), requires finite accuracy <=500m and a timestamp no older than 60s, an approved active rider, non-offline availability, active route and matching route ID. It silently drops server ingestion above its live-location rate limit (204), checks impossible jumps above 120 km/h, then updates Redis/live location projection and associated sockets. Mobile 50m filtering is stricter than backend 500m. A client queued location can later be stale and be rejected.

## KYC and media

KYC requires Aadhaar front/back, PAN and selfie. App image picker selects/crops images; backend limits upload to 10MB, validates document type, lazily creates DeliveryBoy if absent, uploads to Cloudinary with authenticated/private asset type, and records document metadata. Submit handler validates all required doc types and transitions KYC to pending. Admin review routes update status/rejection. KYC images contain sensitive identity data; ensure Cloudinary private delivery access and retention policy are configured. Runtime privacy behavior was not tested.

## COD and earnings

Driver can record cash or UPI COD collection with idempotency key and optional UPI reference; backend models collection state and applies transition guards. Delivery earnings service computes **amount = deliveryFee + tip**, skips amount <=0, writes one DeliveryEarning per `(orderId, deliveryBoyId)` (unique index), then increments DeliveryBoy.earnings. Duplicate insert returns prior earning. There is no distance/per-route earnings formula evidenced here. Since the create and aggregate increment are not visibly enclosed in one transaction in this service, a failure after record creation and before increment can leave the aggregate counter low while retry sees duplicate and returns without increment; reconciliation requirement.

## Other rider features and status

- Earnings screen fetches backend earnings and supports refresh/loading/error UI.
- Profile edits go to authenticated delivery profile route; selfie uses separate URL/update route.
- Settings page contains app preferences/navigation; persistence is page-specific and not all controls imply backend behavior.
- Help center has support request paths and a hardcoded support telephone number; this should be confirmed as an approved current support contact.
- Emergency screen launches phone calls for configured contacts; no backend emergency dispatch workflow was confirmed.
- Route screen opens navigation providers and presents customer stop/action details; actual route navigation is external to app.
- Mobile tests exist for HomeTab preservation/failure flows, action queue, attempt tracker, route arrangement and ETA formatting. No tests were run for this audit.

## Main gaps and verification questions

1. The delivery role screen is in a shared app; no independent delivery app/package exists.
2. Route assignment APIs and client route arrangement are separate concepts and need clear naming/ownership in the system diagram.
3. Reconcile local action-queue lowercase transitions with backend uppercase OrderStatus and controller guard behavior.
4. Validate idempotency behavior for every endpoint; client sends optional keys in several actions while server may require them.
5. Confirm queued location replay timestamp policy and cleanup when route changes.
6. Verify assignment acceptance/rejection concurrency and that offline/terminated clients recover without duplicate transition side effects.
7. Confirm COD collection completion is atomic with Order delivery/payment state and accounting ledger.
8. Add or document reconciliation for DeliveryBoy.earnings against immutable DeliveryEarning rows.
9. Confirm KYC image privacy/retention and the hardcoded support number.
10. Device-level tests still required for Android foreground service lifecycle, iOS background permissions, GPS loss, offline replay, and app termination.

## Reviewed files

See `mobile-delivery-coverage.json`. The reviewed source set is focused on rider feature entry points and direct backend contracts; it is not a complete transitive inventory of every imported helper/test/native config.
