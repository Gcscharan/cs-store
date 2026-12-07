# Delivery, distance, pricing and route audit

Audit scope: source-level trace of backend delivery-distance/pricing and assignment implementations plus customer-app delivery-partner route arrangement/API surface. This is not runtime verification. Branch/commit at repository audit start: `main` / `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`. Existing working-tree edits were present and were not changed by this audit.

## System map

1. Customer cart/checkout asks authenticated `POST /api/delivery-fee/quote` for an address-owned quote (`backend/src/routes/deliveryFee.ts` → `backend/src/controllers/deliveryQuoteController.ts` → `backend/src/utils/deliveryFeeCalculator.ts`). Order creation independently calls the same calculator in `backend/src/domains/operations/services/orderBuilder.ts` around line 436. Quote is derived from saved address coordinates; no geocoding occurs in quote calculation.
2. Legacy/enhanced pricing remains mounted separately at `/api/delivery-fee-v2` (`backend/src/createApp.ts` lines ~277–278; routes/controller/service/config under `enhancedDeliveryFeeRoutes.ts`, `enhancedDeliveryFeeController.ts`, `deliveryFeeService.ts`, `deliveryFeeConfig.ts`). It describes multi-warehouse, surcharge and zone capabilities but is a different calculator with different constants and behavior.
3. Admin route preview is `computeRoutes?mode=preview` (`backend/src/controllers/adminController.ts:1511+`, admin route mounted in `backend/src/routes/admin.ts`). It fetches `PACKED` orders, excludes active persisted `ASSIGNED`/`IN_PROGRESS` route order IDs, validates coordinates, and calls `computeCustomerClusters`; this path uses Google driving distance and Google stop optimization and does not persist.
4. Existing automated assignment is another pipeline (`backend/src/services/routeAssignmentService.ts:38+`) fetching `PACKED` orders without `deliveryBoyId`, calling synchronous `computeRoutes` from `cvrpRouteAssignmentService`, then selecting a delivery worker and assigning orders. `computeRoutes` currently returns exactly one route for every supplied order; it does not enforce capacity/distance limits (only logs soft warnings).
5. Delivery partner mobile app separately locally arranges already picked-up/active stops (`apps/customer-app/src/hooks/delivery/useRouteArrangement.ts`). This is a UI ordering heuristic persisted in AsyncStorage; it does not call server route optimization or persist assignment.

## Implemented backend quote rule

Source: `backend/src/utils/deliveryFeeCalculator.ts`.

- Warehouse origin is hardcoded to Boya Bazar, Tiruvuru, pincode 521235, `(17.0956, 80.6089)` (lines 6–23). This differs from routing depot defaults `(17.094, 80.598)` in `cvrpRouteAssignmentService.ts` (lines 28–32), mobile route warehouse `(17.0956,80.6089)` and enhanced pricing warehouse records `(16.5,80.5)` / Hyderabad `(17.4065,78.4772)`.
- Coordinates must be actual finite numbers (string numbers are rejected); India bounds are inclusive `6≤lat≤37`, `68≤lng≤98`. `(0,0)` is accepted by this validator because zero is explicitly valid and in bounds (42–67). No address re-geocode or pincode serviceability lookup is involved.
- Road distance is requested through `getRouteDistance` using Google Routes API (`backend/src/utils/distanceCalculator.ts`). Distance is returned in meters and km (`km = meters / 1000`) without extra quote rounding. Duration minutes are ceiling of seconds/60.
- If Google is unavailable or no server key exists, fallback is `floor(HaversineMeters × 1.3)` meters; Haversine uses Earth radius 6,371,000m. Duration is `floor(distanceMeters/(25km/h in m/s))`; km is floored meters / 1000. Fallback cached 15 minutes; Google and other normal results cached 1 hour. Redis errors silently degrade to uncached operation. Cache key rounds all coordinates to 3 decimals (~111m granularity). Source marker lets clients label fallback estimate.
- Distance must be non-NaN and ≥0. Delivery free eligibility is evaluated after address validation and distance acquisition: `orderAmount >= ₹2,000` returns zero fee. At exactly ₹2,000 free delivery applies. A distant but valid address can qualify because this path has no maximum delivery radius.
- Otherwise: `d≤2km => ₹25`; `2<d≤6 => round(₹35 + ((d−2)/4)*(₹60−₹35))`; `d>6 => round(₹60 + (d−6)*₹8)`. At exactly 2km, ₹25; immediately above, approximately ₹35. At 6km, ₹60; immediately above, just above ₹60 before rounding. Nearest-rupee JS `Math.round` applies to latter two slabs. Final value is capped with `min(fee,₹150)`; this cap can flatten high-distance increases. No additional tax, weight, peak, express or coupon adjustment appears here.
- `isDeliveryAvailable(pincode)` in this utility currently returns `true` for all pincodes (lines 242+), but the quote path does not call it.

