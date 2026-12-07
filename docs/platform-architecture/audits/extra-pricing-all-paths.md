# Pricing, tax, coupon, and delivery-fee path audit

Static source inspection of pricing and its callers across backend, browser, mobile, and shared utilities. No APIs, providers, databases, or tests were executed. This is an independent focused audit; it does not claim that every pricing-related expression in the repository was exhaustively semantically traced.

## Canonical order amount path

`backend/src/domains/operations/services/orderBuilder.ts` is the calculation used for order persistence. For each cart line, current product price is `Number(product.pricePerUnit || product.price) || 0`; quantity is `Number(item.quantity) || 0`; line subtotal is `round2(priceAtOrderTime * quantity)`. The order subtotal is `round2(sum(line subtotal))`. GST is computed per line using product `gstRate` or `DEFAULT_GST_RATE` (environment value, default 18), each line GST rounded to 2 decimals, then summed and rounded to 2 decimals. Intra-state seller/buyer uses total GST split equally into rounded CGST and SGST; inter-state uses IGST. Grand total is `round2(max(0, subtotalBeforeTax + gstAmount + deliveryFee - discount))`. The current builder sets `discount = 0`, so the persisted order ignores coupon discounts.

Source: [`orderBuilder.ts`](../../../backend/src/domains/operations/services/orderBuilder.ts:23), lines 23–27, 70–110, 396–463, 566–579.

The order builder passes **pre-tax, pre-coupon** `subtotalBeforeTax` as the delivery-free-threshold amount. An order at exactly ₹2,000 therefore qualifies for free delivery. Because coupon application is not part of order-builder calculation, current code has no discount-reduced amount in this threshold calculation.

## Active road-distance delivery quote and order fee

`POST /api/delivery-fee/quote` is mounted from `routes/deliveryFee.ts`; it requires authentication, looks up `addressId` only among that user’s saved addresses, validates finite coordinates in India bounds, then invokes the same `utils/deliveryFeeCalculator.calculateDeliveryFee` used by the order builder. It does **not** perform pincode/state serviceability itself. Order creation performs pincode range, resolver, and state checks earlier, so a quote may succeed for an address that order creation later rejects.

The fee calculator’s warehouse is fixed at Tiruvuru `(17.0956, 80.6089)`. It calls `getRouteDistance`; after distance validation it checks free delivery. Non-free formula, where `d` is returned road distance in km:

- `d ≤ 2`: ₹25.
- `2 < d ≤ 6`: `round(35 + ((d − 2) / 4) × (60 − 35))` rupees.
- `d > 6`: `round(60 + (d − 6) × 8)` rupees.
- Cap the computed non-free fee at ₹150.
- If subtotal `A ≥ ₹2,000`, return ₹0; equality is included.

At exactly 2 km fee is ₹25; at exactly 6 km fee is ₹60; immediately over 6 km the third slab applies. Distances are not rounded inside this fee helper before slab selection; Google result/fallback behavior determines precision. Invalid/missing/out-of-India coordinates are rejected. Distance is still calculated before free delivery, so free orders can fail when coordinate/distance calculation fails. The helper itself has no maximum serviceability distance; order builder enforces pincode/state gates separately.

Sources: [`deliveryFee.ts`](../../../backend/src/routes/deliveryFee.ts:1), [`deliveryQuoteController.ts`](../../../backend/src/controllers/deliveryQuoteController.ts:1), [`deliveryFeeCalculator.ts`](../../../backend/src/utils/deliveryFeeCalculator.ts:25), [`distanceCalculator.ts`](../../../backend/src/utils/distanceCalculator.ts:276), and order-builder source above.

`distanceCalculator` uses Google Routes road distance when configured, with a 10-second timeout and cache; if unavailable/unusable it falls back to Haversine ×1.3. The shared/mobile calculation uses Haversine with R=6371km and road factor 1.3. The browser estimate uses Haversine but does not apply the 1.3 road factor. These are estimates, not the authoritative quote.

## Other delivery-fee algorithms still present

The repository exposes multiple conflicting delivery pricing paths:

