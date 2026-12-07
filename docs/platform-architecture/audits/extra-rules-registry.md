# Additional business rules and calculation registry

Static source inspection only. This supplement focuses on atomic policies not fully represented in the existing explorer. It does not claim all project rules have been found. Values below are from current source paths and defaults; deployment overrides and runtime behavior remain unverified.

## Coupon validation and order application

**Rule:** `COUPON-VALIDATE-001` — `POST /api/coupons/validate` is mounted from `backend/src/createApp.ts` under `/api/coupons`. The route is public and accepts `code` and `cartTotal`. It uppercases the code, checks `isActive=true` and `expiryDate >= now`, then checks `cartTotal >= minCartValue`. Percentage discounts are `Math.round(cartTotal * discountValue / 100)` (nearest whole rupee); fixed discounts equal `discountValue`. `Coupon` schema has only percentage/fixed type, numeric value, minimum cart value, expiry and active flag. No maximum discount, per-user use count, global usage cap or product scope appears in this model/route.

Sources: `backend/src/routes/coupons.ts:12-96`; `backend/src/models/Coupon.ts:3-26`; route mount `backend/src/createApp.ts:218,322`.

**Confirmed gap:** Checkout clients validate and send `couponCode`, and mobile displays the returned discount. The reviewed server order builder does not consume/apply the code: it sets `discount = 0` and computes `round2(max(0, subtotalBeforeTax + gstAmount + deliveryFee - discount))`. Therefore a client can display a coupon saving while the persisted server total ignores it. Revalidation and server-side coupon eligibility/application are required before treating coupon validation as order pricing.

Sources: `backend/src/domains/operations/services/orderBuilder.ts:433-463`; `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx:846-870`; `frontend/src/utils/priceCalculator.ts:63-71`; `apps/customer-app/src/utils/priceCalculator.ts:29-41`.

## Authentication OTP

**Rule:** login/signup OTP is six decimal digits in the active auth controller; generated record expiry defaults to 10 minutes; each OTP record allows three failed checks before another code is required. Used codes are marked used on success; Mongo TTL index removes expired OTP rows at `expiresAt` (the TTL cleanup can lag actual validity, because controller query checks `expiresAt > now`).

Sources: `backend/src/domains/identity/controllers/authController.ts:1047-1067,1125-1185`; `backend/src/models/OTP.ts:47-75`; resend/business-rule UI constant `apps/customer-app/src/constants/businessRules.ts:23-24`.

**Mismatch/security note:** mobile shared constant declares resend timeout 30 seconds, while backend controller expiry is ten minutes; resend throttle implementation was not established from this constant alone. The backend logs generated OTP and logs supplied plus expected OTP on mismatch in the inspected auth path; do not surface OTP values in operational logs.

## Delivery OTP

**Rule:** delivery completion OTP is a separate four-digit code, not the six-digit login/signup OTP. Generation is `floor(1000 + random()*9000)`; OTP expires after five minutes; verification blocks after five failed attempts for a five-minute lockout. Rider and order state checks are also required, and `deliveryOtpIssuedTo` must match the delivery profile ID.

Sources: `backend/src/domains/operations/controllers/deliveryOrderController.ts:1507-1509,1734-1784`; customer mobile labels the delivery OTP input as four digits in `apps/customer-app/src/screens/delivery/DeliveryHomeTab.tsx:535` and `apps/customer-app/src/components/delivery/StateCard/ActiveOrderCard.tsx:620-621`.

**Mismatch:** `apps/customer-app/src/constants/businessRules.ts:23` defines generic `OTP_LENGTH: 6`; delivery UI/backend use four. Keep the authentication and delivery OTP state/rules separate. The login OTP three-attempt policy does not transfer to delivery OTP.

## Retry and request timeouts

**Mobile API retry rule:** `apps/customer-app/src/api/axiosBaseQuery.ts:18-49,74-139` permits three retries after the initial attempt (up to four requests total). Delay is `1000 * 2^attempt` (1s, 2s, 4s). GET/HEAD can retry on network/5xx; mutations retry only when an `Idempotency-Key` header is present; all 4xx responses do not retry. Default request timeout is 15 seconds, with a custom `X-Request-Timeout` override. A downstream endpoint may implement different retry semantics.

**Delivery attempt rule:** `backend/src/services/deliveryFailureService.ts:22-23,56-95` sets max attempts to 3 and retry cooldown to 10 minutes. `apps/customer-app/src/constants/deliveryConfig.ts:11-15,32-43` mirrors 3 attempts and 600-second backoff; its comments at lines 62-64 still describe a prior 30-second/default-30-second configuration. Other delivery attempt paths exist; do not assume this service is called by every route.

## Token lifetimes

Auth controller defaults access tokens to 24h and refresh tokens to 7d, configurable by `ACCESS_TOKEN_EXPIRY` and `REFRESH_TOKEN_EXPIRY`. Delivery auth controller repeats the same defaults. A separate 30-minute token is created in some auth flows. These are issuance lifetimes, not proof of the client's storage/session behavior.

Sources: `backend/src/domains/identity/controllers/authController.ts:25-26` and token issuance call sites; `backend/src/controllers/deliveryAuthController.ts:13-14,283-292`.

## Payment verification polling

The mobile checkout polls payment verification up to 20 attempts with a 2-second interval (roughly 40 seconds, excluding network request durations), then presents timeout/recovery UI. This is a client polling budget and is distinct from payment intent expiry and gateway/webhook processing.

Source: `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx:400-518`.

## Money rounding and estimate disagreement

- Backend order builder rounds currency with `round2(n)=Math.round(n*100)/100`; GST is rounded per item then summed and rounded to two decimals. Intra-state split rounds the half amount; client estimates often apply one 18% rate to aggregate subtotal.
- Coupon percentage endpoint rounds to whole rupees, not paise.
- Web generic estimate uses `Math.round(...*100)/100`, 18% default and discount fixed at 0 (`frontend/src/utils/priceCalculator.ts:31-71`).
- Mobile breakdown uses a caller-supplied coupon discount and aggregate 18% GST (`apps/customer-app/src/utils/priceCalculator.ts:29-41`); a separate mobile fallback helper treats falsey `lat` or `lng` as missing, unlike backend's numeric-coordinate validation (`apps/customer-app/src/utils/priceCalculator.ts:57-79`).

The authoritative total is recomputed in the backend order creation path, but coupon support is not applied there in the inspected implementation. Product-specific GST and seller/buyer state influence actual tax, so generic 18% client estimates are not equivalent.

## Pagination and bounds

Catalog listing endpoint uses default limit 10 and clamps page size at 50 in the inspected controller; admin preview fetches partner pages at 100 client-side. Search and similar-product paths have weaker or absent limit bounds in the previously recorded catalog audit. This supplement did not enumerate every endpoint's paging contract; use source-specific endpoint reports rather than treating one global page size as a platform rule.

Sources: `backend/src/domains/catalog/controllers/productController.ts:93+`; `frontend/src/pages/AdminRoutesPreviewPage.tsx:195-231`; catalog report `audits/catalog-search.md`.

## Extraction limits

No exhaustive repository-wide constant/call-site graph was produced here. Configurable values can be overridden at runtime; these rows describe implementation defaults and local conditions only. Usage activation and behavior under races require dedicated tests or runtime verification.
