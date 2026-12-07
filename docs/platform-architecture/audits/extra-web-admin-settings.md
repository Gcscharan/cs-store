# Web admin settings, controls and health dashboard audit

Static source inspection only; no browser runtime, HTTP invocation, or provider/database checks. Scope: web settings, analytics and notification analytics surfaces plus directly matched backend routes. This is a bounded slice; shared report `platform.md` and route-map report contain broader infrastructure context.

## Admin Settings page

`frontend/src/App.tsx` registers `/admin/settings` behind `AuthGate(requireAuth, requiredRole="admin")`, lazy loads `AdminSettingsPage`, which makes direct `authFetch` calls (not RTK Query).

### Load and displayed values

- `GET /api/admin/settings` is mounted in `backend/src/routes/admin.ts` with `authenticateToken` and `requireRole(["admin"])`.
- The handler derives store profile defaults and active warehouse/hubs from environment-backed `deliveryFeeConfig.WAREHOUSES`; route capacities from `ROUTE_CAPACITY_MIN/MAX`; free threshold from `DELIVERY_CONFIG`; payment readiness from presence of Razorpay key ID/secret. It returns `killswitchEnabled: false` unconditionally.
- The page uses `value || default` when normalizing numeric settings. A configured zero coordinate/radius/capacity falls through to UI defaults. Fields say warehouse/hubs are read-only “from environment”; capacity inputs are editable locally but there is no capacity save request, so edits are not persisted.
- The entire Razorpay public key ID is sent to browser and UI masks it after first eight characters; no secret is returned. UI calls this “Active” based only on env key presence, not a live provider health check.

### Save General Settings

- Clicking Save sends `PUT /api/admin/settings` with store name/email/support phone. The route is authenticated, admin-only and audited.
- The controller logs only truthiness of the submitted fields and returns those values under `applied`; comments confirm no Settings collection exists. No database or durable configuration write occurs, although UI shows “Settings saved successfully.”
- No input validation or normalization is visible in this route. Re-fetching yields env/default values, so the acknowledged update is transient.

### Tracking kill switch mismatch

- UI sends `POST /api/admin/tracking/killswitch` with `{enabled: boolean}` and updates its state by inverting the previous value after any 2xx response.
- The mounted `/api/admin/tracking` route instead expects `{mode, reason}`, requires `OPS_ADMIN` (not merely role `admin`), requires a nonempty reason and applies a rate limit. It passes the requested mode into the tracking kill switch service. A boolean body has no mode or reason and is expected to fail validation / mode handling.
- A second route exists at `/api/admin/ops/tracking/killswitch` guarded by plain admin role and audit logging, but it also expects `mode`; the web page does not call it.
- The settings GET always reports false rather than reading actual service mode. The page therefore cannot reliably display persisted kill switch state and may show a false success only if its request is accepted by some alternate/unseen route.
- Actual kill switch modes are richer (`OFF`, `INGEST_ONLY`, `CUSTOMER_READ_ENABLED`) than the page's binary on/off. UI says it disables all live tracking; backend mode behavior is not binary and the customer-read gate is separately controlled.

## Force Route Recomputation action

- UI sends `POST /api/admin/routes/compute` with an empty body and no query string.
- The admin route is authenticated, admin-only and audit-logged. The controller only permits `?mode=preview`; absent `mode` returns HTTP 400 because route computation is explicitly preview-only. The button then shows a generic failure toast.
- Despite the label “Force Route Recomputation” and “triggered,” backend route compute is read-only preview, not a scheduled or persistent recomputation. A separate assignment API persists routes. The button has no confirmation despite describing an action that may take minutes; no route preview/result is rendered on this settings page.

## Analytics and operational health surfaces

### Sales analytics

`AdminAnalyticsPage` calls `/api/admin/analytics` with bearer token. The route is guarded as admin but is registered twice in `backend/src/routes/admin.ts` (also `/dashboard` and `/stats` aliases). The duplicate analytics registrations use `getStats`, not a specialized analytics service. Existing page maps `salesData`, `ordersByStatus`, `userStats.totalUsers`, `monthlySales`, `topProducts`, and `recentOrders`; its “Export Report” button has no handler in inspected source, and “0% from last month” is static. `totalProducts` is set from `topProducts.length`, i.e. length of the returned top-products list, not a catalog total. For deeper metric payload issues see `extra-web-admin-finance.md` and existing admin audit.

