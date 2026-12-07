# Web admin finance, payment, analytics and dashboard audit

Static source inspection only. No backend, database, or payment provider was run. This report covers the web client and route/controller connections for finance, payment logs, dashboard and analytics. Backend finance aggregation semantics are documented more fully in `payments-finance.md` and are only referenced here where needed to explain the client contract.

## Entry points and access gates

`frontend/src/App.tsx` mounts `/admin/analytics`, `/admin/finance`, `/admin/payments`, `/admin/ops/payments/recovery`, and `/admin/ops/finance` inside `AuthGate` with `requiredRole="admin"` (around lines 660–705). The admin dashboard at `/admin` links to analytics, finance, and payment logs (`frontend/src/pages/AdminDashboard.tsx:148-174`). The independent ops finance page is `frontend/src/admin/ops/finance/FinanceReportsPage.tsx`; the older page is `frontend/src/pages/AdminFinancePage.tsx`.

The browser gate does not establish backend authorization. The new `/api/internal/finance/*` routes consistently run `authenticateToken`, `requireRole(["admin"])`, and `auditLog` (`backend/src/routes/internalFinanceReports.ts:19-89`). In contrast, the legacy `/api/payment` list and stats routes run only `authenticateToken` (`backend/src/domains/finance/routes/paymentRoutes.ts:16-40`). The UI route is admin-only but a non-admin authenticated caller can invoke these endpoints directly. The router has a deprecation middleware but does not block unless `block:true`; this router sets no `block` flag (`backend/src/middleware/deprecatedRoute.ts:3-29`). This is a confirmed API authorization gap for the legacy reads.

## Dashboard stats

`AdminDashboard` fetches `GET /api/admin/dashboard-stats` when Redux auth and access token exist, then stores the returned object (`frontend/src/pages/AdminDashboard.tsx:39-95`). On any HTTP 401 **or 403**, it removes several auth keys from localStorage and hard navigates to `/`; this treats role/permission denial the same as token expiry. Network and other failures retain an inline error with no automatic retry control in the shown path. Backend `getDashboardStats` checks authenticated user and admin role, counts products/users/orders/riders, counts orders from last 30 days, and sums `Order.totalAmount` for `paymentStatus:"PAID"` (`backend/src/controllers/adminController.ts:1237-1298`). Revenue here is an order-field total and has a different source/definition from the ledger-based finance views.

Dashboard navigation includes analytics, finance, and payment log cards. No finance export is provided by the dashboard itself.

## Legacy sales analytics

`AdminAnalyticsPage` calls `GET /api/admin/analytics` with bearer token (`frontend/src/pages/AdminAnalyticsPage.tsx:46-78`). Backend mounts `/analytics` twice with identical `getStats` handlers: one has audit logging and one does not (`backend/src/routes/admin.ts:157-161`). First matching handler generally responds, but duplicate route declaration is needless and makes route behavior harder to reason about. Both are admin-protected.

`getStats` accepts `period` default `month` or custom `from`/`to`, and aggregates paid orders by createdAt for daily/monthly sales; it separately returns order counts/statuses, payment status, delivery stats, driver performance, grouped user stats, top products, and recent orders (`backend/src/controllers/adminController.ts:27-~200`). Client response mapping has concrete contract errors (`AdminAnalyticsPage.tsx:80-104`): `userStats` is an array grouped by role, but client reads `data.userStats.totalUsers`, resulting in zero; `totalProducts` is assigned `topProducts.length` (at most top-10 aggregate rows), not product count. The `Export Report` button has no click handler (`:173-176`), so it is presentation-only. UI labels use `0% from last month` without a comparison calculation. Analytics errors have a retry button; loading and error states are present. No date filter is exposed on this page; it relies on backend default period.

## Legacy finance page (`/admin/finance`)

`AdminFinancePage` keeps a date-only `from`/`to` range defaulting to the preceding 30 days, then uses Redux auth token to fetch four reports concurrently: net revenue, revenue ledger, refund ledger and gateway performance (`frontend/src/pages/AdminFinancePage.tsx:50-153`). Any single failed response fails the entire page and triggers an error/retry state. It logs full response JSON to the console (`:97-145`), which can expose operational or transaction identifiers in browser logs. Refresh re-runs the full four-request batch.

The date fields are serialized directly as `YYYY-MM-DD` (`:106-117`) and sent to backend, whose report service applies `$gte: from, $lt: to` (`backend/src/domains/finance/services/financeReportsService.ts:58-60` and corresponding query sections). Parsing the `to` date creates midnight at the start of that date (`internalFinanceReports.controller.ts:31-35`). Therefore the selected end date is excluded except for events exactly at midnight. The newer ops page avoids this by incrementing selected end date one day and sending an end-exclusive ISO timestamp.

CSV exports call `/internal/finance/revenue-ledger.csv` and `/refund-ledger.csv`, download blobs, and show toast success/failure (`AdminFinancePage.tsx:168-225`). The page renders only the first 100 refund rows and says to export for remaining records (`:674-713`). The COD-vs-online split sums `sale` rows by gateway; any non-COD gateway counts as online (`:260-278`).

## Ops finance reports (`/admin/ops/finance`)

This is a separate, read-only ledger-report UI. It retrieves `accessToken` once from `window.localStorage` at component initialization (`frontend/src/admin/ops/finance/FinanceReportsPage.tsx:62-93`), unlike the Redux token source used by the surrounding auth-gated pages. If the token rotates while the mounted component remains alive, this memoized token can be stale. It has date, currency and report selectors for net/revenue/refunds/gateway, explicit Run and Export CSV actions, and surfaces request errors (`:95-183`).