## Enhanced/legacy pricing implementation (conflicts)

`backend/src/services/deliveryFeeService.ts` and `backend/src/config/deliveryFeeConfig.ts` implement another pricing engine, exposed under `/api/delivery-fee-v2`.

- Config says free threshold ₹2,000; minimum ₹40; maximum ₹1,000; round nearest ₹10; cache 60m; Google Maps enabled if `GOOGLE_MAPS_API_KEY`; Haversine fallback enabled. Delivery tiers span 0–5, 5–10, 10–20, 20–50, 50–100, 100+ km; base fees ₹40/60/100/150/200/300, per-km ₹5/8/10/12/15/20. First 2km excluded from distance fee: `round(max(0,d−2)*tier.perKmFee)`. Config includes up-to-5kg no surcharge, 5–10kg ₹20, 10–20kg ₹50, >20kg ₹100; but actual `SURCHARGE_RULES` currently includes heavy item at ≥10kg fixed ₹50 (not the weight thresholds just listed), express ₹50, and peak/weekend rules.
- Service chooses nearest active warehouse by Haversine (despite comment that it returns highest priority; it iterates all active warehouses). Missing coordinates are coerced to 0 during warehouse choice/distance calculation. Under test env always uses rounded Haversine/cache; otherwise tries legacy Google Distance Matrix, rounds driving distance to 0.1km, cache identifies method as Google on cache hit even if prior value was fallback. Google failure uses Haversine if enabled.
- Availability uses warehouse `maxDeliveryRadius` (WH001 500km, WH002 300km). Free threshold is applied only after serviceability; free delivery zeroes subtotal, then result still passes through rounding. Fee floor is ₹40 before nearest-₹10 rounding. Max fee ₹1,000 is configured but not applied in the shown pricing path. The `TIME_SLOT` case checks weekends and configured day-of-week, not a time range. Peak-hour uses local server `Date.getHours()` and inclusive start/end minute bounds.
- Config declares several toggles/zone rules, operating hours, distance tiers and surcharges that are not applied by `calculateDeliveryFeeForAddress` (e.g., warehouse operating hours, pincode ranges, `MAXIMUM_DELIVERY_FEE`, `STANDARD/EXPRESS_DELIVERY_DAYS` are partly consumed; minimum fee is consumed; max is not). Treat as configuration/partial implementation, not active promise.

## Route preview algorithm

Source: `backend/src/controllers/adminController.ts:1511+`, `backend/src/services/cvrpRouteAssignmentService.ts:884+`, `backend/src/utils/distanceCalculator.ts`.

- Preview is enforced by query mode: non-preview request returns 400 “Route computation is preview-only”. Preview overrides capacity to 5, route max distance to 35km, and max seed-customer road distance from cluster seed to `PREVIEW_CLUSTER_DRIVING_DISTANCE_KM` (default environment `ROUTE_CLUSTER_DRIVING_DISTANCE_KM`, else alias `ROUTE_CLUSTER_RADIUS_KM`, else 3km).
- Eligible order statuses are `PACKED`/`packed`. Explicit selected IDs are filtered for not-active-route and unassigned (`deliveryBoyId` absent/null); automatic fetch queries PACKED then excludes orders whose IDs occur in persisted ASSIGNED/IN_PROGRESS routes. Automatic branch does not exclude assigned deliveryBoyId directly (comment says CREATED routes may be reassignable). Coordinates must be present, numeric, within India inclusive bounds, and not `(0,0)`. Invalid/missing rows are returned as `unclusteredOrders` with a reason.
- Google Routes matrix from warehouse identifies routable orders; no Haversine fallback on this path. Orders with no route are listed as unroutable. Sort by warehouse driving distance ascending, then orderId lexicographically. Greedy cluster takes nearest remaining order as seed; candidates are sorted by seed-to-customer driving distance, accepted if ≤ configured cluster radius, if route has fewer than max orders, and if Google optimized full route distance ≤ max route distance. Each tentative addition recalculates the route via Google optimized waypoint order. A seed itself is routed even before any max-distance rejection, so a singleton can be marked outlier if over distance cap. Google Routes supports max 25 intermediates; wrapper throws 503 beyond that. Matrix requests split by 625 route elements per origin, with TRAFFIC_UNAWARE/DRIVE/METRIC. Cached Google results are 1h; cache coordinates round to 4 decimals.
- Optimized route API starts and ends at depot, and returns optimized waypoint order. Returned route records total distance and duration; ETA is `ceil(durationSeconds/60) + orderCount*STOP_TIME_PER_ORDER_MIN` (default 5 minutes/order). Preview routes are tagged `GOOGLE_ROUTES`, `tier=local`, `hub=warehouse`.
- On external failure strict functions throw `GoogleRoutesUnavailableError` (503 code `GOOGLE_ROUTES_UNAVAILABLE`); no fallback route preview is emitted. Missing matrix element/`ROUTE_EXISTS` failure becomes unroutable, while whole API request failures throw. Route geometry/polyline is not requested in preview path. No vehicle capacity/weight field participates; the enforced preview count is 5 orders, not a physical capacity model.