### Notification analytics

- `AdminNotificationAnalyticsPage` calls `/api/admin/notifications/analytics` with period/startDate/endDate/category/priority, refreshes every 60 seconds, and shows time series, success rate, failure reasons, push-token health and warnings.
- The matching endpoint is mounted in `backend/src/routes/admin.ts`, guarded with `authenticateToken` and `requireRole(["admin"])`.
- UI only reports data from notification lifecycle records; it is not the subsystem health endpoint and does not prove notification orchestrator or push delivery is enabled. Event activation is feature-flag dependent; see notification audit.

### Internal health/readiness endpoints

No web admin screen consumer was found for these endpoints within inspected page/hooks paths:

| Endpoint | Auth | Purpose |
|---|---|---|
| `GET /api/internal/notification-health` | admin | Point-in-time notification health, 503 when unhealthy |
| `GET /api/internal/notification-health/history?hours=` | admin | Historical health snapshots (hours clamped to 1–168, default 24) |
| `GET /api/internal/notification-readiness` | public | Readiness boolean for orchestrator/load balancer |
| `GET /api/internal/payment-health` | admin | Payment webhook/refund/intent/Mongo health; 503 unhealthy |
| `GET /api/internal/payment-readiness` | public | Readiness boolean only |
| `GET /api/internal/finance/health` | admin + audit log | Finance subsystem health |

Readiness endpoints are intentionally unauthenticated and documented to expose only boolean dependency state. They are not business dashboards.

When `enableQueues` is true, `/api/metrics/*` and `/api/metrics/queues*` are mounted. The queue metrics handlers shown have no route-local auth middleware and return queue names/counts/errors and Prometheus metrics. These routes are not linked from the audited Admin Settings / Admin Analytics pages; verify whether they are network-protected in deployment. Do not treat “admin metrics route” as admin-protected based on path naming.

## Feature flags and controls

The settings page exposes only a tracking toggle and a route preview button. It does not expose actual server feature flags, queue activation, notification orchestrator activation, payment health, inventory drift, reservation repair, or outbox failures. Some related admin operations are in `/api/admin/ops/*` and require explicit calls; no unified health/controls screen was identified in this scope.

## Key confirmed gaps

1. General settings PUT acknowledges but does not persist any data.
2. Settings GET returns kill switch false, regardless of current stored mode.
3. UI posts the wrong kill-switch payload (boolean; backend requires mode and reason) and role semantics differ.
4. Route recompute button omits required `mode=preview`; backend rejects it, and the endpoint cannot persist/recompute despite UI copy.
5. Route capacity values appear editable in UI but are not saved.
6. Sales analytics export button is inert; month-over-month percentages are static; product total is top-list length.
7. Admin analytics route is duplicated and uses generic `getStats` handler.
8. Health/readiness endpoints have no web UI consumer found; queue metrics routes are unauthenticated in router code and mounted only with queue flag.
9. Payment configuration state is inferred from environment variable presence, not provider health/readiness.

## Reviewed files

`frontend/src/App.tsx`, `frontend/src/pages/AdminSettingsPage.tsx`, `frontend/src/pages/AdminAnalyticsPage.tsx`, `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`, `backend/src/routes/admin.ts`, `backend/src/controllers/adminController.ts`, `backend/src/routes/adminOps.ts`, `backend/src/routes/adminTracking.ts`, `backend/src/routes/internalPaymentHealth.ts`, `backend/src/routes/internalNotificationHealth.ts`, `backend/src/routes/internalFinanceReports.ts`, `backend/src/routes/queueMetrics.ts`, `backend/src/createApp.ts`, `backend/src/config/deliveryFeeConfig.ts`, `backend/src/domains/payments/services/paymentHealthService.ts`.