The UI turns selected date values into UTC start timestamps and an exclusive next-day end timestamp (`:24-36`), correctly communicating “inclusive; exported as end-exclusive” (`:225-236`). It calls the admin-guarded internal finance routes. Revenue/refund/net pass currency; gateway request omits currency by design, matching that backend handler. `internalGetJson` / `internalGetBlob` use bearer token and attach query params (`frontend/src/admin/ops/payments/recovery/internalApi.ts`). CSV export uses response filename when present and revokes object URL after click.

The separate `/admin/finance` and `/admin/ops/finance` pages duplicate finance reporting with divergent defaults, date handling, token source, tabs and export behavior. This is a maintenance and consistency risk; only the older page has the inclusive-end bug described above.

## Legacy payment logs (`/admin/payments`)

`PaymentLogs` calls `GET /api/payment?page=&limit=10&search=&status=&method=` and `GET /api/payment/stats/overview` with a token read directly from localStorage (`frontend/src/components/PaymentLogs.tsx:53-108`). It paginates, filters by status/method, and offers a free-text search. Errors and non-OK responses are mostly swallowed: failures log to console, while `loading` ends and the page can appear empty without a visible error. The fetch effect reruns on every keystroke because `searchTerm` is a dependency, with no debounce in the inspected effect.

The backend endpoints query the legacy Mongo `Payment` model, populate order/user data, and calculate captured total, method/status counts and recent payments (`backend/src/domains/finance/controllers/paymentController.ts:68-166`). Page, limit, status, method and raw regex search are not visibly bounded/validated in these handlers. The route uses only JWT authentication, not admin role. `paymentRoutes` applies deprecation headers/logging, but its middleware continues because `block` is unset. Legacy create/verify endpoints return HTTP 410, while payment detail fetch and legacy payment list/stats still execute. This list is not the new `PaymentIntent`/ledger reconciliation view and may not represent current payment source of truth.

`PaymentLogs` renders UPI VPA from payment method details and user identity fields (component types and `getMethodDetails`, approx lines 18-47 and 157-183); the API therefore returns sensitive transaction/user details to any authenticated caller able to access the route, amplifying the missing role guard.

## Observed API map

| UI surface | Request | Backend chain | Evidence |
|---|---|---|---|
| Admin dashboard | `GET /api/admin/dashboard-stats` | `routes/admin.ts` → `getDashboardStats` | admin route guard; Mongo counts/order total |
| Sales analytics | `GET /api/admin/analytics` | `routes/admin.ts` → `getStats` | duplicate route registration; grouped aggregates |
| Finance page | four `GET /api/internal/finance/{net-revenue,revenue-ledger,refund-ledger,gateway-performance}` | `createApp.ts` mounts `internalFinanceReportsRoutes` | admin guard + audit log |
| Finance CSV | revenue/refund CSV endpoints | internal reports controller → report service | CSV content-disposition response |
| Ops finance | selected one of four internal finance endpoints | shared `internalApi` helper | date end exclusive is correctly constructed |
| Payment logs | `GET /api/payment` and `/stats/overview` | deprecated legacy `paymentRoutes` → Payment model controller | authenticated only; no role check |

## Key findings / unresolved items

1. Add/verify admin role enforcement for `GET /api/payment` and `GET /api/payment/stats/overview`; UI `AuthGate` is not an API authorization boundary.
2. Decide whether to remove/block deprecated Payment endpoints or migrate payment logs to PaymentIntent/ledger data. Currently only create/verify legacy endpoints are disabled.
3. Fix `AdminAnalyticsPage` mapping: grouped `userStats` and missing total-products metric; wire or remove the no-op export button and static growth percentages.
4. Fix `/admin/finance` end-date semantics by sending the next-day exclusive timestamp; the ops report already demonstrates the correct convention.
5. Consolidate duplicate finance pages and use one token source; verify stale localStorage token behavior after refresh/rotation.
6. Avoid dumping full finance payloads to console and expose visible errors in PaymentLogs. Add debounce and input limits to search/pagination at the API boundary.
7. Align dashboard order totals, legacy analytics aggregates, ledger revenue and GST reports to explicitly named accounting definitions.
8. Backend `/admin/analytics` is declared twice; remove duplicate registration or explain intentional handler ordering/audit requirement.

## Reviewed source paths

- `frontend/src/App.tsx` (admin route mounts)
- `frontend/src/pages/AdminDashboard.tsx`
- `frontend/src/pages/AdminAnalyticsPage.tsx`
- `frontend/src/pages/AdminFinancePage.tsx`
- `frontend/src/admin/ops/finance/FinanceReportsPage.tsx`
- `frontend/src/admin/ops/payments/recovery/internalApi.ts`
- `frontend/src/components/PaymentLogs.tsx`
- `backend/src/createApp.ts`
- `backend/src/routes/admin.ts` (analytics/dashboard routes)
- `backend/src/routes/internalFinanceReports.ts`
- `backend/src/domains/finance/routes/paymentRoutes.ts`
- `backend/src/domains/finance/controllers/internalFinanceReports.controller.ts`
- `backend/src/domains/finance/controllers/paymentController.ts`
- `backend/src/controllers/adminController.ts` (stats/dashboard handlers)
- `backend/src/domains/finance/services/financeReportsService.ts` (date predicate)
- `backend/src/middleware/deprecatedRoute.ts`

This is scoped static inspection. The payment APIs were not invoked, no role matrix was runtime-tested, and the report totals were not compared to production ledger/database data.
