# Admin workflow audit (source inspection)

Audit scope: admin-facing web and mobile clients, their route/navigation wiring, API clients, and selected matching backend route declarations where inspected. This is a source-connected audit, not a runtime verification. Branch/commit are in the repository-level audit metadata. No production files were changed.

## Entry points and access boundaries

### Web

`frontend/src/App.tsx` exposes role-gated routes via `AuthGate requireAuth requiredRole="admin"`: `/admin`, `/admin/products`, `/admin/products/new`, `/admin/users`, `/admin/orders`, `/admin/orders/:orderId`, `/admin/routes`, `/admin/routes/recent`, `/admin/routes/preview`, `/admin/routes/:routeId`, `/admin/routes/:routeId/map`, `/admin/delivery-boys`, `/admin/analytics`, `/admin/notifications/analytics`, `/admin/finance`, `/admin/payments`, `/admin/ops/payments/recovery`, `/admin/ops/finance`, `/admin/support`, `/admin/settings`, and `/admin-profile`. Page-level guards also exist in individual pages, but they are not uniform: some accept `user.isAdmin || role==='admin'`; others check only `isAdmin`.

`AdminDashboard.tsx` fetches `/admin/dashboard-stats`, handles 401/403 by removing auth-related localStorage keys and redirecting to `/`, and displays counts/revenue. Its menu contains `/admin/delivery-boys`, analytics, finance, payments and notification analytics. Fetch failures set an error state.

### Mobile

`apps/customer-app/src/navigation/AdminNavigator.tsx` registers 23 admin screens: dashboard, order list/detail, product list/create/edit/version history, users, delivery partners, analytics, finance, routes/list/detail/map/preview/recent, settings, profile, payments, operations, cluster orders, delivery-partner selection. Registration itself is not proof of role gating; actual entry into the navigator is controlled elsewhere and requires a separate auth/navigation audit.

## Domain inventory and observed client behavior

| Domain | Web behavior / evidence | Mobile behavior / evidence |
|---|---|---|
| Dashboard | `/admin/dashboard-stats`; local loading/error states; count cards and navigation (`pages/AdminDashboard.tsx`) | RTK query `getDashboardStats` (`api/adminApi.ts`); `AdminDashboardScreen.tsx` |
| Catalog | list/create/edit/delete and bulk upload (`pages/AdminProductsPage.tsx`, `pages/Admin/ProductCreatePage.tsx`); RTK endpoints for CRUD, publish, versions, rollback (`store/api.ts`, `api/adminApi.ts`) | list/create/edit/version history; product create includes multipart product data and a direct video upload fetch (`screens/admin/AdminCreateProductScreen.tsx`); publish and version endpoints (`AdminEditProductScreen.tsx`, `AdminProductVersionHistoryScreen.tsx`) |
| Users | list and delete (`pages/AdminUsersPage.tsx`) | list/delete (`AdminUsersScreen.tsx`) |
| Orders | list, status/search, confirm, pack, cancel, export CSV/labels, purge with exact typed confirmation; WebSocket status updates (`pages/AdminOrdersPage.tsx`) | list/detail, confirm/pack/cancel, delivery assignment and COD collection (`AdminOrdersScreen.tsx`, `AdminOrderDetailScreen.tsx`) |
| Delivery partners | list, approve, suspend, KYC review (`pages/AdminDeliveryBoysPage.tsx`) | list, approve/suspend (`AdminDeliveryBoysScreen.tsx`; `adminApi.ts` also declares KYC review) |
| Route planning | preview calls `/admin/routes/compute?mode=preview`, fetches delivery partners (up to 10 pages × 100), computes display totals (items, gross, net), allows assignment; routes view filters active partners and excludes partners already assigned active routes (`AdminRoutesPreviewPage.tsx`, `AdminRoutesPage.tsx`) | cluster preview/assignment and route list/detail/map/recent views (`ClusterOrdersScreen.tsx`, `SelectDeliveryPartnerScreen.tsx`, route screens) |
| Analytics/notifications | `/admin/analytics`, notification analytics route (`AdminAnalyticsPage.tsx`, `AdminNotificationAnalyticsPage.tsx`) | `getAnalytics` / analytics screen (`AdminAnalyticsScreen.tsx`) |
| Finance/payments | net revenue, revenue/refund ledgers, gateway performance, CSV exports; separate payment logs and recovery page (`AdminFinancePage.tsx`, recovery page, `PaymentLogs`) | finance health, net revenue/ledgers/gateway performance, payment reconciliation/recovery APIs (`AdminFinanceScreen.tsx`, `AdminPaymentsScreen.tsx`, `adminApi.ts`) |
| Operations | settings fetch/save, tracking kill switch, route compute (`AdminSettingsPage.tsx`); outbox failures, inventory drift, tracking kill switch queries (`AdminOpsScreen.tsx`, `adminApi.ts`) | operations screen exposes outbox/inventory/tracking operational views (screen and API hooks) |
| Support | list/paginated support requests and resolve to `IN_PROGRESS` or `RESOLVED`, optional admin note (`admin/support/SupportInboxPage.tsx`, `store/api.ts`) | no corresponding admin support screen is registered in `AdminNavigator.tsx` |
| Profile/settings | admin profile update and change password; settings and tracking kill switch (`AdminProfilePage.tsx`, `AdminSettingsPage.tsx`) | profile/password actions, settings screen (`AdminProfileScreen.tsx`, `AdminSettingsScreen.tsx`) |

## Detailed flows and rules supported by code

### Route preview and assignment (web)

