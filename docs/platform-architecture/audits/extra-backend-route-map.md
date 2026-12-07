# Backend route assembly and reachability audit

Static source review of route assembly, router declarations and startup gates. No HTTP request or live service was invoked. Paths are repository-relative.

## Bootstrap and middleware order

`backend/src/app.ts` creates the production application through `createApp()` with queues, Redis, external APIs, Sentry and auth all set true. In `createApp.ts`, middleware order is: CORS → security headers → optional Sentry request/tracing → compression → request ID → observability → `/api` rate limiter → optional Passport initialization → Razorpay raw JSON parser at `/api/webhooks/razorpay` → JSON (10 MB) → URL-encoded → `sanitizeInput` → health/OpenAPI and routers → JSON 404 → optional Sentry error handler → app error handler. Thus the webhook raw parser precedes JSON parsing as required for signature verification; API requests receive the global limiter before route-specific middleware.

CORS permits requests without Origin and configured origins; in non-production it also permits localhost and private IPv4 prefixes. Passport/OAuth initialization is conditional on `enableAuth`; only `/api/auth` mounting is likewise guarded. `enableQueues` encloses a single `try` that dynamically loads and mounts voice, semantic search, queue, metrics and experiment routers. A require/mount-time exception can skip the remainder of this entire group, not only the failing router. `enableRedis` and `enableExternalAPIs` are declared/defaulted but do not gate router mounting or service integrations here; `enableRedis` only participates in `/health` queue detail selection.

## Mounted router map

All paths below are prefixed with `/api`; actual methods/paths are declared in each router source. The assembled app mounts the following groups in `createApp.ts:262-323`:

| Base | Scope | Activation / guard notes |
|---|---|---|
| `/auth` | Identity signup/login/OAuth/refresh/logout/OTP/profile | Mounted only when `enableAuth`; endpoint guards vary. |
| `/user`, `/users` | User profile, push token, referral, address; mobile verification | Mobile verification has a public route. |
| `/products/:productId/reviews`, `/products` | Review API and catalog/search/product APIs | Reviews mount before products with `mergeParams`; products router internally mounts `/search`. Product mutations admin guarded. |
| `/cart`, `/orders` | Cart, orders, order tracking, invoices | Three routers share `/orders`; auth/ownership behavior is per route. |
| `/delivery-fee`, `/delivery-fee-v2` | Legacy quote/calculation and enhanced pricing APIs | Multiple fee implementations coexist. |
| `/delivery-personnel`, `/delivery` | Personnel/admin and delivery partner APIs | Legacy personnel router auth is not uniformly role-guarded; rider router uses delivery role on most operations. |
| `/support`, `/pincode`, `/location` | Support, pincode, geolocation | Public and authenticated endpoints vary. |
| `/admin`, `/admin/ops` | Admin operations and operational controls | Admin router contains duplicate dashboard/analytics registrations; adminOps explicitly authenticates/admin-guards its routes. |
| `/otp`, `/notifications`, `/admin/notifications/bulk` | Verification/payment OTP, user notifications, bulk admin notifications | Notification router applies `authenticateToken` globally; bulk router applies authentication + admin role globally. |
| `/dev/notifications` | Test notification endpoints | Non-production only. |
| `/uploads`, `/media` | Cloud upload and PostgreSQL media storage | Media access control varies by media purpose and endpoint. |
| `/upi`, `/payment`, `/payment-intents`, `/payment-status`, `/payments`, `/webhooks` | Legacy finance/payment routes and newer intent/status/webhook routes | Multiple payment generations coexist. Razorpay webhook signature middleware is on child webhook route; legacy callback route also exists. |
| `/admin/tracking`, `/admin/tracking/learning`, `/admin/tracking/oncall`, `/admin/tracking/escalations` | Tracking monitoring, learning and incident/on-call controls | Separate routers share nested admin prefixes. |
| `/internal/tracking`, `/internal/payments`, `/internal/finance`, `/internal` | Internal tracking, payment recovery/reconciliation/verification, finance, refunds, health, metrics | Most mutations/readiness APIs have distinct authorization; “internal” prefix alone does not establish protection. |
| `/debug` | DB test routes | Non-production only; code comment warns these can expose unauthenticated DB writes and user PII. |
| `/coupons`, `/` | Coupons and feature flags | Feature flag router is mounted at root of `/api`; admin mutation guards are in router. |
| Conditionally `/voice`, `/search`, `/admin/queues`, `/metrics`, `/admin/experiments`, `/experiments` | Voice, semantic search, queue/voice metrics, experiments | Mounted only when `enableQueues`; route group catches import errors. |

