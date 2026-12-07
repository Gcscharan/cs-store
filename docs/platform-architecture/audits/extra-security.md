# Backend security boundary audit

Static source inspection of a bounded security slice; no live HTTP requests or external services were used. This report supplements the broader platform/infrastructure audit and does not certify every router's authorization.

## Request boundary and authentication

`backend/src/createApp.ts` applies `securityHeaders`, request ID/observability, and a global `/api` limiter before parsing. The Razorpay webhook is parsed as raw bytes before JSON parsing; `sanitizeInput` runs after both parsers. `authenticateToken` in `backend/src/middleware/auth.ts` verifies JWT, requires a 24-character hex `userId`, reloads the identity from PostgreSQL, and rejects deleted or suspended accounts. The role is consequently read from the current database identity rather than accepted from the JWT claim. `requireRole` normalizes role strings and compares against the rehydrated role.

JWT blacklist lookup is best-effort: a Redis error is swallowed and the token continues to signature verification. That preserves availability but means logout/revocation is not enforced during Redis outages. The security audit should distinguish account suspension (still checked from PostgreSQL) from access-token revocation (Redis-dependent).

The dedicated `requireDeliveryRole` check compares the role to literal lowercase `delivery`, while generic `requireRole` normalizes case. This is a consistency risk if role casing is not canonical in the identity database; no exploit path was established from this helper alone.

## Rate limits and idempotency

`security.ts` defines global 300 requests/15 seconds, login 10/15 minutes per IP, signup 5/hour/IP, checkout 20/hour/user-or-IP, and payment verification 5/5 minutes/user-or-IP. Test mode replaces them with no-op middleware. The inspected identity router applies login/signup limits, but `/send-otp`, `/verify-otp`, `/check-phone`, `/oauth`, and refresh are not given those route-specific guards in `domains/identity/routes/auth.ts`; the global API limiter remains. The OTP model/controller separately caps verification attempts at three per OTP record. OTP issuance/resend has no dedicated per-phone cooldown/limit visible in that router/controller slice.

The default `express-rate-limit` memory store is used; no shared Redis store is configured in this middleware. Limits therefore need deployment review when multiple backend replicas are active: per-process counters do not provide a single account/IP budget across replicas.

`idempotencyMiddleware` is explicitly opt-in by route, skips requests without `Idempotency-Key`, uses Redis with a 60-second TTL, and fails open when Redis is unavailable. It performs a read before the route and writes the response cache asynchronously after `res.json`; there is no atomic key claim in this middleware. Concurrent requests with the same new key can both pass the initial read and execute. Longer-lived domain-specific idempotency exists in order/payment services, so the middleware must not be assumed to protect every mutation.

## Webhook integrity

`createApp.ts` mounts `express.raw({type:'application/json'})` before the JSON parser at `/api/webhooks/razorpay`. The webhook route applies `verifyRazorpaySignature`; the middleware requires `RAZORPAY_WEBHOOK_SECRET`, checks the raw Buffer, computes HMAC-SHA256, verifies equal-length signatures with `crypto.timingSafeEqual`, and rejects missing/invalid signatures. This path is not ordinary JWT-authenticated; the signature is the authentication mechanism. The payment domain has a second adapter-level verifier using the same raw bytes and timing-safe comparison. The two verification implementations should remain behaviorally aligned.

A reconciliation service constructs a synthetic captured webhook with a sentinel signature and calls the processor directly, bypassing the HTTP verification middleware. This appears to be an internal reconciliation route and is not itself a network signature bypass; verify its callers remain restricted to trusted server code and admin/system authorization.

## Input validation and security headers

The global sanitizer removes script blocks, `javascript:` strings, and `on...=` fragments recursively from body/query/params. It deliberately leaves numeric/boolean values untouched and preserves Buffers. It is a mutation filter, not schema validation, authorization, or output encoding. Route/controller schemas still need to establish typed bounds and ownership. Because global sanitization changes caller-provided text, it can also alter legitimate data and should not be treated as the business validator.

Production Helmet CSP permits `'unsafe-inline'` in `script-src`; this weakens the CSP protection against injected script. `connect-src` allows `http:` and `https:` alongside self and websocket schemes. Development disables CSP/HSTS intentionally. Confirm whether HTTP origins are required in production and use a nonce/hash strategy if the web client needs inline scripts.

