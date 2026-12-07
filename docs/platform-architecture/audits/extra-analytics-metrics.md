# Analytics, metrics, event capture and dashboards

Static source inspection only. No dashboard API, database, provider, or mobile runtime was executed. This review focuses on metrics producers, persistence, formulas, route protection and consumers; it is a bounded slice, not a whole-repository coverage claim.

## Product, order, delivery and finance dashboards

### Admin analytics API

`GET /api/admin/analytics` is mounted twice in `backend/src/routes/admin.ts` (duplicate path handlers), both guarded by JWT and `requireRole(["admin"])`; `AdminAnalyticsPage` calls this endpoint. The handler is `getStats` in `backend/src/controllers/adminController.ts`.

- Query accepts `period`, `from`, and `to`. Date strings are parsed but the scoped code does not establish strict order/range bounds. Default period is 30 days; `day`, `week`, `month` compute alternative start dates.
- `dateMatch` is `createdAt: {$gte:startDate,$lte:endDate}`. If `from` and `to` are supplied, end is inclusive, unlike finance report APIs which use exclusive `to`.
- Sales and monthly sales include only `paymentStatus: "PAID"`, sum `Order.totalAmount`, group on `Order.createdAt` and count orders. This is order-creation date revenue, not capture/collection recognition time, and the calculation does not subtract completed refunds or explicitly add COD collections.
- Orders/payment status breakouts include all orders in the requested createdAt range, group raw statuses and sum totalAmount.
- Delivery stats aggregate all DeliveryBoy records, not the requested date range, and report active/available/busy, lifetime earnings, completed order count and average lifetime earnings. Top driver list is active riders sorted by completedOrdersCount.
- User stats are returned as an aggregation array grouped by role. The web page reads `data.userStats?.totalUsers`, so this renders zero for the returned shape. The page sets `totalProducts` to `topProducts.length`, which is capped at 10, not the catalog count. The Export Report control in `AdminAnalyticsPage.tsx` has no click handler. It sums daily sales to get revenue and status counts for total orders.
- Top products use `items.name`, quantity `items.qty`, and `items.price * items.qty`, without a visible adjustment for discounts/refunds/tax. Recent orders populate customer and rider names/phone.

Files: `backend/src/controllers/adminController.ts`, `backend/src/routes/admin.ts`, `frontend/src/pages/AdminAnalyticsPage.tsx`, `frontend/src/pages/AdminDashboard.tsx`, `apps/customer-app/src/api/adminApi.ts`, `apps/customer-app/src/screens/admin/AdminAnalyticsScreen.tsx`.

### Dashboard counts

`GET /api/admin/dashboard-stats` is guarded by JWT/admin. `getDashboardStats` counts products where `deletedAt:null`, all users, orders and riders; counts orders created in the last 30 days; and sums `totalAmount` for all orders with `paymentStatus:"PAID"`. This is lifetime paid order gross, not date-filtered ledger revenue or net revenue. Product count filter does not visibly require sellability. It differs from finance report definitions.

### Finance source of truth

`backend/src/domains/finance/financeMetrics.ts` defines time-bounded sale/refund events: sales recognized at capture/collection occurredAt, refunds recognized at completion; `from` inclusive and `to` exclusive; exact currency match; UTC daily labels; amounts rounded to 2 decimals. `computeFinanceTotals` defines gross as all sale events, capturedRevenue as Razorpay subset, refunded as completed refunds, net = gross − refunded, refund rate = refunded/gross (0 for zero gross). `financeReportsService.ts` draws sales from CAPTURE ledger rows and COD collections. It falls back from occurredAt to recorded/collected time according to source. GST reports use invoice items/order-created dates (see main payments report): this accounting basis differs from dashboard `getStats` and should be treated as an unresolved business definition, not a single platform-wide metric.

## Payment observability

`paymentMetricsService.ts` is explicitly a lightweight **in-memory per-process** counter/sample store. It tracks attempts, successes/failures, verification times and poll attempts (only latest 1,000 samples retained), webhooks expected/received, gateway order claim outcomes/wait times, order idempotency returns/conflicts, finalization conflicts and admin assignment conflicts. It logs `logger.metrics`/SLA messages; no durable metrics backend/exporter is established by this class. Multiple server workers do not share a common counter state, and restart clears it.