| Path | Formula / behavior | Reachability/evidence |
|---|---|---|
| Order builder + `/delivery-fee/quote` | ₹2,000 free threshold; ₹25 to 2km; progressive ₹35–₹60 through 6km; then ₹60 + ₹8/km; cap ₹150 | Active path used by order builder and current checkout quote clients. |
| `backend/src/services/deliveryFeeService.ts` plus `deliveryFeeConfig.ts` | Nearest configured warehouse (despite comment, code loops by Haversine and chooses nearest); tier base + `round(max(0,d−2)×perKmFee)`; add weight/express/peak/weekend surcharges; free at ₹2,000; minimum ₹40; round total to nearest ₹10. Max fee constant ₹1,000 is declared but not applied in inspected calculator. | Active under separate `/api/delivery-fee-v2` router. Enhanced route callers in first-party checkout were not found. | 
| `backend/src/controllers/deliveryController.ts` legacy endpoint | Mock pincode/city geocoding; Hyderabad-origin Haversine; tier base + `max(0,d−2)×perKmFee`; max 100km; round distance to 0.1km and fee to whole rupee; unknown city/pincode falls back to Hyderabad. | Mounted `POST /api/delivery/calculate-fee`; distinct from canonical quote. |
| `backend/src/utils/priceCalculator.ts` | Cart total can apply per-line percentage discount; GST fixed 5%; delivery free at ₹500, otherwise ₹40 + ₹5/km. | Utility exists; no first-party caller found by source search. |
| `frontend/src/utils/deliveryFeeCalculator.ts` | Straight-line Haversine (R=6371km), warehouse `(17.0956,80.6089)`; free ≥₹2,000; same ₹25/₹35–60/₹60+₹8 slabs; no ₹150 cap. Zero coordinates are rejected. | Used by browser display/estimation surfaces; checkout has a backend quote hook. |
| `packages/shared-utils/src/delivery/deliveryFeeCalculator.ts` | Haversine rounded to 0.01km then ×1.3 road multiplier; free ≥₹2,000; same fee slabs; no ₹150 cap; zero coordinates are rejected. | Used by mobile `estimateDeliveryFee`; current mobile checkout also calls quote endpoint. |
| `/api/delivery-fee-v2/estimate` | Public pincode estimate assigns all pincodes fixed Hyderabad coordinates, calculates an approximate Euclidean distance for logging, then separately invokes v2 service which computes warehouse-to-fixed-Hyderabad Haversine. | Mounted but not used by audited checkout clients; response distance may not match its fee calculation. |

V2 service configuration adds ₹50 heavy-item surcharge at weight ≥10kg, ₹50 express surcharge, ₹30 peak-hour surcharge in configured time windows, and disabled weekend surcharge. But `WEIGHT_BASED_PRICING`, `PEAK_HOUR_SURCHARGE`, `EXPRESS_DELIVERY_SURCHARGE`, warehouse operating hours and `MAXIMUM_DELIVERY_FEE` config declarations are not the values directly used by the inspected surcharge calculator; that function applies `SURCHARGE_RULES` and does not cap maximum fee. Nearest warehouse is selected using Haversine, while each warehouse’s `maxDeliveryRadius` gates serviceability. Google distance is rounded to 0.1km; fallback Haversine is rounded to 0.1km. Tier intervals are `[minDistance,maxDistance)`, including exact 5km in the next tier.

Sources: [`deliveryFeeConfig.ts`](../../../backend/src/config/deliveryFeeConfig.ts:62), [`deliveryFeeService.ts`](../../../backend/src/services/deliveryFeeService.ts:70), [`enhancedDeliveryFeeRoutes.ts`](../../../backend/src/routes/enhancedDeliveryFeeRoutes.ts:1), [`enhancedDeliveryFeeController.ts`](../../../backend/src/controllers/enhancedDeliveryFeeController.ts:220), [`deliveryController.ts`](../../../backend/src/controllers/deliveryController.ts:182), [`priceCalculator.ts`](../../../backend/src/utils/priceCalculator.ts:1), browser/shared calculators linked above.

## GST and cart display differences

