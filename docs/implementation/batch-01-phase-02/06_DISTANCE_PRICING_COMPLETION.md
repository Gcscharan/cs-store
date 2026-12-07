# Distance and Pricing Completion

## Approved policy

- Origin: Boya Bazar `17.0956, 80.6089`.
- Eligibility uses Google road distance; maximum **200 km**. Provider failure, malformed route, or out-of-range distance rejects the quote. No Haversine estimate can qualify a quote/order.
- Free delivery at qualifying product subtotal **≥ ₹2,000 after discount and tax**, excluding delivery.
- Retained server fee formula: ₹0 at threshold; `d ≤ 2 km: ₹25`; `2 < d ≤ 6: round(₹35 + ((d−2)/4 × ₹25))`; above 6 km `min(round(₹60 + (d−6)×₹8), ₹150)`. The approved schedule jumps to about ₹35 just above 2 km.

## Implementation

- Quote, order creation, `/api/delivery-fee-v2` address endpoints, and `/api/delivery-fee/calculate-fee` share persisted-cart pricing, coupon/GST breakdown, canonical Google route, serviceability gate, and authoritative `grandTotal`.
- Client totals are ignored by the server. Web/mobile submit only after a fresh quote and invalidate on address/cart/coupon changes. Legacy guest pincode estimates reject rather than manufacture coordinates.
- Provider/cache resilience tests passed **9/9**; pricing boundary/parity/serviceability/quote tests passed in focused suites, including **35/35** combined by the pricing owner and **17/17** boundary/parity.

**Limitations:** No live Google Routes or Redis verification. Haversine code remains for unrelated legacy callers, but not for quote/order eligibility.