Producers found include payment intent creation, webhook processing, order finalization, verification controller, order builder and admin assignment. Polling attempts are recorded only when optional values arrive from callers. Confirmation latency logs warnings for webhook >2 minutes and logs when polling/reconciliation completes, but is still process/log observability rather than persisted SLA history.

`GET /api/payments/metrics` and `POST /api/payments/metrics/reset` use only `authenticateToken`; their own comments state they should be admin-only. Any authenticated account can read process metrics and reset all current process counters. The reset is a destructive operational metric action. No admin-only consumer for this endpoint was found in web/mobile search.

## Internal / queue / tracking metrics

- `GET /api/internal/metrics` is mounted from `metricsApi.ts`; the route has no auth middleware. It returns last-24-hour order counts, payment counts, a status distribution and pending payment-intent count. Results are cached per process for 60 seconds. `payment.total` filters `paymentMethod:"upi"`; `checkout.completed` treats paymentStatus `PAID` or `COD` as complete. The label "checkout conversion" is therefore paid/COD orders divided by created orders for the same creation cohort, not visits-to-purchase conversion. No consumer was found in first-party web/mobile source.
- Queue metrics routes are mounted under `/api/metrics` only when `enableQueues` is true. `GET /queues`, `/queues/:queueName`, `/queues/prometheus` have no auth middleware. They expose queue throughput/wait/failure information to any caller who can reach the API.
- Voice metrics routes also mount only if queues are enabled. Read endpoints under `/api/metrics/voice*` and `/dashboard` require JWT plus a local exact `role === 'admin'` check. `hours`/`limit` are parsed but no upper bound is applied in these controllers.
- Tracking operational counters are in-process (`backend/src/ops/opsMetrics.ts`) and exposed through role-gated `/api/admin/tracking` operations. Counters/gauges reset on process restart; selected state can be written to Redis for deltas. Metric families cover tracking ingest, projection, ETA/SLA, outbox and assignment. This is not a general Prometheus endpoint for all app/payment metrics.

## Voice and mobile analytics

`POST /api/voice/log-search` is mounted under `/api/voice` only when queues are enabled. Route accepts query, correction, product IDs, outcome, confidence, latency, queue delay and caller-supplied user/session IDs without authentication. It returns 202 after asynchronous persistence to Mongo `VoiceMetrics`; failures are deliberately swallowed/logged so search succeeds. If caller supplies userId, experiment config assigns variant/name. No mobile or web call to `/api/voice/log-search` was found in searched first-party app source, so active data collection via this endpoint is unverified. `VoiceMetrics` indexes query, product IDs, timestamp, user, variant and experiment; raw query text is retained.

`logVoiceSearch` computes `wasCorrected` by lowercase query comparison. It calls `productId===correctedProductId` “true accuracy” only when both IDs exist; otherwise it falls back to `success` (any product click), so the advertised true accuracy is not ground-truth in records without correctedProductId. It stores confidence without route validation; model bounds confidence 0..1 and latency ≥0. Correction effectiveness compares corrected and uncorrected true-success fractions; performance groups by hour. Top failures group by raw query. Time windows are `now - hours` with no explicit maximum.

Mobile `apps/customer-app/src/utils/analytics.ts` forwards custom events to Firebase Analytics if a Firebase app exists and silently ignores failures. Screen, checkout/payment, voice cart, connectivity, retry, pending-payment, delivery login/signup and socket events call `logEvent`. This stream is separate from Mongo VoiceMetrics, backend payment metrics, Sentry breadcrumbs, and finance reports; no shared event schema or cross-platform aggregation is established. Checkout instrumentation includes UPI VPA values in `upi_verification_*` event parameters; this is sensitive payment/contact data and should be removed or redacted before analytics transmission. Some auth screens use console-only logging, separate from Firebase.

Web `frontend/src/utils/sentry.ts` initializes Sentry only with DSN; `tracesSampleRate:0`. It has breadcrumbs for business events/actions/API calls and redacts selected request fields (`password`, `passwordHash`, `secret`, `token`, `key`) in `beforeSend`; `setUserContext` includes email and role. This is error-monitoring context, not business metric persistence. Redaction is shallow and key-based, and is not a substitute for checking nested sensitive data.

