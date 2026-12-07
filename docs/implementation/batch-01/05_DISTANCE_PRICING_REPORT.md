# Distance and Delivery Pricing Report

## Status

Previous: multiple origins/formulas were present, quote serviceability differed from order creation, and cart/checkout could present stale or client-estimated totals. Current: **partially implemented**.

## Implemented

- Quote endpoint reuses current order-builder pincode/state/district and delivery availability checks before fee calculation.
- Web and mobile cart/checkout hide final totals until a fresh quote resolves, show quote failure/retry states, and prevent checkout submission without a current successful quote.
- Existing distance provider, Redis cache, Haversine fallback and delivery formula were documented as atomic architecture nodes. No origin, radius, fallback multiplier, threshold basis, or pricing formula was changed.

## Existing source behavior retained

Distance uses Google Routes with a 10 second timeout, then current Haversine ×1.3 fallback with 6,371,000m Earth radius; cache TTL is 15 minutes. Server delivery helper uses free delivery at the existing ₹2,000 threshold, ₹25 through 2km, a progressive slab through 6km, then a capped progressive fee. The route planner and fee helper have different configured origins. Quote/order eligibility is not equivalent to inventing a distance-radius rule.

## Verification

- Quote/serviceability mocked tests: 6 passed.
- The quote-related UI states have no dedicated isolated screen test or end-to-end run.
- Client typechecks are blocked by unresolved workspace package exports/types. No provider, Redis or external network was contacted.

## Remaining issues

Owner decisions are still needed for canonical origin, serviceability radius/fallback behavior, and free-delivery threshold amount basis (pre-tax/discounted/other). Legacy formula helpers still exist. See [business decisions](08_BUSINESS_DECISIONS.md).