## Sensitive logging findings

The inspected code logs authentication material and request bodies:

- `authController.ts:967-970` logs the complete OTP request body and environment state; `:1050-1075` prints the generated OTP and target phone. Mock OTP response may also include the code in development.
- `authController.ts:334` logs the login request body, which can include a password.
- `sendEmailOTP.ts:14-15`, `sms.ts:138-143` (mock branch), and `communication/services/mailService.ts:147-148` log OTP codes. Some are labeled debugging or mock, but the first mail-service log is unconditional in the inspected implementation.
- `routes/cart.ts:31,55` logs complete cart request bodies; `catalog/controllers/productController.ts:288` logs product body; `operations/controllers/orderController.ts:225` logs order body. Depending on payloads, these can include customer, address, pricing, or uploaded/product data.

These are confirmed source-level disclosure risks if logs are retained or shipped to shared production logging. Environment gating must be applied before emitting any authentication code or credential-bearing payload; redact bodies and phone/email identifiers.

## Route-level authorization coverage

The inspected examples show consistent auth for payment-intent create/verify (`paymentIntents.routes.ts`), and signature auth for Razorpay webhook. Identity signup/login/OTP endpoints are intentionally public. This scoped review did not enumerate all 675 backend route declarations or certify each controller's resource ownership checks. Cross-check every route mount against authentication, role, object ownership, and validation middleware before claiming complete authorization coverage. A related infrastructure report already notes route-specific authorization questions for legacy payment APIs and selected operational controllers.

## Findings by priority

1. **Critical: OTPs are written to logs.** Remove code logging from active email/SMS/auth handlers; guard mock output strictly to non-production and isolate test fixtures.
2. **High: login and OTP handlers log request bodies.** Redact password, OTP, phone, tokens, address, and payment data at the logger boundary.
3. **High: global idempotency middleware is not atomic and fails open.** Use atomic claim/set-if-absent with a scoped response key and a deliberate mutation policy during Redis outage; rely on domain idempotency only where it is actually mounted.
4. **Medium: OTP send endpoints lack dedicated route-level rate limits.** Add per-IP and per-phone issuance/resend limits and abuse monitoring; retain three-attempt verification limit.
5. **Medium: rate limit state is process-local.** Configure a shared store or document per-instance enforcement assumptions for horizontally scaled deployments.
6. **Medium: CSP allows unsafe-inline scripts; connect-src permits generic HTTP.** Tighten production policy after confirming frontend needs.
7. **Low/verify: authorization helper inconsistency.** Normalize `requireDeliveryRole` or guarantee role enum canonicality at the identity boundary.
8. **Verify: synthetic webhook processing.** Keep processor bypass private and caller authorization explicit; do not route synthetic marker headers through public HTTP.

## Reviewed source ledger

- `backend/src/createApp.ts` (middleware ordering, raw webhook, parser/sanitizer)
- `backend/src/middleware/auth.ts` (JWT, blacklist, identity/role checks)
- `backend/src/middleware/security.ts` (rate limiting, Helmet, sanitization)
- `backend/src/middleware/idempotency.ts` (cache and fail-open behavior)
- `backend/src/domains/identity/routes/auth.ts` (auth endpoint guards)
- `backend/src/domains/identity/controllers/authController.ts` (OTP/login logging and attempts)
- `backend/src/models/Otp.ts` (OTP attempt validation)
- `backend/src/domains/payments/routes/paymentIntents.routes.ts`
- `backend/src/domains/payments/routes/webhooks.routes.ts`
- `backend/src/domains/payments/middleware/webhookAuth.ts`
- `backend/src/domains/payments/adapters/RazorpayAdapter.ts`
- `backend/src/domains/payments/services/paymentReconciliationService.ts` (synthetic internal event)
- `backend/src/utils/sendEmailOTP.ts`, `backend/src/utils/sms.ts`, `backend/src/domains/communication/services/mailService.ts`
- `backend/src/routes/cart.ts`, `backend/src/domains/catalog/controllers/productController.ts`, `backend/src/domains/operations/controllers/orderController.ts` (request-body logs)

No runtime exploitation or config inspection was performed; route-wide authorization completeness remains unresolved.