## Assignment algorithm and persistence

Source: `backend/src/services/routeAssignmentService.ts`, `backend/src/services/cvrpRouteAssignmentService.ts`, `backend/src/services/routeAutoScheduler.ts`, `backend/src/controllers/adminController.ts`.

- `assignPendingOrders()` starts Mongo session and transaction if available, otherwise logs and continues without transaction. Queries PACKED/packed orders with `deliveryBoyId` missing/null. Orders missing lat/lng are skipped; only null/undefined checked here before `Number()` conversion, so malformed strings can become NaN and CVRP rejects the batch.
- It calls `computeRoutes()` synchronously with `{type:'AUTO'}`. That path attaches Haversine depot distances, then `optimizeRoute` nearest-neighbor plus 2-opt (see helper functions at cvrp lines ~447–628), uses configured 30km/h average and 5m/order default ETA, and always forms one route across all inputs. 60km/40-order thresholds only log; no split or rejection. Configuration for min/max capacity, max 35km, cluster and locality is not enforced in this method. Environment constants are read at module initialization.
- Assignment worker selection: route count ≥ `ROUTE_CAPACITY_MIN` default 20 seeks a vehicle type car/auto/scooter, first among users assigned to first order’s pincode, then available/low-load auto candidate; count < min seeks a bike partner with lowest load. Thus AUTO algorithm route vehicle label may be assigned to a bike for any batch <20. Assignment uses order list; `computeRoutes` does not call Google.
- Comment says use Redis ZSET for least-loaded sorting, but Redis is advisory and MongoDB eligibility remains authoritative; fallback to Mongo currentLoad if Redis missing. The service has private helper paths; see complete implementation for active partner query/assignment semantics.
- Transaction is route-wide around reads and updates if replica set exists. With no transaction, concurrent scheduler/admin executions can race; no explicit unique assignment lock is evidenced in this service excerpt. The dedicated `autoAssignmentService` is a separate path: admin routes enqueue via `autoAssignmentRunner`; it ranks candidates per order and must be audited independently before concluding concurrency guarantees.

## Mobile delivery partner local route

Source: `apps/customer-app/src/hooks/delivery/useRouteArrangement.ts`, `useOrders.ts`, `useDistanceEta.ts`, `api/deliveryApi.ts`, `services/locationService.ts`.

- `useOrders` reads `/delivery/orders`; available orders are only status `created`, active orders use shared `isActiveDeliveryOrder` predicate. Mutation API exposes accept/reject/pickup/start-delivery/arrived/attempt/OTP verification/failure/escalation/COD/location/status/earnings/profile/current-route endpoints. Mutations carry idempotency key on selected state changes; some route-like local arrangement actions have no backend call.
- `getDriverLocation` supports simulator store in dev; production requests Expo foreground permission and balanced one-shot position, throws when permission denied. Background GPS tracking behavior is separate and not established by this local route hook.
- `useRouteArrangement` accepts `picked_up`, `in_transit`, `out_for_delivery`, `arrived` orders with valid lat/lng (rejects 0,0). A synchronous ref mutex drops concurrent arrange taps. If already arranged, it refuses recomputation until explicit reset, showing a 2s-debounced alert. Current in-progress `in_transit`/`arrived` order is pinned first and excluded from optimization.
- First-stop score is `warehouseDistance*W1 + driverDistance*W2`, with `W1=.7` and `W2=.3` if driver is <5 Haversine km from warehouse; otherwise `.4/.6`. Subsequent greedy score is distance from current driver/last stop; when ≤3 candidates remain adds `0.2*distanceFromWarehouse`. Then 2-opt reverses improving segments based on Haversine. No return-to-depot leg is modeled. On success sorted IDs/current ID/arranged flag are stored to AsyncStorage. Separate Google Distance Matrix helper exists but route ordering currently uses `roadMetres: Infinity` and Haversine scoring (verify call path before representing Google as used).
- `useDistanceEta` computes Haversine current-driver to customer, ETA at 25km/h; smoothing allows distance to decrease but if new distance exceeds prior by >5% it accepts it; ETA increase capped at 10% if distance is within 5% prior. Formatting uses meters below 1km and 1 decimal km otherwise; <1m? formula rounds.
- `routeAlgorithm.ts` is another exported Haversine/greedy+2-opt utility with 50 iteration / 500ms cap; likely duplicate/legacy relative to hook and needs consumer audit.