1. Admin gate checks authentication/admin status; failure navigates to login.
2. Preview POSTs `/api/admin/routes/compute?mode=preview` with a vehicle request. UI stores returned clusters, unclustered orders and `clusterRules`; defaults displayed before response are max 5 orders/cluster, max Google route distance 35 km, max customer driving distance 3 km. Treat these defaults as presentation defaults unless backend confirmation is established.
3. UI totals are display calculations: item quantities sum `itemsQty` or per-item `quantity`/`qty`; gross sums `grossAmount` else `totalAmount`/`subtotal`; net uses explicit `netAmount` only when present on every order, otherwise `max(0, gross - summed discountAmount)`. This is preview display logic, not the authoritative order/finance calculation.
4. Delivery partner list loads pages up to 100 each with a hard cap of 10 pages. Errors toast and clear the list.
5. Routes page filters candidate partners client-side: requires partner/user objects, partner active, user status string exactly `active`, availability exactly `available`, vehicle type AUTO or CAR, and not already assigned to a route in ASSIGNED/IN_PROGRESS state.
6. Assignment POSTs `/api/admin/routes/:routeId/assign` with `{deliveryBoyId}`. Success toasts, closes modal and reloads routes; failure toasts. These UI filters are advisory; backend must revalidate eligibility and concurrency.

The mobile APIs also provide cluster preview POST `/admin/routes/compute?mode=preview` with vehicle type AUTO and cluster assignment POST `/admin/routes/assign` carrying deliveryBoyId/orderIds/routePath. Web and mobile therefore expose distinct payload shapes and call shapes that need backend contract confirmation.

### Order handling

Web normalizes `PENDING` and `PENDING_PAYMENT` to `CREATED`, `OUT_FOR_DELIVERY` to `IN_TRANSIT`. Confirm/pack/cancel call distinct routes; export supports csv/labels and status; purge requires typing `DELETE_ALL_ORDERS`, with an option to delete routes too. Web subscribes to admin order status socket updates and updates local list state. Mobile uses RTK mutations for confirm, pack, assign and cancel; detail screen finds order in the fetched admin list first and falls back to direct order fetch, and requests COD collection detail. This implies list/detail data coupling and possible stale/list-size limitations; no claim of server paging behavior is made here.

### Product lifecycle

Mobile exposes create/update/publish and version history/compare/rollback endpoints. Product creation has image/media handling and a separate direct video-upload request; inspect upload authorization/storage behavior in the media audit. Web bulk upload is a distinct `/api/admin/products/bulk` call. Deletion is present in API declarations. Backend route reachability and state persistence are cross-checked in backend audit, not inferred from UI presence.

### Finance and recovery

Client requests internal finance endpoints with INR currency and date range. UI exports revenue/refund ledgers to CSV. Payment tools expose reconciliation logs and recovery suggestion/action endpoints. Treat these as privileged internal operations: API endpoint naming or UI gating alone does not demonstrate authorization, audit logging, idempotency or ledger correctness.

## Wiring and consistency findings

- Web combines `toApiUrl(...)`, raw `/api/...` paths, and direct fetches. This creates a configuration/proxy consistency risk; check backend mount prefixes and runtime config before assuming equivalent URLs.
- There are overlapping API clients: web Redux API plus RTK mobile `adminApi`, plus raw fetch. They can diverge in response transforms, caching/invalidation and status normalization.
- Mobile `getDeliveryPartners` transforms `currentLoad === 0` into available, while web route assignment checks backend `availability === 'available'`, `isActive`, user active, vehicle type AUTO/CAR, and active-route membership. These eligibility policies differ and need a canonical backend rule.
- Mobile admin route preview calls the cluster endpoint with hard-coded AUTO. Web preview sends a request from its page; vehicle choices/constraints require server review.
- Routes preview UI defaults include Google route distance and customer driving limits; these are not proof that backend uses these limits.
- Mobile route screens read the route list and derive detail/map locally by routeId. No dedicated detail endpoint is shown in these screens; web calls `/detail` endpoints. This is a parity and stale-data risk.
- Admin analytics and finance implementations have separate endpoints and client code; endpoint presence is not confirmation of metric definitions.
- UI-level `AuthGate` is defense-in-depth only. API authorization must be confirmed in backend routers/controllers.
- Web destructive order purge is surfaced in order management. The typed phrase is a frontend guard, not a security boundary; verify server-side authorization, confirmation enforcement, transactional behavior, backups and audit event.
- `AdminDashboard` menu destination `/admin/delivery-boys` is routed; route-level links and navigation affordances elsewhere should be cross-reconciled.
- Status vocabulary includes UI normalization and route states CREATED/ASSIGNED/IN_PROGRESS/COMPLETED. Full canonical transition authority is in backend state-machine audit.

## Error handling and failure coverage observed

Web pages commonly show toast errors and reset result arrays; route preview and route assignment show user-visible failure toasts. Admin dashboard has explicit 401/403 redirect behavior. Mobile RTK screens generally expose `ErrorState`/retry on query failures and alert/toast for mutation failures. Not confirmed from these UI inspections: retry policy beyond user-triggered refetch, idempotency keys, optimistic rollback, transaction compensation, stale-write handling, or simultaneous admin assignment protection.

## Requires backend/source reconciliation

- Verify every UI URL against actual mounted router, especially `dashboard-stats`, bulk products, order export/purge, route compute/assign/detail, support, finance and internal payment recovery.
- Verify server-side role/permission checks for every endpoint and resource ownership constraints.
- Verify route assignment concurrency protection and whether the web's candidate checks are repeated atomically server-side.
- Verify order transition guards and inventory/refund consequences for admin cancel, pack, confirm, purge.
- Verify upload validation, media storage, and cleanup behavior for product media.
- Verify finance formulas and export contents against ledger implementation.
- Confirm whether admin mobile route capability is intentionally narrower than web (support, bulk upload, notification analytics and recovery UI parity).