- Backend persists per-product GST rates (fallback 18%), rounding each line tax to paise before sum. `DEFAULT_GST_RATE` is an environment number; a configured zero value falls through because code uses `Number(rate) || default`.
- Web `frontend/src/utils/priceCalculator.ts` estimates a flat 18% of subtotal, rounds GST and total to 2 decimal places, sets discount to 0, and sums `price × quantity`.
- Mobile `apps/customer-app/src/utils/priceCalculator.ts` uses `BusinessRules.DEFAULT_GST_RATE` (18%), flat subtotal GST, rounds to 2 decimals, accepts `couponDiscount` and subtracts it from displayed total, but does not reduce GST base.
- Backend order construction ignores coupon code and sets discount zero. Therefore mobile can display a coupon-reduced payable total and submit the code, while order payment amount remains without that reduction.
- Cart `pricePerUnit || price` selection means a falsy zero `pricePerUnit` falls back to `price`; product units/pack conversion were not found in this order subtotal operation.

## Coupon validation and checkout

Public `GET /api/coupons/smart` selects active, unexpired coupons with `minCartValue ≤ client-supplied cartTotal`, sorted by `discountValue`; public `POST /api/coupons/validate` checks code, activity, expiry and minimum cart only. Percentage discount is `round(cartTotal × discountValue / 100)`; fixed discount is exactly `discountValue`. The model has no maximum-discount, per-user-use, total-use, category/product, or order-redemption fields. Validation does not cap discount to cart amount and trusts caller-provided cartTotal.

Mobile checkout applies returned discount to UI subtotal total and passes `couponCode` in COD/UPI order requests. The order API mapper forwards it, but `createOrder`/`createOrderFromCart` does not read or validate it; backend persists `discount=0`. Coupon validity is therefore an estimate-only UI state in the inspected implementation, and the displayed discount is not reflected in server order amount. This also means client coupon validation has no server-side redemption/consumption or concurrency guard.

Sources: [`coupons.ts`](../../../backend/src/routes/coupons.ts:12), [`Coupon.ts`](../../../backend/src/models/Coupon.ts:1), [`CheckoutScreen.tsx`](../../../apps/customer-app/src/screens/checkout/CheckoutScreen.tsx:298), [`ordersApi.ts`](../../../apps/customer-app/src/api/ordersApi.ts:60), order builder above.

## Serviceability and origins

Order builder checks pincode format, configured numeric range 500001–599999, pincode data resolution, then state-based availability (currently Andhra Pradesh/Telangana) before cart computation and pricing. This policy is independent of the delivery-fee utility. Browser/mobile estimate helpers use `!lat || !lng`, so coordinate zero is treated as absent, while backend canonical coordinate validator accepts finite numeric zero then requires India bounds. The enhanced V2 service selects from warehouse config whose Tiruvuru origin `(16.5,80.5)` differs from both canonical quote origin `(17.0956,80.6089)` and delivery-route planner defaults.

## Resolved conflicts and remaining verification

Confirmed by source:

1. Canonical order total, fee slabs, GST, and threshold input described above.
2. Public coupon validation trusts caller totals and does not connect to backend order discount persistence.
3. Multiple delivery fee APIs/configurations remain mounted, with incompatible formulas and warehouse coordinates.
4. V2 config describes some fee bounds/surcharge controls that are not all applied in calculator.
5. Order creation serviceability is before fee calculation, while quote endpoint does not check serviceability.

Still requiring product/runtime/business decisions:

- Whether the old/v2 fee routes should be deprecated or are intentionally for non-checkout use.
- Whether free-delivery threshold should use pre-tax, pre-coupon subtotal (current order-builder behavior) or another amount.
- Approved coupon max, stacking, eligibility, redemption, caps, tax treatment and refund treatment.
- Whether flat 18% client tax estimates are acceptable versus backend product-specific GST.
- Whether browser/mobile displays should block checkout on quote failure; current UI paths can fall back to ₹0 fee while backend recomputes/rejects.
- No live configuration/provider/pincode dataset was inspected; deployed values may differ from source defaults.
