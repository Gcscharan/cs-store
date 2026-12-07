# Backend cart, address, pincode and delivery quote deep audit

Static source review; no API/database/provider invocation. Scope: active cart router and domain service/repository, address save/update handlers, pincode validation/resolution, delivery-fee quote variants, fee helpers and their order-builder consumers. This does not represent a complete review of all backend commerce code.

## Active route wiring

`backend/src/createApp.ts:273,277-282` mounts `/api/cart`, `/api/delivery-fee`, `/api/delivery-fee-v2`, and `/api/pincode`.

- `/api/cart` (`routes/cart.ts`) requires JWT plus `requireRole(['customer'])` on all normal endpoints. GET reads; POST root interprets a body with `productId` as add, otherwise as get; PUT root updates; POST `/add`, PUT `/update`, DELETE `/remove`, DELETE `/clear`, DELETE `/:productId` are also present. A non-production `/test` route is unprotected. Controller exceptions are translated to JSON; root wrapper catch can collapse unexpected errors to 500.
- `/api/delivery-fee/quote` and `/calculate-fee` require JWT but do not visibly add customer-role middleware. The quote is the newer user-owned-address endpoint. `/calculate-fee` uses a legacy address-body controller.
- `/api/delivery-fee-v2` mounts enhanced routes: `/calculate` and `/calculate-for-address` use a separate configurable multi-warehouse pricing service; `/estimate` is public; `/config` is public; `/clear-cache` has authentication and an admin check in its controller.
- `/api/pincode/validate`, `/validate-bulk`, `/ranges`, `/check/:pincode` are mounted; `/check` has a rate limiter. Validation is not equivalent to order serviceability.

A second `backend/src/controllers/cartController.ts` exists but the active router imports `domains/cart/controllers/CartController.ts`; searches found no active import of the legacy controller. Its logic must not be conflated with active cart behavior.

## Cart behavior

The active cart model is one Mongo `Cart` per user (unique `userId`) with embedded ObjectId product references and snapshots `name`, `price`, `image`, `quantity`, plus cached `total` and `itemCount` (`models/Cart.ts`). Item quantity minimum is 1.

- GET returns an empty cart without creating a record when missing. When present, it populates products and formats from current product data. Deleted/unpopulated products with empty names are removed and persisted. `formatCartItem` sets price to zero if populated product stock is `<=0`; it does not similarly zero an item merely because `stock-reservedStock` is insufficient. Totals are recomputed from formatted item current price × quantity on read, but persisted only when deleted items are removed.
- Add requires `productId`, defaults quantity to 1, rejects quantity `<=0`, loads only products where `deletedAt:null` and `isSellable != false`, and separately diagnoses deleted, unsellable, inactive or absent raw product. Checks `stock - reservedStock >= requested increment` before an atomic Mongo aggregation update. Existing cart item increment is atomic, but the prior stock read and cart write are not one transaction/conditional stock claim; simultaneous cart adds can each pass the stock check. There is no maximum quantity guard here. Name/price/image are snapshot into cart; price is `pricePerUnit || price`.
- Update requires productId and defined quantity, existing cart and item. For positive quantity, checks product and current available stock. For zero/negative quantity, repository removes the item. Positive quantity writes an atomic update pipeline. It does not explicitly check `isSellable` / `deletedAt` through ProductRepository only checks deleted and sellable. `quantity` numeric/integer/finite validation is not visible at service boundary; schema pipeline/DB behavior is relied on.
- Remove and clear first read cart/item then perform a second atomic write, so concurrent removal/update can race between precheck and mutation. Operations return 404 for missing cart/item.
- Repository aggregation recomputes total as sum(snapshot price × quantity) and itemCount as sum(quantity). At read, `calculateCartTotals` uses populated current product price, not stored snapshot price. Thus the cached aggregate and read response can diverge after product price changes. Product price is refreshed only through read-time population; the add/update pipeline itself uses existing cart snapshot price.

No cart reservation is created by add/update. Checkout/order creation revalidates cart/products and inventory separately. Cart price/stock state is therefore advisory until order build.

## Address persistence and pincode resolution

`domains/identity/controllers/userController.ts:addUserAddress` resolves the pincode authoritatively, backfills missing district fields on old addresses, and auto-geocodes full address with fallback to pincode geocoding; if all geocoding fails it rejects with 400. The submitted state is replaced with the pincode-resolved state. Postal district and admin district are stored; district override examples include Krishna→NTR, Chittoor→Annamayya, and Medak→Sangareddy. Setting the new address default clears defaults on others before save. `updateUserAddress` can re-geocode changed address components (line ~546); the full update path should be reconciled with add behavior and coordinate preservation.