## Notification analytics

- `GET /api/admin/notifications/analytics` is guarded by JWT/admin and aggregates persisted NotificationAudit data by time, category and priority. It reports status counts, notification type/failure summaries, push token health and warns below 80% delivery rate. The range is `createdAt >= startDate && <= endDate`; date validity is checked but explicit end-after-start bounds were not observed in scoped code. This measures audit record lifecycle, which may differ from provider delivery if callback/receipt records are delayed.
- `GET /api/notifications/metrics` is under the authenticated notification router but is **not admin-only**. It returns delivery metrics filtered by optional eventType and period (hour/day/week/month, invalid period falls back to day). Any authenticated user can query aggregate notification delivery metrics.
- The web admin notification analytics page calls the admin endpoint, has local period/category/priority filters and refresh polling. Its client transformation code (`frontend/src/utils/notificationAnalytics.ts`) contains separate delivery-rate math; inspect together with backend shape before treating chart values as identical to server warnings.

## State of evidence and gaps

Implemented in source: several distinct metric stores/definitions, guarded admin aggregation pages, unguarded internal and queue metrics APIs, per-user Firebase events, Sentry breadcrumbs, voice metric model/API, notification audit analytics and finance ledger reports. These systems do not share common recognition timestamps or persistence. Admin sales data, internal last-24-hour metrics and finance ledger totals are not interchangeable.

Key gaps to verify or resolve:

1. Add authorization to internal and queue metric endpoints; restrict payment metric read/reset and notification aggregate endpoints to operations/admin roles as intended.
2. Define one KPI contract for gross/net sales, refunds, COD, cohort/date basis, timezone and currency, then align admin dashboards with finance ledger definitions.
3. Correct admin analytics response-shape assumptions, inaccurate top-product count and inactive export action.
4. Remove raw UPI VPA from Firebase event parameters and review raw voice query retention/access.
5. Confirm whether voice log-search is called by any active UI; otherwise dashboard is likely empty apart from non-discovered consumers.
6. Provide cross-process durable metrics or clearly label process-local metrics and route them to monitoring.
7. Bound public/user-controlled metric query windows and limits; verify rate limiting and resource cost.
8. Inventory all environment flags/startup conditions activating queues, tracking metrics, Firebase/Sentry and admin reporting.

## Reviewed-source ledger

- `backend/src/controllers/adminController.ts` — `getStats`, `getDashboardStats` aggregation and counters.
- `backend/src/routes/admin.ts` — duplicate analytics/dashboard registrations; admin notification analytics route.
- `frontend/src/pages/AdminAnalyticsPage.tsx` — response mapping, displayed KPIs and export control.
- `frontend/src/pages/AdminDashboard.tsx`, `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`, `frontend/src/utils/notificationAnalytics.ts` — admin dashboard clients and local transforms.
- `backend/src/domains/finance/financeMetrics.ts`, `backend/src/domains/finance/services/financeReportsService.ts` — finance recognition and reports.
- `backend/src/domains/payments/services/paymentMetricsService.ts`, `backend/src/domains/payments/controllers/metricsController.ts`, `backend/src/domains/payments/routes/payments.routes.ts` — in-memory counters and auth boundaries.
- `backend/src/routes/metricsApi.ts`, `backend/src/routes/metricsRoutes.ts`, `backend/src/routes/queueMetrics.ts`, `backend/src/createApp.ts` — mounting, flags and endpoint auth.
- `backend/src/services/metricsService.ts`, `backend/src/models/VoiceMetrics.ts`, `backend/src/routes/voiceMetricsLog.ts`, `backend/src/controllers/metricsController.ts` — voice metric producer, persistence and aggregation.
- `apps/customer-app/src/utils/analytics.ts`, `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx`, `frontend/src/utils/sentry.ts` — client event and monitoring context.
- `backend/src/domains/communication/controllers/notificationAnalyticsController.ts`, `backend/src/domains/communication/controllers/notificationController.ts`, `backend/src/domains/communication/routes/notifications.ts` — notification aggregates and permissions.
- `backend/src/ops/opsMetrics.ts`, `backend/src/routes/adminTracking.ts` — tracking/operations metric storage and access.

Static source evidence only. No tests were run for this report.
