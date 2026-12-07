# Address, pincode, geocoding and serviceability audit

Static source trace of address creation/update, pincode resolution, checkout checks and delivery distance entry points. No provider, database or runtime requests were executed. This is a bounded audit; the companion coverage ledger lists the paths reviewed.

## Main server order eligibility order

`createOrderFromCart` (backend/src/domains/operations/services/orderBuilder.ts:273-334) validates nonempty address strings and Indian mobile number, then checks six numeric pincode digits, then checks the configured numeric range `500001..599999`, then checks that lat/lng are finite numbers. It resolves the pincode from the configured data provider and calls `checkDeliveryAvailability` with the resolved state. That check currently accepts normalized Andhra Pradesh or Telangana only. The user-entered state is not the authority for the order snapshot; resolved pincode state is used. After those gates the order builder calculates the delivery fee from the address's saved coordinates, without re-geocoding.

The serviceability sequence therefore has two independent policy gates before pricing:

1. Format + broad numeric pincode range.
2. Pincode record exists and its canonical state is Andhra Pradesh or Telangana.
3. Coordinates are valid for distance pricing.
4. Road distance is calculated, then free-delivery threshold and fee slabs are applied.

`isPincodeServiceable` is a broad contiguous range check, not a postal database lookup. It also has a test-only exact-list entry that does not affect the normal production range. `checkDeliveryAvailability` ignores its optional district and coordinate arguments today; its intended distance-based behavior is commented out.

## Pincode resolution and validation are separate systems

`resolvePincodeDetails` (backend/src/utils/pincodeResolver.ts:116-220) accepts six digits (including a leading zero at this layer), reads cache key `pincode:<code>` for 10 minutes, then queries MongoDB by default or PostgreSQL when `PINCODE_STORAGE_PROVIDER=postgres`. If the selected database returns no usable record or fails, it falls through to an optional CSV dataset. It returns state, postal district and taluka-derived city labels. District renames are applied separately by `applyDistrictOverride` (e.g. Andhra Pradesh Krishna→NTR). It does not use the India Post API.

`validatePincode` (backend/src/services/pincodeValidator.ts:38-115) is another path: format requires first digit 1–9; it calls India Post over HTTPS with 5-second timeout and caches results for 30 days in Redis. It can check entered city/state mismatches, but those are warnings and do not reject a valid pincode. The identity userController address-create path invokes this API validator, then geocodes, then independently invokes the authoritative pincode resolver. A pincode can therefore pass India Post but fail the selected Mongo/Postgres/CSV dataset, or the systems can disagree about district/city. The `UserAddressService` path independently geocodes and calls the resolver but does not call `validatePincode` in the reviewed add method.

`pincodeStore.findPincodeRecord` selects exactly one database provider (Mongo default, optional PostgreSQL), with no database-to-database fallback; CSV fallback is in `pincodeResolver`. The pincode cache key does not include provider, so changing the provider can serve a recently cached answer from the previous provider until TTL expiry.

## Address geocoding and coordinate provenance

The identity controller's address create/update path (backend/src/domains/identity/controllers/userController.ts) validates the pincode against India Post, warns on city/state mismatch, calls `smartGeocode`, and stores geocoded coordinates and `coordsSource`. Geocoding first uses cache, then Google if configured, then Nominatim, then pincode-only geocoding. Full-address failures are followed by an explicit pincode-geocode attempt in controller/service callers. The pincode fallback is a centroid/approximate coordinate, yet the same finite coordinate contract is later accepted for delivery pricing; no explicit precision/accuracy gate is applied at checkout.

`UserAddressService` also writes address rows, auto-geocodes full address then pincode, and enriches canonical state/district, so there are at least two address mutation implementations. Their validation order differs. Both persist lat/lng; callers need to ensure the selected route actually uses the intended service/controller.

Backend delivery-fee coordinate validation (backend/src/utils/deliveryFeeCalculator.ts:42-68) requires actual finite numbers and inclusive India bounds (lat 6–37, lng 68–98); it accepts 0 as a coordinate. Mobile estimate helper treats falsy lat/lng as missing, so zero is rejected client-side. OrderBuilder's preliminary coordinate helper checks only numeric/finite; the fee calculator subsequently applies the India bounds. No checkout re-geocoding occurs: a saved coordinate is authoritative for quote and order fee.

## Checkout/serviceability APIs do not have identical contracts

