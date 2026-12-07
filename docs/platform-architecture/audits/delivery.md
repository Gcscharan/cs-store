# Delivery, tracking, routing and distance audit

Static source inspection only; no API/server execution. These findings are mapped for blueprint construction, not runtime verified. Exact line references below use current working tree.

## Apps and role entry

- There is no separate `apps/delivery-app` source tree in the discovered repository. Delivery partner application is implemented inside `apps/customer-app`.
- `apps/customer-app/src/navigation/RootNavigator.tsx` selects DeliveryNavigator when persisted active user has `role === 'delivery'`; otherwise customer/admin navigators. Login/signup stack includes delivery-specific auth screens.
- `apps/customer-app/src/navigation/DeliveryNavigator.tsx:14-53` exposes dashboard, profile, emergency, selfie, settings, help, KYC, route; invokes `useDashboardData()` and `useDeliveryLocation(isOnline,true)`.
- `apps/customer-app/src/api/deliveryApi.ts` maps rider APIs: `/delivery/orders`; accept/reject/pickup/start-delivery/arrived/deliver/verify-otp/attempt/escalate; COD collection; `/delivery/location`, `/delivery/status`, `/delivery/earnings`, profile/selfie, `/delivery/routes/current`, KYC endpoints. Mutations selectively send `Idempotency-Key`; pickup/start/arrived/verify OTP omit cache invalidation expecting optimistic cache handling by callers.
- `backend/src/routes/deliveryAuth.ts:31-89` mounts those endpoints under `/api/delivery`; public signup/login; protected routes use `authenticateToken, requireDeliveryRole`; KYC upload uses in-memory Multer with 10MB cap.

## Rider status and lifecycle

- `toggleStatus` in `backend/src/domains/operations/controllers/deliveryOrderController.ts:859-904` checks authenticated user and `getApprovedDeliveryBoy`; maps truthy `isOnline` to `availability='available'`, false to `offline`, persists DeliveryBoy and emits `driver:status:update` to `admin_room`. No shift/schedule concept found in inspected route/model flow. Existing busy state may be set elsewhere.
- `acceptOrder` is explicitly frozen and throws `Order status mutation is frozen. Use orderStateService.transition()` (`deliveryOrderController.ts:625-632`). That throws from controller rather than invoking transition, so rider acceptance endpoint is likely broken unless upstream catches it; `deliveryApi` still calls it. Route file mounts this handler. This is a concrete code contradiction.
- `rejectOrder` validates user and approved rider, loads order, appends assignmentHistory status rejected and saves; emits `order:rejected` to admin room (`638-699`). It does not visibly check that this rider owns/currently holds the assignment before adding rejection in shown implementation.
- `pickupOrder` transitions via `orderStateService` to PICKED_UP, updates route lifecycle best-effort, emits order_picked_up to admin and rider rooms (`1000+`). `startDelivery` transitions IN_TRANSIT and updates route lifecycle best-effort (`1062+`). `markArrived` manually validates assignment IDs, is idempotent if arrivedAt already set, then validates status and updates arrival (`1111+`).
- Route lifecycle errors after pickup/start are logged and swallowed, leaving order transition successful while route projection may lag.
- `recordDeliveryAttempt` is mounted and handles SUCCESS/FAILED attempt concepts; `deliveryApi` also exposes `deliverAttempt` POST `/deliver`, while backend route has `/deliver` and `/attempt`, plus `/complete` and `/fail`. These similar actions need state/consumer reconciliation. Failure reason enum is `backend/src/domains/delivery/enums/FailureReason.ts`; allowed action logic in `domains/delivery/utils/allowedActions.ts`.

## Rider location, online tracking, privacy