## Confirmed conflicts / gaps to track

1. **Three pricing engines**: primary quote/order-builder utility ₹25/₹35–₹60/₹60+₹8, free threshold ₹2k, max ₹150; enhanced API has multiwarehouse tier/surcharge model; frontend utilities have independent offline calculators. Clients should display the quote API result, but broad parity and all call paths need verification. Do not merge these into one rule in the architecture.
2. **Warehouse mismatch**: quote and mobile use `(17.0956,80.6089)`; route solver defaults `(17.094,80.598)`; enhanced WH001 is `(16.5,80.5)`. Any distance/route comparison can differ materially.
3. **Different distance models**: primary quote Google Routes with fallback Haversine×1.3; strict admin preview Google Routes only; persistent CVRP assignment uses Haversine; enhanced quote uses Google Maps Distance Matrix/Haversine fallback; mobile route arrangement uses Haversine and has an unverified Google matrix helper. ETAs and pricing aren't necessarily based on the same road network.
4. **Preview vs assignment mismatch**: preview clusters ≤5 and ≤35km with Google route optimization; automated assignment uses one all-orders route with nearest neighbor/2-opt and no hard capacity/distance enforcement. Admin preview result is not proof of what the assignment worker persists.
5. **Serviceability**: primary quote does not reject an out-of-radius customer; a free delivery order still requires a successful distance calculation but does not test any max. `isDeliveryAvailable` always true and unused in quote. Enhanced API uses radius only in alternate path.
6. **No physical constraints**: preview count is used as “capacity”; weight/volume/vehicle capacity are not passed through actual preview clustering. Assignment's threshold of 20 influences vehicle type selection but does not enforce route load bound.
7. **Concurrency/recovery unresolved**: transaction fallback allows non-transactional assignment. Need verify actual scheduler triggering, route assignment updates, and worker competition/claim semantics. Dedicated per-order auto-assignment and explicit admin route persistence are distinct implementations.
8. **Credentials/config**: mobile route hook calls Google Maps Distance Matrix with `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` in URL query string; verify API key restrictions/billing exposure and whether helper is called. Server hides key from response and logs.
9. **Pincode handling**: route preview carries pincode/locality metadata but clusters by geographic distance only. Automatic assignment's worker match uses first order's pincode even for a mixed cluster.
10. **ETA mismatch**: backend preview uses Google duration + 5m/order; old route optimizer uses 25km/h and 3m/stop with Haversine per-stop arrival calculations; local useDistanceEta uses 25km/h + smoothing. Distinct estimators should be represented separately.

## Coverage ledger for this subaudit

Inspected implementation files (12):
- `backend/src/utils/deliveryFeeCalculator.ts`
- `backend/src/utils/distanceCalculator.ts`
- `backend/src/config/deliveryFeeConfig.ts`
- `backend/src/services/deliveryFeeService.ts`
- `backend/src/routes/deliveryFee.ts`
- `backend/src/routes/enhancedDeliveryFeeRoutes.ts`
- `backend/src/controllers/deliveryQuoteController.ts`
- `backend/src/controllers/enhancedDeliveryFeeController.ts` (endpoint/query existence and linkage)
- `backend/src/services/cvrpRouteAssignmentService.ts`
- `backend/src/services/routeAssignmentService.ts`
- `backend/src/controllers/adminController.ts` (route preview path)
- `apps/customer-app/src/hooks/delivery/useRouteArrangement.ts`

Cross-checked (7): `backend/src/createApp.ts`, `backend/src/domains/operations/services/orderBuilder.ts`, `backend/src/services/routeOptimizer.ts`, `backend/src/services/routeAutoScheduler.ts`, `apps/customer-app/src/hooks/delivery/useDistanceEta.ts`, `apps/customer-app/src/hooks/delivery/useOrders.ts`, `apps/customer-app/src/api/deliveryApi.ts`, `apps/customer-app/src/services/locationService.ts`, `apps/customer-app/src/utils/routeAlgorithm.ts`.

Excluded from this focused subaudit: generated dependencies/build output, unrelated delivery UI layout/components, unrelated business domains. Not inspected fully here: every admin route persistence detail, all controller mutations and transition guards, autoAssignmentService internals, push notification fanout, tracking sockets, earnings/settlement calculations, background location service, web implementation beyond quote caller. These are explicit follow-up audit targets, not assertions of absence.