Pincode source selection (`services/pincodeStore.ts`) is environment controlled: `PINCODE_STORAGE_PROVIDER` defaults to MongoDB, optional PostgreSQL provider uses `PostgresPincodeRepository`. `resolvePincodeDetails` first checks cache (10-minute cache-service key); then selected DB under circuit breaker; if DB errors or returns no row it attempts CSV fallback from configured path or candidate filesystem locations. DB rows return state/district/taluka-derived locality. CSV parser builds an in-memory index and merges cities for repeated pincodes. Missing dataset path/read errors yield empty index. Resolver accepts only exactly six numeric digits but does not itself enforce India first-digit 1–9.

Other pincode APIs are materially different:

- `pincodeController.validatePincode` accepts any six numeric digits in numeric range 500001–599999, returns HTTP 200 for both valid and invalid content (except missing body pincode), and labels the result `deliveryAvailable`. It does not look up the pincode database or verify that the individual code is allocated.
- `checkPincodeController` checks six digits, looks up resolved pincode, then runs state-based `checkDeliveryAvailability`; it returns HTTP 200 with `deliverable:false` for invalid format/not found. State policy currently allows Andhra Pradesh and Telangana.
- `serviceablePincodes.ts` has the same broad 500001–599999 numeric range (a comment calls this AP/TS), and is used in order creation. A separate resolved-state check follows. Range is not an exact pincode dataset.
- `pincodeValidator.validatePincode` calls India Post API with 5s timeout and a 30-day Redis cache; `validateAddressPincode` can return city/state mismatch warnings while remaining valid. This path is not the resolver used by `addUserAddress` or order builder in the inspected caller chain.

Order build applies required address-string checks and Indian mobile regex, six-digit format, broad serviceable range, finite coordinate presence, resolved pincode data, and AP/TS state-based delivery check. It requires postal/admin district. Thus order serviceability is checked before delivery fee calculation, while quote endpoint only requires ownership and valid coordinates and does not call `isPincodeServiceable` or state serviceability. Quote and order build can disagree about whether a location is deliverable.

## Delivery quote and pricing variants

### Quote endpoint used by current quote flow

`POST /api/delivery-fee/quote` (`deliveryQuoteController.ts`) requires a current user, string `addressId`, finite nonnegative `orderAmount`, user lookup, and address ownership match. It calls the same `calculateDeliveryFee` helper used by order builder, returns fee/free flag, road distance, meters, provider/fallback source, duration and distance description. Errors with 4xx status are preserved; other failures become 500. Ownership check prevents quoting another user's saved address.

`calculateDeliveryFee` requires finite numeric coordinates inside lat 6–37/lng 68–98; zero coordinates are technically accepted. It uses hard-coded Boya Bazar/Tiruvuru origin `17.0956, 80.6089`, calls `getRouteDistance`, and only then checks free-delivery threshold. For order amount `A`, road distance `d` km:

- `A >= 2000` → ₹0, including exactly ₹2000 (but route lookup must succeed or fallback first).
- Else `d <= 2` → ₹25, including exactly 2km.
- Else `d <= 6` → round(`35 + ((d−2)/4) × (60−35)`), so exactly 6km is ₹60.
- Else → round(`60 + (d−6) × 8`); cap result at ₹150.

No maximum-distance check occurs in this function. `isDeliveryAvailable(pincode)` in the same file currently returns true for every pincode; it is not a serviceability rule.

`getRouteDistance` uses Google Routes when configured and valid; road meters / 1000 produces km. It uses a 10-second timeout. Missing key/provider error/unusable result falls back to Haversine ×1.3. Haversine uses 6,371,000m; fallback meter value is floored, km derived from meters, and estimated duration uses 25km/h with ceiling. Redis caches rounded-coordinate requests; fallback TTL is 15m. Exact Google cache TTL is in distanceCalculator constants and should be included in the central data registry after full line verification.

Order builder passes `subtotalBeforeTax` as `orderAmount`; discount is hardcoded zero at the later grand-total line. GST is added after fee calculation. Thus the ₹2000 threshold is based on pre-tax subtotal before discount in this call path. Quote takes client-supplied `orderAmount`, so correctness depends on caller passing the same basis; quote endpoint itself does not read/reprice cart.

### Legacy `/api/delivery-fee/calculate-fee`