- Mobile `apps/customer-app/src/hooks/useDeliveryLocation.ts:14-191` only queries current route while online/enabled. Tracking start requires foreground app, enabled device services, foreground permission; background permission is optional. It waits 300ms, verifies foreground again, checks stored route ID/task, stops stale task, and starts Expo Location Balanced accuracy, distanceInterval 20m, timeInterval 3000ms, background foreground-service notification. AppState returning active schedules a 500ms recovery restart. No active route means stop/no tracking.
- `apps/customer-app/src/tasks/backgroundLocationTask.ts` drops mocked locations, accuracy >50m, throttles locally to max once/2sec, requires access token + activeRouteId from storage, posts location and uses offline queue on network failure. Background payload source should be traced through remaining task implementation before final integration claim; this ledger flags it partial.
- Backend `updateLocation` (`deliveryOrderController.ts:701-853`) validates numeric lat/lng and geographic ranges; routeId required; accuracy required and <=500m; rejects (0,0), stale client timestamp (>60sec old), unapproved/offline riders. `liveLocationStore.allowIngest` max one/sec, burst five; over-limit yields 204 silently. Requires active ASSIGNED/IN_PROGRESS route owned by rider and exact routeId match. Anti-spoof compares server receive time and prior point; rejects calculated speed >120 km/h. Writes location to hot store, returns 204. No persistent DB write shown in handler.
- Client stricter accuracy <=50m vs server <=500m; client 2sec vs server max 1/sec. Harmless discrepancies but worth documenting.
- `backend/src/domains/tracking/services/trackingKillSwitch.ts`: modes OFF, INGEST_ONLY, CUSTOMER_READ_ENABLED; Redis key `tracking:killswitch:mode`, 1sec in-memory cache outside tests, env fallback default OFF. Redis read failure falls back env; setter validates mode, writes Redis if client exists, logs actor/old/new. Admin and customer endpoints gate different paths. Customer tracking `/api/orders/:id/tracking` returns HIDDEN unless CUSTOMER_READ_ENABLED (`routes/orders.ts`).
- Tracking pipeline has projection worker/hot store/event stream and customer fanout; exact complete socket event map remains unverified. `backend/src/domains/tracking/phase2/{fsm,smoothing,privacy}.ts`, `phase3/{eta,slaRisk}.ts`, phase5 incidents, phase6 escalation/on-call, phase7 insights, `workers/trackingProjectionWorker.ts`, `stream/trackingEventStream.ts` are relevant source families.

## Delivery distance and customer price

### Coordinates and distance source

- `backend/src/utils/deliveryFeeCalculator.ts:9-23` hardcodes admin warehouse at Boya Bazar/Tiruvuru pincode 521235, lat 17.0956 lng 80.6089. This differs from route assignment defaults (17.094,80.598), creating two origins.
- `validateAddressCoordinates` (`:42-68`) requires actual number types, finite, India bounds inclusive lat 6..37 and lng 68..98. Zero is permitted by this validator.
- `calculateDeliveryFee` (`:110-~198`) validates saved coordinates and explicitly does not re-geocode; calls `getRouteDistance(warehouse,user)`; rejects NaN/negative distance. It checks free delivery after computing distance, so eligible cart still depends on a route-distance request succeeding/falling back.
- `distanceCalculator.getRouteDistance` (`backend/src/utils/distanceCalculator.ts:276-334`) rounds coordinate cache key to 3 decimal places (~111m coordinate resolution), checks Redis cache, chooses GOOGLE_ROUTES_API_KEY then GOOGLE_MAPS_API_KEY, requests Google Routes computeRoutes with DRIVE, TRAFFIC_UNAWARE, METRIC, 10sec timeout; valid route returns road meters, km=meters/1000, duration minutes ceil(seconds/60), source google. API absence/failure/unusable response falls back Haversine*1.3. Fallback meters floor(road meters), km=floored meters/1000; duration floor(roadMeters / 25km/h), minutes ceil; caches fallback 15 minutes. Google cache TTL constants must be verified at file top.
- Haversine uses R=6,371,000m in distanceCalculator; deliveryFeeCalculator also has Haversine R=6371km and rounds result to 2 decimals. Duplicated formulas can diverge.
- `isDeliveryAvailable(pincode)` (`deliveryFeeCalculator.ts` bottom) currently returns true for all pincodes; actual serviceability may instead be enforced by `orderBuilder` and pincode utilities. Do not treat this helper as serviceability policy.

### Exact delivery fee rule

`DELIVERY_CONFIG` in `deliveryFeeCalculator.ts:25-35`: FREE_DELIVERY_THRESHOLD ₹2000; MAX_DELIVERY_FEE ₹150; up to 2km fee ₹25; 2–6km linear from ₹35 to ₹60; >6km ₹60 + ₹8/km; cap ₹150.