- `GET /api/pincode/check/:pincode` (backend/src/controllers/pincodeController.ts:240+) validates format, resolves the location, and decides `deliverable` from state only. It does not call `isPincodeServiceable`, so it has no explicit `500001..599999` range gate. Web checkout and mobile AddAddress use this endpoint as their pincode precheck.
- `POST /api/delivery-fee/quote` (backend/src/controllers/deliveryQuoteController.ts:11-58) requires auth, validates nonnegative order amount and that `addressId` belongs to the signed-in user, then calls `calculateDeliveryFee`. It does not check pincode/state serviceability; it can quote an address whose order would later be rejected by orderBuilder. It requires saved coordinates and computes distance even if free delivery will apply.
- Order creation runs the range/state/address checks described above before calculating a fee. This is the final server-side gate.
- `POST /api/delivery-fee/calculate-fee` is a separate authenticated legacy-style route to `calculateDeliveryFeeController`; it accepts a caller-supplied partial textual address and delegates to another delivery fee service path. It is not the same contract as address-ID quote or order creation.
- `backend/src/controllers/pincodeController.ts` also contains range/zone endpoints and fallback configuration; their criteria should not be conflated with `checkPincodeController`'s state-only response.

## Competing origins and distance/serviceability implementations

| Path | Origin/algorithm | Policy / status |
| --- | --- | --- |
| `backend/src/utils/deliveryFeeCalculator.ts` | Hard-coded Boya Bazar/Tiruvuru `17.0956, 80.6089`; calls `getRouteDistance` (Google Routes road distance, Haversine×1.3 fallback) | ₹2000 free threshold, distance slabs; active in `orderBuilder` and `/delivery-fee/quote`; fee function itself has no maximum serviceable range |
| Route/hub assignment | `hubAssignmentService.ts` defaults env `WAREHOUSE_LAT/LNG` to `17.094,80.598`; route planner has its own configurable depot/defaults | Different origin; pincode-to-hub assignment precedes local radius fallback in hub selection |
| `backend/src/config/deliveryFeeConfig.ts` / `services/deliveryFeeService.ts` | Multiple configured warehouses, including `16.5,80.5` Tiruvuru and `17.4065,78.4772` Hyderabad | Separate legacy/configured fee, zone, weight, time and cache logic; caller activation is not proven as canonical |
| `backend/src/controllers/deliveryController.ts` | Hyderabad `17.385,78.4867` and pincode coordinate map | Separate tiered fee helper and 100km max; mounted calculate-fee path is distinct from canonical quote |
| `apps/customer-app/src/services/locationService.ts` / `utils/routeAlgorithm.ts` / route arrangement hook | Mobile hard-coded `17.0956,80.6089` | Local/simulator/route estimate; not server authority |
| `frontend/src/utils/deliveryFeeCalculator.ts` | `17.0956,80.6089`, straight-line Haversine | Client estimate, no road routing; same nominal fee slabs but cannot guarantee server total |

There is no single warehouse-origin source shared by fee calculation, route planning, configured multi-hub delivery, and client estimates. The route/hub default differs from canonical fee origin by roughly 1.1 km in longitude/latitude scale; Hyderabad/WH001 alternatives are substantially different. Treat displayed estimates as estimates; orderBuilder recalculates.

## Evidence-backed gaps and follow-up

- Pincode precheck, quote, and order creation apply different eligibility checks. Quote may succeed before order creation rejects on pincode range or state.
- The pincode check endpoint's state-only gate and orderBuilder's range plus state gates can disagree. An India Post-valid address is not by itself proof of platform serviceability.
- The quote checks address ownership but not whether pincode/state is serviceable; orderBuilder does.
- An approximate pincode centroid is accepted as a normal saved coordinate for quote/order delivery pricing; precision is not guarded.
- Provider selection, CSV fallback, and cache can produce stale or inconsistent pincode metadata across migration/provider changes.
- Address mutation logic exists in identity controller and `UserAddressService`; caller reachability and parity require route-level reconciliation.
- Multiple warehouse origins and delivery-fee algorithms exist. Determine which are active for customer quote, order creation, legacy endpoint, route clustering, hub assignment, mobile preview, and web preview before removing or consolidating any.
- The state-based serviceability function ignores optional district/coordinates. Actual radius/road-distance serviceability is not enforced by the current `checkDeliveryAvailability` implementation.

## Reviewed source paths

The companion JSON ledger enumerates the reviewed address, pincode, geocoding, quote, pricing and origin paths. This was static inspection only; no India Post, Google, Nominatim, Redis, MongoDB or PostgreSQL calls were made.