The active legacy controller takes arbitrary address fields in request body, geocodes with hard-coded pincode/city mock coordinates, then defaults unknown addresses to Hyderabad coordinates. `getDeliveryFeeTiersController` exists in `deliveryController.ts`, but no route in the active `routes/deliveryFee.ts` wires it, so it is not an API endpoint in the observed route table. It computes straight-line Haversine from Hyderabad (`17.385,78.4867`), not the quote/order origin. It rejects only if >100km; distance tiers run ₹50/₹5 per km (≤5km), ₹80/₹8 (≤10), ₹120/₹10 (≤20), ₹200/₹15 (≤50), ₹300/₹20 (above); first 2km included; round distance to 0.1km, fee to rupee. Exceptions inside helper return a default ₹50 deliverable fee. It does not apply free-delivery threshold in this controller. This is a separate, conflicting price/display path.

### Enhanced `/api/delivery-fee-v2`

The enhanced service uses active warehouse priority, a separate warehouse config, Google Distance Matrix/traffic data and Haversine fallback, distance tiers, minimum ₹40, maximum ₹1000, free threshold ₹2000, weight/express/peak-hour surcharges and nearest-₹10 rounding. It checks warehouse max radius before pricing. Current `findNearestWarehouse` calculates Haversine to choose a warehouse; exact routing and configuration fields must be traced for all tiers before reusing it as canonical.

The public `/estimate` endpoint validates only six numeric digits, looks up a pincode record, then sets temporary destination coordinates to fixed Hyderabad `(17.385,78.4867)` regardless of queried pincode. It separately computes an approximate Euclidean `distanceKm` against first active warehouse using `sqrt(dLat²+dLng²)*111.32`, but calls enhanced delivery service, which computes distance again from those fixed coordinates. Returned distanceKm uses service result, not the separately computed rough value. The estimate may report a real pincode's district while pricing all pincodes as the same Hyderabad destination. Provider/API failures return 500. Pincode existence is required, but serviceable state/range is not checked at this endpoint.

Configuration `config/deliveryFeeConfig.ts` contains another set of delivery zones with thresholds ₹1500/₹2000/₹2500 and max distances 500/1000/1500km, plus fee minimum/maximum and surcharges. These values are consumed by enhanced service or configuration output; they do not match the active order-builder slabs. Warehouse coordinates also differ from the hard-coded delivery-fee origin. Web admin can expose config values while order build uses hard-coded calculator values.

## Confirmed risks / unresolved behavior

1. Four distinct delivery calculations are present: order/quote road slabs, legacy Hyderabad mock tier helper, enhanced multi-warehouse pricing, and guest estimate with fixed Hyderabad coordinates plus Euclidean side calculation.
2. Pincode validation endpoint, pincode lookup, broad range check, state serviceability and fee serviceability are different checks and can disagree.
3. Quote validates address ownership/coordinates but not serviceable pincode/state; order creation checks range and resolved state first.
4. Cart validation and atomic cart write are not one inventory transaction; concurrent adds can oversubscribe the advisory cart quantity without actual stock deduction/reservation.
5. Cart write totals use snapshot price, while populated GET totals use current product price. Stale and formatted totals may diverge.
6. No visible maximum cart quantity or integer/finite validation in domain service; schema validates minimum quantity.
7. Duplicate precheck reads before atomic remove/update leave races; add/update can re-read product after the initial availability check.
8. Legacy `controllers/cartController.ts` and active domain cart implementation differ; only the latter is routed. Confirm no external/direct caller depends on legacy controller.
9. Public guest estimate can return a quote based on Hyderabad coordinates for unrelated pincode and does not apply serviceability gate.
10. Enhanced-vs-order-builder API versioning and client consumers need canonical pricing decision.

## Reviewed source set

`backend/src/createApp.ts`, `routes/cart.ts`, `domains/cart/controllers/CartController.ts`, `domains/cart/services/CartService.ts`, `domains/cart/repositories/{CartRepository,ProductRepository}.ts`, `domains/cart/utils/CartUtils.ts`, `models/Cart.ts`, `controllers/cartController.ts` (comparison/unmounted), `controllers/deliveryController.ts`, `controllers/deliveryQuoteController.ts`, `controllers/enhancedDeliveryFeeController.ts`, `routes/{deliveryFee,enhancedDeliveryFeeRoutes,pincodeRoutes}.ts`, `controllers/pincodeController.ts`, `config/{deliveryFeeConfig,serviceablePincodes}.ts`, `services/{deliveryFeeService,pincodeStore,pincodeValidator,deliveryService}.ts`, `utils/{deliveryFeeCalculator,distanceCalculator,pincodeResolver,authoritativePincodeResolver,geocoding}.ts`, `domains/identity/controllers/userController.ts`, and `domains/operations/services/orderBuilder.ts`.