Let road distance d km and orderAmount A:
- If A >= 2000, finalFee=0, irrespective of d, but only after valid coordinate and distance calculation.
- Else d <= 2: fee=25 (includes d=0, exact 2).
- Else d <=6: `round(35 + ((d-2)/4)*(60-35))` to nearest whole rupee (exact 6 gives 60).
- Else: `round(60 + (d-6)*8)` to nearest whole rupee.
- final fee = min(computed fee,150). There is no lower distance threshold or max-distance rejection in fee function. Therefore serviceability must be elsewhere; do not infer it from price.
- Pricing uses supplied orderAmount; `orderBuilder` must be inspected to determine whether discounted/tax-inclusive subtotal is used. `createOrderFromCart` calculates delivery fee and GST; mobile estimate has duplicated constants (`BusinessRules`), but server is authoritative at order creation.

Potential divergence: customer mobile `utils/priceCalculator.ts` adds GST 18% of subtotal, fee, minus coupon discount and rounds final amount to paise. Backend order builder computes per-item GST (rate per item or default 18), seller/buyer state CGST+SGST vs IGST; delivery quote takes `orderAmount` parameter. Mobile shared utility fallback checks `!address.lat || !address.lng`, treating coordinate zero as missing although backend accepts valid 0. Mobile quote uses addressId and subtotal. Quote endpoint and order builder calculation must be treated canonical; client totals are display estimates.

## Route planning algorithms

There are at least two active algorithm paths, not one canonical CVRP:

1. `cvrpRouteAssignmentService.computeCustomerClusters` (`backend/src/services/cvrpRouteAssignmentService.ts:884-1007`) is Google road-distance preview clustering. Vehicle must be AUTO; coordinates finite. Defaults max cluster orders = env `ROUTE_CAPACITY_MAX` or 30 (admin preview overrides to 5), max road route distance `ROUTE_MAX_DISTANCE_KM` default 35 (preview 35), anchor-customer driving radius `ROUTE_CLUSTER_DRIVING_DISTANCE_KM`/legacy radius default 3. Gets Google matrix depot→all, marks matrix null entries unroutable; sorts routable by depot distance then orderId. Greedy loop selects nearest-depot seed, obtains Google optimized route, gets distance matrix seed→remaining, sorts candidates by road distance <= radius, tries each candidate by re-optimizing whole proposed route; accepts if total road distance <= max route distance and capacity not exceeded. Route IDs AUTO-R-01 etc; estimated mins ceil(Google duration seconds/60)+count*5; output route records are preview objects with no rider assignment/persistence. Important: `computeCustomerClusters` code says Google-only; no Haversine fallback for its matrix/optimization path; unroutables surfaced separately.
2. `computeRoutes` (`:1014+`) is legacy automatic one-route pipeline: validates AUTO and finite coords; no hard cap/min capacity/distance constraints; computes Haversine from depot, nearest-neighbor starts depot, then 2-opt with max 80 iterations and timeout default 8s; total distance includes depot outbound + between stops + return depot; estimated time `round((distance/30kmh)*60 + orders*5min)` (speed env default 30). Soft logs if distance >60km or order count >40; does not split. Outlier extraction (z>2.5 AND centroid >30km, small-route far-depot avg >100km) may create mini-routes. Locality helpers use 0.5km radius, max ten loops; final route cleanup removes >10km from centroid for routes with >=3 points. More exact function flow in service source. `ROUTE_TWO_OPT_ITERATIONS` default 80; config lines ~34-55.
- Admin preview endpoint `computeRoutes` in `adminController.ts:1511+` rejects mode other than preview (HTTP400). Forces PREVIEW_CAPACITY=5, PREVIEW_MAX_DISTANCE=35 and cluster customer driving threshold. Excludes orders in active routes ASSIGNED/IN_PROGRESS. If specific ids, only PACKED and without deliveryBoyId; if all, fetches PACKED then excludes active route IDs, but comment explicitly allows orders already in CREATED routes. Coordinates must be inside India bounds and not 0,0; invalid entries unclustered. Preview never persists.
- Persist/assign API is separate: `/api/admin/routes/assign`→`assignComputedCluster`; specific routes persisted/assigned separately. Manual route assignment `/routes/:routeId/assign` exists. Avoid saying preview directly commits.
- `RouteAssignmentService.assignPendingOrders()` (`backend/src/services/routeAssignmentService.ts:40+`) uses Mongo transaction when available, otherwise continues without transaction; fetches PACKED orders with no deliveryBoyId; skips missing coordinates; invokes legacy `computeRoutes` (which yields one route); then chooses rider/assigns. No transaction fallback weakens atomicity. The service has pincode/availability/load heuristics and variants; inspect before detailed diagram if included.
- Other `routeOptimizer.ts` uses async nearest-neighbor with road distance API for each candidate, returns to warehouse, duration = ceil(totalDistanceKm/25*60), builds ETA per stop; in-memory distance cache keyed rounded 3 decimals has no expiry/size bound. This utility is a separate optimizer; active callers should be traced before counting as active workflow.
- `routeAutoScheduler.ts`, `autoAssignmentService.ts`, `autoAssignmentRunner.ts`, admin `computeRoutes/assignComputedCluster`, `RouteAssignmentService`, and order assignment controller are multiple assignment mechanisms; caller/feature activation needs detailed reconciliation.

