# Business Decisions

Three choices were raised for owner input and remain unanswered. Existing behavior was preserved; no new pricing or serviceability policy was introduced.

| Decision | Evidence of conflict | Safe current handling | Needed decision |
|---|---|---|---|
| Canonical distance origin | Delivery fee origin and route planner origin differ | Leave both existing origins unchanged | Which warehouse/fulfillment origin is authoritative, including multi-warehouse selection? |
| Serviceability radius and fallback | Pincode/state/district gates exist; no agreed distance radius was found for quote/order flow | Reuse existing pincode/state/district delivery checks; do not create a radius threshold | Is there a hard radius, and how should estimated Haversine distance affect eligibility? |
| Free-delivery threshold amount basis | Server formula uses ₹2,000, but callers differ on pre-tax, coupon/discount and subtotal basis | Retain existing caller calculations; server remains the persisted-order authority | Which amount basis applies consistently: pre-tax subtotal, post-discount subtotal, or another basis? |

These decisions are required before changing formula boundaries, asserting a canonical serviceability outcome, or adding durable end-to-end expectations. No approval is needed to run future tests once a decision is recorded.