Top-level non-API routes: `GET /health`, `GET /api/health`, and `GET /openapi.json`. `GET /health` reports queue/worker health only when both `enableQueues` and `enableRedis` are true; errors fall back to a basic HTTP-200 response.

## Reachability and duplicate implementation findings

- `backend/src/routes/personalizedSearchRoutes.ts` declares `POST /personalized` but has no import/mount/caller found in `backend/src`; it is currently an unmounted route module. It is distinct from the mounted semantic search router (`/api/search/semantic`, `/hybrid`) and Mongo catalog search.
- `backend/src/domains/catalog/routes/search.ts` is reachable through `products.ts` (`router.use('/search', searchRoutes)`), not as a separate `createApp` mount. The main catalog router also separately declares `/search/suggestions`; route ordering and duplicates need care.
- There are 59 production route source files across `backend/src/routes` and `backend/src/domains/*/routes`; static scan found 312 `router.<verb>(...)` call declarations, including route definitions that may be commented or duplicate. The companion JSON contains per-file path, mount and declaration ledger. These counts describe declarations, not necessarily unique live HTTP method/path combinations.
- Multiple router files mount on `/api/orders`, `/api/payment*`, `/api/metrics`, `/api/internal*`, and `/api/admin/tracking*`. Route consumers should be matched against fully composed prefixes rather than source-local paths.
- Admin dashboard/analytics paths are registered twice in `routes/admin.ts` (first with `auditLog`, later without it). Express first-match behavior means the later registration may not execute for requests already ended by the earlier handler; reconcile whether the duplicate was intentional.
- `GET /api/metrics/queues`, `GET /api/metrics/queues/:queueName`, and Prometheus queue metrics contain no auth middleware in `queueMetrics.ts`; `GET /api/metrics/metrics` (metricsApi mounted at `/api/internal`) also has no route-level auth. They remain under the global API limiter. Review exposure/authorization policy; no assertion is made about network-level access controls.
- `/api/internal/payment-readiness` and `/api/internal/notification-readiness` intentionally have no authentication and return dependency readiness. Their handlers document the orchestrator-probe purpose and limited response.
- `/api/internal/notification-readiness` and `/api/internal/payment-readiness` are mounted under `/api/internal` beside admin-only health/refund routes. Prefix naming does not provide authorization.
- `GET /api/payment/` and `/api/payment/stats/overview` in the legacy finance payment router require authentication but route declarations alone do not show a role restriction. Confirm whether any authenticated user can access cross-customer payment data.
- `/api/delivery-personnel` router endpoints authenticate but the route declarations do not consistently include an admin role guard. Inspect controller ownership/role checks before calling them admin-only.
- `GET /api/metrics` main system metrics is within conditional queue group; `GET /api/internal/metrics` is an independent metrics router and available irrespective of `enableQueues`.
- Feature flags are mounted at `/api/` from `featureFlagsApi.ts`; public config and admin update use different guard stacks.
- Current `enableExternalAPIs` option has no apparent effect on mounted endpoint availability. A test-created app with it false still mounts route modules that may call providers if invoked.

## What this audit does not establish

Static mount presence does not prove a router loads in every runtime, that every handler is reachable after preceding routes, or that frontend calls use the same path and HTTP method. This review does not inspect every per-handler controller/service business rule; it maps assembly and reachability. Detailed endpoint declarations and source paths are in `extra-backend-route-map-coverage.json`.