## Assignment concurrency and partner load

- `orderAssignmentController.assignPackedOrderToDeliveryBoy` is the transactional atomic path (`backend/src/controllers/orderAssignmentController.ts:14+`). Uses/creates Mongo session; checks order still eligible and deliveryBoy state/load; claims order with conditional update then updates rider assignedOrders/currentLoad and route/status metadata; own session uses withTransaction. Duplicate race tests exist under `backend/src/domains/operations/services/__tests__/adminAssignmentRace.test.ts` and controller coverage.
- Delivery partner load helper `domains/operations/services/deliveryPartnerLoadService.ts` applies load/capacity availability; precise thresholds should be extracted before claiming a specific effective max.
- Route model capacity and UI preview capacity are not the same: preview hardcoded 5; legacy automatic default minimum 20, max 30; candidate route service default max30. Vehicle capacity appears modeled as order count, not package weight; no weight packing constraint verified.
- Admin assignment and route assignment services use different ownership claims. Concurrency safety differs by path; direct single-order path is stronger than legacy batch fallback without Mongo transactions.

## Delivery completion, COD and earnings

- OTP verification in `deliveryOrderController.ts:1710+`: requires approved rider, order exists, status IN_TRANSIT or OUT_FOR_DELIVERY, not cancelled; OTP exactly 4 chars; must have been issued to current rider. Lockout threshold 5 failed attempts, lock 300sec; checks `deliveryOtpFailedAttempts`/`deliveryOtpLockedUntil`. Calls state service transition DELIVERED with OTP/photo/signature/geo/device metadata, then unsets OTP fields best-effort; cleans assignedOrders/currentLoad, increments completedOrdersCount, clamps negative load to zero, may restore availability. Full failed-attempt increment logic earlier in function still needs targeted review; mark incomplete in coverage.
- COD collection (`deliveryOrderController.ts:1287+`): approved assigned rider only; rejects delivered/cancelled/non-COD, requires arrivedAt and status IN_TRANSIT/OUT_FOR_DELIVERY, mode CASH or UPI, nonempty idempotency key, amount from order.totalAmount nonnegative. CodCollection create with unique order key; duplicate same idempotency key returns prior result (200); conflicting key returns 409. Collection does not itself equal online payment settlement; inspect subsequent payment status update/write path before asserting ledger integration.
- `getEarnings` (`:908+`) sums `order.earnings.deliveryFee` and tips over completed orders; `total` field comes from DeliveryBoy.earnings. Filtering optional from/to by deliveredAt, with createdAt fallback when deliveredAt missing. Data comes from Order records.
- `deliveryEarningService.createDeliveryEarning` (`backend/src/services/deliveryEarningService.ts:29-108`) computes amount = deliveryFee + tip; skips <=0; inserts DeliveryEarning with DELIVERY_COMMISSION/credited and increments DeliveryBoy.earnings. Unique `(orderId,deliveryBoyId)` duplicate handling returns existing earning, but increment is a separate write from insert and not shown transactional: crash between insert and increment can create ledger/counter drift; duplicate retry sees existing and does not repair counter. DeliveryEarning creation call site after completion must be traced; likely orderState service or controller.
- No distance-based rider earning, per-route incentive, deductions or settlement calculation confirmed in inspected service. `DeliveryEarning`, `SettlementHistory`, `RiderWallet`, `WalletTransaction`, COD/settlement models exist, but must classify settlement workflow unresolved until caller/controller inspection.

## Security and gaps to surface

- Main routes protect rider routes with requireDeliveryRole. Separate `backend/src/routes/deliveryPersonnel.ts` uses authenticateToken only on list/create/update/location/route/delete endpoints, no visible admin/delivery role middleware; handlers may check role, but verify. This is a potential authorization gap.
- `acceptOrder` route is visibly unusable throw. Mobile API still calls it.
- Reject does not visibly verify assignment ownership; arrival/COD/OTP do explicit assigned rider check.
- Customer tracking defaults OFF unless kill switch CUSTOMER_READ_ENABLED. Delivery location feed uses Redis/hot store and projections; database persistence limited/unclear.
- Warehouse origin differs between delivery-fee calculation (17.0956,80.6089) and route planner (17.094,80.598), and distance route optimizer uses same route planner depot. Affects fee/route measurements.
- Fallback estimate, Google path, route preview and legacy route planner use different distances/algorithms (Google road vs Haversine approximations). Their route distance/ETA must not be silently compared.
- Admin settings UI boolean kill-switch payload mismatch previously observed in `frontend/src/pages/AdminSettingsPage.tsx` vs adminOps expects `mode`.
- No verified shift management, vehicle weight/capacity validation, route acceptance workflow integration, customer message channel tied to rider, route deviation enforcement, rescheduling, driver settlement UI, incentive calculation, or durable GPS history in the reviewed sources. Some may exist in unreviewed paths; mark unresolved rather than missing globally.

## Reviewed-file ledger

Reviewed directly in this pass:
- `apps/customer-app/src/navigation/RootNavigator.tsx`
- `apps/customer-app/src/navigation/DeliveryNavigator.tsx`
- `apps/customer-app/src/api/deliveryApi.ts`
- `apps/customer-app/src/hooks/useDeliveryLocation.ts`
- `apps/customer-app/src/tasks/backgroundLocationTask.ts` (partial body review)
- `apps/customer-app/src/screens/delivery/DeliveryHomeTab.tsx` (location references only)
- `backend/src/routes/deliveryAuth.ts`
- `backend/src/routes/deliveryPersonnel.ts`
- `backend/src/controllers/adminController.ts` (route preview slice)
- `backend/src/controllers/orderAssignmentController.ts` (assignment references and API shape)
- `backend/src/domains/operations/controllers/deliveryOrderController.ts` (accept/reject/location/status/earnings/pickup/start/arrive/COD/OTP slices)
- `backend/src/domains/operations/services/deliveryPartnerLoadService.ts` (existence only; formulas not reviewed)
- `backend/src/services/cvrpRouteAssignmentService.ts` (major preview and legacy algorithm slices)
- `backend/src/services/routeAssignmentService.ts` (assignment flow slices)
- `backend/src/services/routeOptimizer.ts` (main optimizer)
- `backend/src/utils/deliveryFeeCalculator.ts`
- `backend/src/utils/distanceCalculator.ts` (road distance/fallback functions; cache constants not fully inspected)
- `backend/src/services/deliveryEarningService.ts`
- `backend/src/domains/tracking/services/etaCalculator.ts` (Google + fallback formulas)
- `backend/src/domains/tracking/services/trackingKillSwitch.ts`
- `backend/src/domains/tracking/services/trackingHotStore.ts` and `trackingProjectionStore.ts` not inspected yet

Next inspection needed: controllers for KYC/assignment failures, route persistence/commit path, auto assignment caller wiring, route lifecycle/event producer consumers, background task complete request body/offline replay, location fanout and socket event contracts, ETA confidence thresholds and Redis cache TTL, load service thresholds, failed delivery retry/escalation rules, notification send/catch behavior, earnings call-site and settlement model/controllers, precise pincode/geocoder/serviceability workflow, and the remaining delivery UI screens.
