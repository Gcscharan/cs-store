# Vyaparasetu Admin System Audit

**Audit date:** 2026-12-04  
**Scope:** Static, read-only inspection of the repository at `/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream`.  
**Runtime verification:** Not performed. No application server, external integration, production database, test suite, or build was run. Statements below are source-based findings, not live-environment confirmation.

## Executive summary

Vyaparasetu is a web and mobile commerce platform with a substantial admin surface. The web admin is implemented in React/Vite and the server in Express/TypeScript/Node. Admin functionality covers overview, catalog, users, order processing, delivery partner management, route assignment, analytics, payment/finance operations, notifications, support, settings, and profile/password. There is also a mobile admin flow in `apps/customer-app`.

The backend is not a clean single-store architecture: MongoDB/Mongoose is the active application data store for orders, products, payments, delivery, and most workflows; PostgreSQL is also present, with identity repositories and migrations. Redis, Socket.IO, Razorpay, Cloudinary, and Google Maps/Routes are integration dependencies. The codebase therefore has an active migration/dual-store concern that must be resolved or explicitly bounded before further feature work.

Important source-level issues:

1. `AdminDashboard.tsx` requests `GET /api/admin/dashboard-stats`, but the backend router shown in `backend/src/routes/admin.ts` registers `/dashboard-stats` under the `/api/admin` mount. This is connected. However the dashboard page itself renders its own menu, rather than a persistent admin layout/sidebar.
2. `/api/admin/dashboard` and `/api/admin/analytics` are each registered twice in `backend/src/routes/admin.ts`; analytics points to the same `getStats` handler as dashboard by design/comment, but duplicate registration is unnecessary and can complicate maintenance.
3. Product version history is an explicit stub: `GET /api/admin/products/:id/versions` returns an empty list.
4. `PUT /api/admin/settings` acknowledges store name/email/phone but does not persist them; the route comment says there is no settings collection. The UI may show a successful save without the values being durable.
5. The admin settings UI posts `{enabled: boolean}` to `/api/admin/tracking/killswitch`, but the mounted adminOps handler reads `body.mode` and calls a mode setter. This is a likely contract mismatch; the settings UI can report an incorrect local toggled state even if the server rejects or ignores the request.
6. Some admin-adjacent endpoints are mounted without admin role checks (notably general payment listing and coupon routes); assess intended access and enforce role scoping at the route/controller. Authenticated is not equivalent to admin-authorized.
7. The repository already had 17 modified/untracked working-tree paths when inspected. They were not changed by this audit. The report is the only new file.

## 1. Architecture

| Area | Finding | Evidence |
|---|---|---|
| Web frontend | React 19, TypeScript, Vite, React Router 6, Redux Toolkit/React Redux, RTK Query, Tailwind, Recharts, Socket.IO client | `frontend/package.json`, `frontend/src/App.tsx`, `frontend/src/store/index.ts` |
| Mobile frontend | React Native / Expo TypeScript customer app with admin screens and navigator | `apps/customer-app/package.json`, `apps/customer-app/src/navigation/AdminNavigator.tsx`, `apps/customer-app/src/screens/admin/` |
| Backend | Node.js, Express 4, TypeScript, Jest; routes are a mix of domain-organized and legacy top-level modules | `backend/package.json`, `backend/src/createApp.ts`, `backend/src/index.ts` |
| Main database | MongoDB via Mongoose 8. Orders, products, users, payments, delivery and operational records use Mongoose models | `backend/src/config/database.ts`, `backend/src/models/`, `backend/src/index.ts` |
| Secondary database | PostgreSQL via `pg`; SQL migrations and identity repository exist. Identity/auth reads are routed through `IdentityRepository`; `app_users` schema is defined in PostgreSQL migration 010. | `backend/src/postgres/identityRepository.ts`, `backend/src/postgres/migrations/010_identity.sql`, `backend/src/middleware/auth.ts` |
| Authentication | JWT bearer token; middleware loads identity and checks deleted/suspended state. Passwords use bcrypt. Refresh/logout/change-password endpoints exist. | `backend/src/middleware/auth.ts`, `backend/src/domains/identity/routes/auth.ts`, `backend/src/models/User.ts` |
| Authorization | `requireRole(["admin"])` on most admin routes; separate `requireOpsRole` for tracking operations. UI also checks route role via `AuthGate`. | `backend/src/middleware/auth.ts`, `frontend/src/App.tsx`, `frontend/src/components/AuthGate.tsx` (if named differently, route guard is imported in App) |
| State | Redux Toolkit slices for auth/cart/ui/admin; RTK Query API endpoints; some admin pages use local component state and direct `fetch`. | `frontend/src/store/`, admin page sources |
| Admin entry/routes | Web entry `/admin`; all web admin routes are individually declared in `frontend/src/App.tsx`. Mobile entry is `AdminNavigator`. | `frontend/src/App.tsx`, `apps/customer-app/src/navigation/AdminNavigator.tsx` |
| Client-server communication | `/api` Express router mounted in `createApp`; web uses `toApiUrl`, `authFetch`, RTK Query, and direct fetch; sockets used for live updates. | `backend/src/createApp.ts`, `frontend/src/config/runtime.ts`, `frontend/src/store/api.ts` |
| Integrations | Razorpay, Cloudinary, Redis/BullMQ, Socket.IO Redis adapter, Google Maps/Routes, Qdrant/embedding services, Sentry, push notifications | `backend/src/config/`, `backend/src/services/`, `backend/src/domains/` |
| Environment | `.env`-driven config; important names include `MONGODB_URI`, `JWT_SECRET`, `REDIS_URL`, Razorpay, Cloudinary, CORS and warehouse/delivery settings. This report intentionally contains no values. | `backend/src/config/validateEnv.ts`, `backend/src/config/env.ts`, `backend/src/index.ts` |

### Folder map

- `frontend/src/pages/`: web-facing public, customer, delivery, and admin pages.
- `frontend/src/admin/`: support inbox and finance/payment operations subfeatures.
- `frontend/src/store/`: Redux state and RTK Query API.
- `backend/src/routes/`: mounted legacy/admin/internal routers.
- `backend/src/controllers/`: legacy controller implementations, including `adminController.ts`.
- `backend/src/domains/`: newer domain-oriented controllers, services, models, routes and workflows (catalog, operations, orders, payments, finance, tracking, identity, delivery, communication, invoice, media).
- `backend/src/models/`: Mongoose models and indexes.
- `backend/src/postgres/`: PostgreSQL connection/repository/migrations and migration/reconciliation tooling.
- `apps/customer-app/src/screens/admin/`: mobile admin screens.

## 2. Admin module inventory

Status labels: **COMPLETE** means source has an end-to-end path for the core stated operations, not that production behavior was runtime-tested. **PARTIALLY IMPLEMENTED** means useful implementation exists with meaningful gaps. **UI ONLY**, **BACKEND ONLY**, **BROKEN**, **MISSING**, and **NOT VERIFIED** have their ordinary meanings. Database/integration columns describe code paths, not live credentials or deployed configuration.

| Module | Submodules | Frontend status | Backend status | Database status | Integration status | Overall |
|---|---|---|---|---|---|---|
| Dashboard | KPI cards, admin menu, overview | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Mongo aggregates/counts | Connected to API | PARTIALLY IMPLEMENTED |
| Products | List, create, edit, delete, bulk upload, publish, media | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Mongoose Product | Cloudinary/media + socket events | PARTIALLY IMPLEMENTED |
| Categories/subcategories | Product category enum/catalog category display | UI ONLY / catalog browsing | No dedicated admin CRUD router found | Category encoded as Product.category string/enum | None for admin category management | MISSING (management) |
| Brands | No admin module found | MISSING | MISSING | No brand model found | MISSING | MISSING |
| Inventory | Product stock, reserved stock, reservations, adjustment records, drift endpoint | PARTIALLY IMPLEMENTED (inventory not a standalone UI) | PARTIALLY IMPLEMENTED | Product, InventoryReservation, InventoryAdjustment | Tied to order/payment flow | PARTIALLY IMPLEMENTED |
| Orders | List, details, confirm, pack, cancel, return, export, purge, assignment, COD collection | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Order plus event/history and linked records | Delivery, payment, invoice | PARTIALLY IMPLEMENTED |
| Customers/users | List, search/filter, account deletion, conversion to delivery role | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | User Mongoose + PostgreSQL identity | Auth identity split | PARTIALLY IMPLEMENTED |
| Retailers/sellers | No verified admin module; public seller route is ComingSoon | MISSING | MISSING | No seller model identified | MISSING | MISSING |
| Suppliers | Candidate only; no module/model found | MISSING | MISSING | MISSING | MISSING | MISSING |
| Delivery personnel | List, approve/suspend, KYC review, route assignment | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | User/DeliveryBoy/Route/Order | Maps/Routes, socket/live tracking | PARTIALLY IMPLEMENTED |
| Delivery tracking/operations | Active routes/maps, incidents, risk, kill switch, on-call, escalations | PARTIALLY IMPLEMENTED; tracking admin pages and mobile screens exist | PARTIALLY IMPLEMENTED; broad admin APIs | Route, DeliveryBoy, Order, tracking event/snapshot models | Google route API, Redis, sockets | PARTIALLY IMPLEMENTED |
| Payments | Logs, recovery, reconciliation/verification internal operations | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Payment, PaymentIntent, ledger, reconciliation, refund models | Razorpay webhook + API | PARTIALLY IMPLEMENTED |
| Finance/credit/outstanding | Ledger revenue/refund/gateway reports; no customer credit ledger/admin credit module found | PARTIALLY IMPLEMENTED finance reports; credit MISSING | Reports/reconciliation APIs exist; credit MISSING | Ledger models for payments; no customer credit model found | Razorpay | PARTIALLY IMPLEMENTED (finance); MISSING (credit) |
| Returns/refunds | Admin return order transition; refund create/execute/query APIs | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | RefundRequest, LedgerEntry, Order | Razorpay/refund webhook reconciliation | PARTIALLY IMPLEMENTED |
| Offers/discounts | Coupon validation/public coupon discovery; no admin coupon-management page | MISSING admin UI | PARTIALLY IMPLEMENTED/public endpoints | Coupon model | No admin management integration | PARTIALLY IMPLEMENTED backend, MISSING admin |
| Notifications | Notification analytics, bulk notification jobs, delivery health | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Notification, audit, token, health, bulk-job models | Push providers/socket | PARTIALLY IMPLEMENTED |
| Sales analytics | Aggregated sales, status, payment, delivery, product metrics | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Aggregates over Mongo records | Connected; KPI mapping issue noted below | PARTIALLY IMPLEMENTED |
| Reports/exports | Order CSV, finance CSV, GST report | PARTIALLY IMPLEMENTED | PARTIALLY IMPLEMENTED | Orders, ledger and GST data | CSV generation | PARTIALLY IMPLEMENTED |
| Business settings | Store profile, warehouse/hubs, capacities, tracking switch | PARTIALLY IMPLEMENTED; settings page | PARTIALLY IMPLEMENTED; some environment-backed/read-only, one non-persistent write and kill-switch payload mismatch | No Settings collection | Env configuration | PARTIALLY IMPLEMENTED |
| Admin profile | View/change password and profile UI | PARTIALLY IMPLEMENTED | Profile GET and auth password route | User/identity | JWT | PARTIALLY IMPLEMENTED |
| Roles/permissions | Admin/customer/delivery roles; tracking ops roles | UI/route guard | Role middleware; no role-management CRUD | User role fields/Postgres identity | None | PARTIALLY IMPLEMENTED; no permission editor |
| Audit logs | Middleware attached to sensitive operations | No dedicated admin audit log browser found | Audit logging middleware/model | AuditLog | Internal only | PARTIALLY IMPLEMENTED |
| Support | Inbox, status updates, resolution note | Implemented page | List/resolve endpoints | SupportRequest | RTK Query | PARTIALLY IMPLEMENTED |
| Version history | Product change history display/API | UI route/controls may exist | Explicit empty response stub | ProductVersion model exists but endpoint does not use it | None | BROKEN/PARTIALLY IMPLEMENTED |

## 3. Detailed module analysis

### 3.1 Dashboard and analytics

- **Purpose/features:** Admin overview cards and navigation; sales analytics include date filters, orders by status, payment breakdown, top products, driver performance, recent orders and monthly totals.
- **Pages/routes:** `/admin` → `frontend/src/pages/AdminDashboard.tsx`; `/admin/analytics` → `AdminAnalyticsPage.tsx`; `/admin/notifications/analytics` → `AdminNotificationAnalyticsPage.tsx`.
- **API:** `GET /api/admin/dashboard-stats`, `/api/admin/stats`, `/api/admin/dashboard`, `/api/admin/analytics`, `/api/admin/notifications/analytics`.
- **Handlers:** `getDashboardStats`, `getStats`, `getNotificationAnalytics`; routes in `backend/src/routes/admin.ts`; stats controller in `backend/src/controllers/adminController.ts`.
- **Data:** Mongo counts/aggregates over Product, User, Order, DeliveryBoy and notification models.
- **Operations/business logic:** Query range defaults to current month for `getStats`; paid orders drive sales totals, while order status/payment metrics include all orders in range.
- **Gaps/issues:** Duplicate dashboard/analytics route registration. `AdminAnalyticsPage` maps `data.userStats?.totalUsers` although backend `userStats` is a role-grouped array; likely totalUsers is always zero. It maps `topProducts.length` to total product count, which is conceptually wrong. Dashboard cards show default zeros during loading/error. No global admin shell/navigation; menu is dashboard content.
- **Files:** `frontend/src/pages/AdminDashboard.tsx`, `frontend/src/pages/AdminAnalyticsPage.tsx`, `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`, `backend/src/controllers/adminController.ts`, `backend/src/routes/admin.ts`.

### 3.2 Products and inventory

- **Purpose/features:** Product CRUD, filters/search, media uploads, bulk import, draft/publish, stock fields, delete. There are mobile create/edit and version screens.
- **Pages/routes:** `/admin/products`, `/admin/products/new`; mobile `AdminProductsScreen`, `AdminCreateProductScreen`, `AdminEditProductScreen`, `AdminProductVersionHistoryScreen`.
- **API:** `GET/POST /api/admin/products`; `PUT/PATCH/DELETE /api/admin/products/:id`; `POST /api/admin/products/:id/publish`; `POST /api/admin/products/bulk`; `GET /api/admin/products/:id/versions`; media endpoints under `/api/admin/upload/video`, `/api/uploads`, `/api/media`.
- **Handlers:** `getAdminProducts`, `createProduct`, `updateProduct`, `deleteProduct`, plus inline route handlers in `backend/src/routes/admin.ts`.
- **Models:** `Product`, `ProductVersion`, `InventoryReservation`, `InventoryAdjustment`, `LowStockNotification`.
- **Business logic:** Product schema validates category against a fixed enum, nonnegative price/stock, `pricePerUnit <= price`, GST bounds, required name/description/category/weight fields. Inventory reservation service atomically checks `stock - reservedStock`, adds reservation and increments `reservedStock`; cancellation/return adjustment support exists elsewhere.
- **Gaps/issues:** Bulk endpoint creates products with empty images and `isActive:true`, does not preserve all richer fields, and its required checks differ from Product schema requirements. Inline admin create path catches all database/schema failures as 500. Patch path uses a separate implementation and may omit schema validators. Version history API returns empty despite ProductVersion model. Category/brand taxonomy management absent. Stock adjustment audit is not exposed in a dedicated page. `AdminProductsPage` accepts images in multiple shapes, requiring response shape consistency.
- **Files:** `frontend/src/pages/AdminProductsPage.tsx`, `frontend/src/pages/Admin/ProductCreatePage.tsx`, mobile admin product screens, `backend/src/models/Product.ts`, `backend/src/models/ProductVersion.ts`, `backend/src/routes/admin.ts`, `backend/src/domains/catalog/controllers/productController.ts`, `backend/src/domains/orders/services/inventoryReservationService.ts`.

### 3.3 Customers/users

- **Features/pages:** `/admin/users`; listing, client-side search/role filters, user deletion; route can convert a user to delivery role.
- **API:** `GET /api/admin/users`, `DELETE /api/admin/users/:id`, `PUT /api/admin/users/:id/make-delivery`.
- **Handler/model:** `getUsers` and `UserAccountService.deleteAccount`; `User` in Mongo and identity lookup/repository in PostgreSQL.
- **Gaps:** No dedicated profile-edit, account suspension/restore administration, customer segmentation or credit/outstanding balance tools found. Split identity persistence means verify user deletion and role updates synchronize both stores and references.
- **Files:** `frontend/src/pages/AdminUsersPage.tsx`, `backend/src/routes/admin.ts`, `backend/src/controllers/adminController.ts`, `backend/src/domains/user/services/UserAccountService.ts`, `backend/src/models/User.ts`, `backend/src/postgres/identityRepository.ts`.

### 3.4 Orders, delivery assignment and fulfillment

- **Features/pages:** `/admin/orders`, `/admin/orders/:orderId`; confirm, pack, cancel, return, assign/unassign, export, purge, COD collection and attempt lookup. Route planner pages for route computation, recent routes, details and maps.
- **APIs:** `GET /api/admin/orders`; `POST /api/admin/orders/:id/confirm`; `POST /api/admin/orders/:id/pack`; `POST /api/admin/orders/:id/return`; `PATCH /api/admin/orders/:orderId/assign`; `POST /api/admin/orders/:orderId/assign-admin`; `GET /api/admin/orders/:orderId/attempt`; `GET /api/admin/orders/:orderId/cod-collection`; `GET /api/admin/orders/export`; `POST /api/admin/orders/purge`; route endpoints below.
- **Handlers/services:** `getAdminOrders`, `exportOrders`, `purgeOrders`, assignment controllers, `orderStateService.transition`, route computation/assignment controller functions.
- **Model/data:** Order embeds items, address, payment states, status history, delivery proof, assignments and invoice-related data. It references User, Product, DeliveryBoy. Separate Route, OrderEvent and delivery-attempt models also exist.
- **Business logic:** Admin order list derives `allowedActions` by order status. Confirm/pack/return use `orderStateService` transition validation. Delivery assignment has dedicated controller/services and route planning. Order cancellation is exposed through customer order route `PUT /api/orders/:id/cancel`; the admin page calls that endpoint.
- **Gaps/issues:** Admin page cancel call goes to `/api/orders/:id/cancel` and depends on controller correctly permitting admin while enforcing ownership for non-admin. Order response schemas/status casing are legacy-compatible and need contract validation. Purge is destructive and should be operationally constrained. Route computation integrates external maps; behavior when unavailable needs UI handling. No live end-to-end verification performed.
- **Files:** `frontend/src/pages/AdminOrdersPage.tsx`, `AdminOrderDetailsPage.tsx`, `AdminRoutesPage.tsx`, `AdminRoutesPreviewPage.tsx`, `AdminRouteDetailPage.tsx`, `AdminRouteMapPage.tsx`, `backend/src/routes/admin.ts`, `backend/src/routes/orders.ts`, `backend/src/controllers/adminController.ts`, `backend/src/domains/operations/controllers/orderController.ts`, `backend/src/domains/orders/services/orderStateService.ts`, `backend/src/services/cvrpRouteAssignmentService.ts`.

### 3.5 Delivery personnel and tracking

- **Features/pages:** `/admin/delivery-boys`, route planner/map/detail/history; delivery partner approve/suspend and KYC review. Admin tracking operational endpoints include overview/active/risk/incidents/orders/riders/kill switch; learning, escalation and on-call APIs also exist.
- **APIs:** `GET /api/admin/delivery-boys`, `/delivery-boys-list`, `/delivery-partners/available`; `PUT /api/admin/delivery-boys/:id/approve|suspend`; `POST /api/admin/delivery-boys/:deliveryBoyId/kyc/review`; `POST /api/admin/routes/compute|assign`; `GET /api/admin/routes`, `/routes/recent`, `/routes/:routeId/detail|status`; `POST /api/admin/routes/:routeId/assign`; `/api/admin/tracking/*` mounted routers; `/api/admin/ops/tracking/killswitch` is a separate operations endpoint.
- **Data/services:** DeliveryBoy/User, Order, Route, KYC, live location cache, route optimization and socket data.
- **Gaps/issues:** `delivery-boys-list`, `/delivery-boys`, and available endpoint reuse the same listing controller; semantics may not be distinct. Settings kill-switch payload uses boolean `enabled`, while adminOps reads a `mode` string. Ops-role authorization is present on tracking APIs; admin settings page uses admin role. No dedicated vendor/supplier management.
- **Files:** `frontend/src/pages/AdminDeliveryBoysPage.tsx`, route pages, `backend/src/routes/admin.ts`, `backend/src/routes/adminTracking*.ts`, `backend/src/routes/adminOps.ts`, `backend/src/models/DeliveryBoy.ts`, `backend/src/models/Route.ts`, delivery/tracking services.

### 3.6 Payments, finance, refunds

- **Features/pages:** `/admin/payments`, `/admin/finance`, `/admin/ops/finance`, `/admin/ops/payments/recovery`; ledger, reconciliation, payment recovery, gateway performance, GST reports and refund initiation/execute/query.
- **APIs:** `/api/payment/*` (legacy payment router); `/api/payment-intents/*`; `/api/payment-status/:orderId`; `/api/payments/verify/:orderId`, `/metrics`, `/metrics/reset`; `/api/internal/payments/*`; `/api/internal/finance/{health,revenue-ledger,refund-ledger,net-revenue,gateway-performance}` and `.csv`; `/api/internal/refunds`, `/refunds/execute`, `/refunds/:orderId`; `/api/admin/gst-report`.
- **Models/services:** Payment, PaymentIntent, LedgerEntry, RefundRequest, reconciliation runs/reports/audit, recovery audit; webhook processor and refund/reconciliation services.
- **Business logic:** Razorpay webhook has signature verification; payment finalization/ledger and recovery paths include idempotency-oriented services. Order payment model explicitly documents PAID must only be set by verified webhook.
- **Gaps/issues:** Legacy and newer payment APIs coexist. Several reporting/health/recovery endpoints are authenticated admin, while some payment routes only use `authenticateToken`, not `requireRole(["admin"])`; check whether frontend exposes those to ordinary customers. Admin frontend payment logs/recovery connectivity should be contract-verified. Credit/receivables are not evidenced by these payment ledgers.
- **Files:** `frontend/src/pages/AdminFinancePage.tsx`, `frontend/src/admin/ops/finance/FinanceReportsPage.tsx`, `frontend/src/admin/ops/payments/recovery/`, `backend/src/domains/finance/routes/paymentRoutes.ts`, `backend/src/domains/payments/routes/`, `backend/src/routes/internalFinanceReports.ts`, `internalRefunds.ts`, `backend/src/domains/payments/`.

### 3.7 Notifications, support, settings, profile, roles/audit

- **Notifications:** Analytics page and backend analytics controller; bulk notification job API; notification delivery/health/audit models. The bulk notification router is mounted under `/api/admin/notifications/bulk`, but its routes do not visibly include `authenticateToken`/admin role middleware in the router file, so this requires immediate access review.
- **Support:** `/admin/support` uses RTK Query. Admin list/resolve endpoints in `admin.ts` use admin auth; data stored in SupportRequest.
- **Settings:** Page `/admin/settings`; GET exposes environment-derived values and a few config fields; PUT is not durable. Warehouse/hubs/capacities described as environment-controlled. UI sends wrong kill-switch payload as noted above.
- **Profile:** `/admin-profile`; profile GET and `/api/auth/change-password`; password hash is excluded from default queries and uses bcrypt comparison. Verify profile save operations: no dedicated admin-profile update route was confirmed in this audit.
- **Roles/audit:** Roles limited to customer/admin/delivery plus operations roles; no role/permission management UI. `AuditLog` model and `auditLog` middleware exist, but no admin audit browser discovered.
- **Files:** `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`, `frontend/src/admin/support/SupportInboxPage.tsx`, `frontend/src/pages/AdminSettingsPage.tsx`, `frontend/src/pages/AdminProfilePage.tsx`, `backend/src/routes/admin.ts`, `backend/src/domains/communication/routes/`, `backend/src/models/SupportRequest.ts`, `backend/src/models/AuditLog.ts`.

## 4. Admin UI and navigation

### Web routes

| Frontend path | Page |
|---|---|
| `/admin` | AdminDashboard |
| `/admin/products` | AdminProductsPage |
| `/admin/products/new` | ProductCreatePage |
| `/admin/users` | AdminUsersPage |
| `/admin/orders` | AdminOrdersPage |
| `/admin/orders/:orderId` | AdminOrderDetailsPage |
| `/admin/routes` | AdminRoutesPage |
| `/admin/routes/recent` | AdminRecentRoutesPage |
| `/admin/routes/preview` | AdminRoutesPreviewPage |
| `/admin/routes/:routeId` | AdminRouteDetailPage |
| `/admin/routes/:routeId/map` | AdminRouteMapPage |
| `/admin/delivery-boys` | AdminDeliveryBoysPage |
| `/admin/analytics` | AdminAnalyticsPage |
| `/admin/notifications/analytics` | AdminNotificationAnalyticsPage |
| `/admin/finance` | AdminFinancePage |
| `/admin/payments` | PaymentLogs |
| `/admin/ops/payments/recovery` | PaymentsRecoveryPage |
| `/admin/ops/finance` | FinanceReportsPage |
| `/admin/support` | SupportInboxPage |
| `/admin/settings` | AdminSettingsPage |
| `/admin-profile` | AdminProfilePage (separate from `/admin` path family) |

Mobile counterparts exist in `apps/customer-app/src/screens/admin/` for dashboard, products, create/edit product, orders/details, delivery partners, routes, finance, payments, users, analytics, profile and settings.

### UI observations

- Admin pages are individually guarded via `AuthGate requireAuth requiredRole="admin"` in `frontend/src/App.tsx`.
- No dedicated persistent admin sidebar/header component surfaced; `AdminDashboard` has menu cards. Shared public `Layout` hides bottom navigation for `/admin` paths.
- Product, order, users and delivery lists implement local search/filter, loading/error states and modal flows. Order export, purge confirmation, accept/decline/pack and product bulk upload controls are present.
- Several pages use direct fetch while others use RTK Query/authFetch; token/error handling is inconsistent. Example: profile/finance use helper patterns; products/orders/users manage their own fetches.
- Empty states are present in some pages (support, products/orders); confirm coverage on every page before release.
- Responsive classes exist across pages; no runtime viewport/device audit was run, so mobile compatibility is not verified.
- Dashboard menu includes analytics/finance/payments/notification analytics plus core CRUD. Some “buttons” may work only against source routes and have not been clicked in runtime.
- `AdminSettingsPage` uses fixed fallback values when values are zero/missing, which can mask a configured zero or missing backend field.
- No evidence that core admin pages rely on mock fixtures was found in inspected components, but static inspection of the entire UI did not prove every displayed field is live.

## 5. Backend API audit

All below are mounted under `/api` in `backend/src/createApp.ts` unless noted. Authentication column: **A** = `authenticateToken`; **Admin** = A + `requireRole(["admin"])`; **Ops** = A + `requireOpsRole`; **Webhook** = signature verification; **Review** = inspect route/controller middleware. Frontend connection is source-observed for noted web pages; runtime success is not implied.

| Method | Endpoint | Purpose | Auth | Frontend connected | Status/source finding |
|---|---|---|---|---|---|
| GET | `/admin/dashboard-stats` | KPI counts/revenue | Admin | AdminDashboard | Connected |
| GET | `/admin/stats` | Analytics aggregates | Admin | Indirect/legacy | Connected backend |
| GET | `/admin/dashboard` | Stats alias | Admin (duplicate registration) | None confirmed | Duplicate |
| GET | `/admin/analytics` | Stats alias | Admin (duplicate registration) | AdminAnalyticsPage | Connected; analytics KPI mapping issue |
| GET | `/admin/profile` | Admin profile | Admin | AdminProfilePage likely | Partial |
| GET | `/admin/users` | User list | Admin | AdminUsersPage | Connected |
| DELETE | `/admin/users/:id` | Delete account | Admin | AdminUsersPage | Connected |
| PUT | `/admin/users/:id/make-delivery` | Change role | Admin | Not confirmed web UI | Backend only/partial |
| GET/POST/PUT/PATCH/DELETE | `/admin/products[/:id]` | Product list/create/update/delete | Admin | AdminProductsPage / ProductCreatePage | Connected; separate handler implementations |
| POST | `/admin/products/:id/publish` | Publish product | Admin | Not confirmed | Backend only |
| POST | `/admin/products/bulk` | Bulk product create | Admin | AdminProductsPage | Connected; limited fields/validation |
| GET | `/admin/products/:id/versions` | Version history | Admin | Mobile version UI may call | Stub: always empty |
| POST | `/admin/upload/video` | Admin video upload | Admin | Mobile product flow | Cloudinary integration |
| GET | `/admin/orders` | List orders | Admin | AdminOrdersPage, details | Connected |
| POST | `/admin/orders/:id/confirm` | Confirm order | Admin | AdminOrdersPage/details | Connected, state service |
| POST | `/admin/orders/:id/pack` | Mark packed | Admin | AdminOrdersPage/details | Connected, state service |
| POST | `/admin/orders/:id/return` | Mark returned | Admin | Not confirmed | Backend only/partial |
| PATCH | `/admin/orders/:orderId/assign` | Assign rider | Admin | Route/order flow | Connected or partial |
| POST | `/admin/orders/:orderId/assign-admin` | Admin-system assignment | Admin | Not confirmed | Backend only |
| GET | `/admin/orders/:orderId/attempt` | Order attempt detail | Admin | Not confirmed | Backend only |
| GET | `/admin/orders/:orderId/cod-collection` | COD collection | Admin | AdminOrderDetailsPage | Connected |
| GET | `/admin/orders/export` | CSV export | Admin | AdminOrdersPage | Connected |
| POST | `/admin/orders/purge` | Purge orders | Admin + audit | AdminOrdersPage | Connected; destructive operation |
| GET | `/admin/delivery-boys`, `/delivery-boys-list` | List delivery partners | Admin | DeliveryBoys/route pages | Same controller reused |
| GET | `/admin/delivery-partners/available` | Available partners | Admin | Not confirmed | Reuses general list controller |
| PUT | `/admin/delivery-boys/:id/approve` | Approve partner | Admin | AdminDeliveryBoysPage | Connected |
| PUT | `/admin/delivery-boys/:id/suspend` | Suspend partner | Admin | AdminDeliveryBoysPage | Connected |
| POST | `/admin/delivery-boys/:id/kyc/review` | Review KYC | Admin + audit | AdminDeliveryBoysPage | Connected |
| GET/POST | `/admin/support-requests[/:id/resolve]` | Support inbox/update | Admin (resolve audit) | SupportInboxPage via RTK Query | Connected |
| POST | `/admin/routes/compute`, `/routes/assign` | Compute/assign clusters | Admin + audit | RoutesPreviewPage | Connected |
| GET | `/admin/routes`, `/routes/recent`, `/routes/overview` | Route listings/overview | Admin + audit | Route pages | Connected |
| POST | `/admin/routes/:routeId/assign` | Assign route | Admin + audit | AdminRoutesPage | Connected |
| GET | `/admin/routes/:routeId/status`, `/detail` | Route details | Admin + audit | Route details/map pages | Connected |
| GET | `/admin/gst-report` | GST summary report | Admin | Not confirmed | Backend only/partial |
| GET/PUT | `/admin/settings` | Read settings / acknowledge profile fields | Admin (PUT audit) | AdminSettingsPage | PUT does not persist |
| GET | `/admin/notifications/analytics` | Delivery metrics | Admin | Notification analytics page | Connected |
| GET/POST | `/admin/ops/metrics`, `/tracking/killswitch`, `/outbox/failures`, `/reservations/stuck`, `/inventory/drift` | Ops health and consistency | Admin | Settings/ops partially | Killswitch UI contract mismatch; APIs backend present |
| GET/POST | `/admin/tracking/*` | Live tracking, incidents, risk, kill switch | Ops role | No matching web route verified | Backend-only admin operations surface |
| GET/POST | `/admin/tracking/learning/*`, `/oncall/*`, `/escalations/*` | Tracking learning and incident management | Ops viewer/admin | No matching web route verified | Backend-only |
| GET/POST | `/internal/finance/*` | Finance ledgers/CSV/health | Admin + audit | Admin finance pages | Connected |
| GET/POST | `/internal/refunds*` | Refund request/execute/query | Admin + audit | Payment/recovery UI uncertain | Backend present |
| POST/GET | `/internal/payments/*` | Reconciliation/recovery/verification | Admin in individual routes | Recovery UI | Connected/partially verified |
| GET/POST | `/payment/*` | Legacy payment create/verify/list/stats/callback | `authenticateToken` for most; webhook middleware for callback | Payment logs uncertain | Authorization scope concern: no admin role middleware on list/stats in route file |
| POST/GET | `/payment-intents/*`, `/payment-status/*`, `/payments/*` | New payment intent, verification and metrics | A; several metrics routes lack admin role | Customer and admin flows | Review authorization and duplicate legacy routes |
| POST | `/webhooks/razorpay/razorpay` | Razorpay callback (actual prefix composition depends router) | Webhook signature | No browser frontend | Signature path is mounted; confirm exact public URL from router composition |
| GET/POST | `/coupons/*` | Coupon discovery/validation | No auth visible in route file | Customer-facing | Public endpoints; no admin CRUD |
| POST/GET | `/admin/notifications/bulk/*` | Bulk notification create/status/cancel | No auth middleware visible in router | No admin UI confirmed | High-priority authorization review |

### Route gaps, duplication and contract observations

- `GET /admin/analytics` points to `getStats` and is duplicated; it is a functional alias but not a separate analytics handler.
- Product CRUD is split between domain controller and inline legacy route handlers, increasing behavioral drift risk.
- Web admin route requests largely have matching backend routes, with notable method/payload/status contract checks needed around settings and cancellation.
- Coupon backend has no admin management endpoints/UI. Category has no admin CRUD endpoints.
- Admin operations APIs exist beyond visible web pages; endpoint presence alone does not establish a usable admin workflow.
- Error response shape varies (`error`, `message`, nested response, CSV); clients parse inconsistently.
- Pagination exists in core list handlers, but pages sometimes filter client-side and have no server search. Verify large dataset behavior.

## 6. Database audit

### Principal admin business models

| Model | Key fields/relations and constraints | Admin/business use and concerns |
|---|---|---|
| `User` | name/contact, `passwordHash` (select false), role customer/admin/delivery, status, addresses, delivery profile, preferences; bcrypt compare method; sparse unique referral code | User and admin identity in legacy Mongo; identity reads also use PostgreSQL. Ensure writes and deletion remain consistent. |
| `Product` | name/description required, fixed category enum, price, pricePerUnit, MRP, GST, stock/reservedStock, active/sellable/status, media, SKU/tags, timestamps; indexed status/sellable/deletedAt | Has validations and soft deletion. SKU uniqueness/index behavior should be confirmed; no normalized category/brand relation. |
| `Order` | User ref, item array with Product refs and snapshots, idempotency/cart hash, amount/tax/GST, payment/order/delivery states, DeliveryBoy refs, assignment/status histories, address, delivery proof, invoice fields, timestamps | Rich workflow model; many optional/legacy duplicate field names (`qty`/`quantity`, `price`/`priceAtOrderTime`) create compatibility/data-quality concerns. |
| `Payment` | Order/User/Product refs/snapshots, gateway IDs, amount/currency/status/method/details | Payment gateway record; order/payment data also represented in PaymentIntent and ledger. Avoid treating a single record as canonical without workflow rules. |
| `PaymentIntent` | Gateway/order/payment ids, amount, state transition metadata | Payment workflow canonicalization; references Order. |
| `LedgerEntry` | Append-only financial event records and dedupe key (inspect schema for full fields) | Revenue/refund/reconciliation reporting. Prefer ledger-based reports to order totals for finance. |
| `RefundRequest` | Order/payment, amount/currency, status and gateway execution identifiers | Refund state and audit; webhook finalization expected. |
| `DeliveryBoy` | User relation/identity, active/availability, vehicle, location, KYC, earnings/order stats | Some fields overlap embedded User.deliveryProfile, risking divergent status. |
| `Route` | route ID, vehicle, geometry/stops/orders, distance/time/status/timestamps | Routing/assignment. Check reference integrity as assignments mutate orders and riders. |
| `InventoryReservation` | orderId/productId refs, qty, ACTIVE/COMMITTED/RELEASED/EXPIRED, expiry; unique `(orderId, productId)` and status/expiry indexes | Reservation idempotency/expiry handling; monitor against Product.reservedStock. |
| `InventoryAdjustment` | order ref, reason CANCELLED/RETURNED, RESTORE type, uniqueKey, item product refs/qty; unique key index | Exactly-once restore ledger-like record. |
| `ProductVersion` | product change history model exists | Admin API does not read it; version UI/API currently not verified end-to-end. |
| `SupportRequest` | user/order refs, role/category/subject/message/status, resolver/admin note, timestamps; status/user indexes | Inbox and resolution workflow. PII/content retention rules need business definition. |
| `AuditLog` | actor/action/entity metadata and timestamps; indexes on actor/action/entity/time | Middleware writes audit events; no admin viewer found. Ensure metadata redaction and retention. |
| `Coupon` | coupon definition/conditions (see `backend/src/models/Coupon.ts`) | Public validate/discovery exists; admin lifecycle absent. |
| Notification family | Notification, DeviceToken/UserDeviceToken, NotificationAudit, PushReceipt/Retry, BulkNotificationJob, NotificationHealthSnapshot | Delivery, analytics and token lifecycle; multiple models reflect complex async delivery. |
| Operations/payment supporting models | OrderEvent, OutboxEvent, ProcessedEvent, DeliveryAttempt, CodCollection, SettlementHistory, InvoiceCounter, reconciliation and recovery audit models | Idempotency, outbox, COD, invoice and recovery support. Inspect retention/index migration coverage before production operations. |

The model inventory is grounded in `backend/src/models/` and `backend/src/domains/payments/models/`; this report focuses on admin-related models rather than reproducing every field of every technical model. PostgreSQL migrations additionally define identity/address/OAuth/delivery identity tables, pin codes, preferences, media objects and migration staging/reconciliation tables. MongoDB remains required by backend startup (`MONGODB_URI` enforced in `backend/src/index.ts`), so PostgreSQL presence does not demonstrate a completed database migration.

### Data flow: product, order, stock, payment, delivery

1. Customer order builder reads cart/user/product data, validates serviceability and address, computes totals/tax, creates order/payment intent and reserves inventory within Mongo transaction paths.
2. `InventoryReservation` ties each product quantity to an order; `Product.reservedStock` is incremented only if `stock - reservedStock` is sufficient. Expiry/release/commit and drift checks are implemented in service/ops code.
3. Razorpay webhook verification drives payment finalization. `webhookProcessor` handles capture/refund event idempotency, transitions payment intent and coordinates inventory. It explicitly handles captured payment with unavailable stock by initiating refund rather than marking PAID.
4. Admin order state transitions use `orderStateService`; route/rider assignment links Order and DeliveryBoy and writes status/assignment history. Delivery app updates delivery states/proof.
5. Revenue reports use ledger models; dashboard analytics aggregate Order directly. These are different accounting views and should be reconciled.

Integrity concerns include Mongo/Postgres identity split; Order embeds snapshots while also referencing current Product; duplicate status/quantity/payment representations; possible product stock direct edits bypassing reservation accounting; and no documented DB-wide constraint enforcement outside Mongoose indexes/transactions.

## 7. End-to-end workflow traces

| Workflow | Source-traced implementation | Data/status changes | Gaps/failure points |
|---|---|---|---|
| Admin creates product | Product create page calls admin create endpoint; inline handler or catalog controller saves Product; media may use upload endpoints | Product draft/published, stock and media; socket event best effort | Different create paths and required schema fields; media and bulk behavior need integration test |
| Admin changes price/stock | Edit page uses PUT/PATCH; `updateProduct` or inline patch changes fields | Product price/stock; cache invalidation in controller path | Inline patch handler omits `runValidators`; direct stock edit can conflict with reservations if reservedStock not reconciled |
| Customer places order | `/api/orders` → operations `createOrder` → `createOrderFromCart` | Order, PaymentIntent, inventory reservation, events/outbox; idempotency key/cart hash | Requires valid user/default address/serviceability and DB transaction support; external payment initiation can fail mid-flow |
| Admin receives/processes order | Admin list reads Order; confirm/pack call admin state transitions | Order status + history and timestamps | No source evidence of push/in-app admin order queue notification as required workflow; do not infer from general notification service |
| Inventory update | Reservation service increments reservedStock; commit/release/adjustment services handle terminal outcomes | Product stock/reservedStock, InventoryReservation, InventoryAdjustment | Admin UI lacks full inventory adjustment ledger; manual stock changes must preserve invariants |
| Assign delivery | Admin route planner computes CVRP clusters, assigns routes/riders or direct order assignment | Route, Order rider refs/status/history, DeliveryBoy availability | External routing unavailable path and concurrent assignment need live tests; assignments have multiple endpoints |
| Delivery status | Delivery controllers/services and delivery app update lifecycle, socket/tracking projection emits updates | Order status/timeline/proof, location, earning | Admin UI's realtime completeness is not proven; route/assignment and order status enums need cross-client contract checks |
| Payment recorded | Razorpay intent + signature-verified webhook processor; internal ledger and reconciliation | PaymentIntent transition, Order paymentStatus, LedgerEntry | Legacy payment routes coexist; never treat client callback as trusted payment evidence |
| Complete order | Delivery lifecycle transitions to delivered with proof; COD collection/earnings paths exist | Order terminal status, proof/payment collection, delivery earnings | COD capture and delivered transition order should be verified for atomicity and retries |
| Cancel order | Admin page calls `/api/orders/:id/cancel`; controller/state service plus inventory release/restore logic | Order CANCELLED, history, reservation release/adjustment | Ownership/admin checks and payment-refund branch need explicit tests for admin path |
| Return/refund | Admin route transitions order to RETURNED; refund endpoints create/execute refund, webhook/reconciliation records ledger | Order status, RefundRequest, gateway refund and ledger entry | UI link from order detail to return/refund not confirmed; return and refund may be distinct operations |
| Sales analytics | `getStats` aggregates paid orders; finance reports query ledger | No writes; reads Order/Ledger | Analytics UI assumes incorrect data shape for totalUsers and product count; dashboard total revenue aggregates paid order totals, not ledger net revenue |

## 8. Security and reliability audit

Severity is based on potential impact visible in code, not exploit verification.

| Severity | Finding | Evidence / action |
|---|---|---|
| HIGH | Bulk notification routes appear unauthenticated at router level | `backend/src/domains/communication/routes/bulkNotifications.ts` exports POST/GET/cancel without auth middleware, mounted as `/api/admin/notifications/bulk`. Confirm controller authorization; otherwise protect all endpoints. |
| HIGH | Payment read/metrics routes use authentication without admin role in legacy finance router | `backend/src/domains/finance/routes/paymentRoutes.ts`; review whether payment listings/stats disclose cross-user financial/PII data to ordinary users. |
| HIGH | Coupon endpoints appear unauthenticated | `backend/src/routes/coupons.ts`; public validation may be intentional, but ensure no admin mutation or sensitive data exposure. |
| HIGH | Admin settings kill-switch UI/server payload mismatch | UI sends boolean `enabled`; adminOps reads `mode`. Operational control may fail or misrepresent state. |
| MEDIUM | Settings PUT returns success without persistence | `backend/src/routes/admin.ts`; user can believe changes were saved when only echoed. |
| MEDIUM | Duplicate `/admin/dashboard` and `/admin/analytics` routes | `backend/src/routes/admin.ts`; redundant registrations and possible audit middleware differences. |
| MEDIUM | Analytics front end derives incorrect KPI fields | `AdminAnalyticsPage.tsx`; total users and total products can be inaccurate even when API responds. |
| MEDIUM | Product patch path does not request Mongoose validators | Inline PATCH in `backend/src/routes/admin.ts`; validation behavior differs from controller PUT. |
| MEDIUM | Split Mongo/Postgres identity creates synchronization and authorization consistency risk | `authenticateToken` reads identity through PostgreSQL repository, while business models/admin CRUD use Mongo. Verify role/deletion/suspension convergence. |
| MEDIUM | Multiple payment architectures/routes coexist | Legacy `/payment` and newer payment-intent/payments domains; enforce a single canonical finalizer and no broad auth-only admin data route. |
| LOW/MEDIUM | Product version-history endpoint is a stub despite model | Empty response loses audit capability and can mislead UI. |
| LOW/MEDIUM | No admin role/permission management or audit log browser found | Operational access and audit review rely on implementation-level controls. |

Positive controls observed: JWT verification, token blacklist attempt through Redis, user deleted/suspended checks, role middleware on most admin endpoints, password hash excluded by default and bcrypt compare, rate limiting/security middleware, input sanitization, signed Razorpay webhook verification, idempotency and transaction-oriented order/payment/inventory services, audit middleware on selected high-impact admin routes, and debug routes conditionally excluded in production.

Session expiration/refresh is implemented in auth routes, but web/mobile refresh behavior and token storage safety were not fully audited. Web token data is stored in local storage, which increases impact of XSS; no XSS exploit was tested. A full security review should inspect all route middleware and response projections, not only admin.ts.

## 9. Tests and verification

### Test assets found

- Backend Jest unit/integration/security/property/chaos/load suites and route wiring/integration tests exist.
- Admin-related tests include `backend/tests/integration/adminRoutes.cvrpRoutes.test.ts`, `adminOrderApiCompatibilityFinal.test.ts`, admin tracking integration tests, `backend/tests/property/adminProducts*.test.ts`, `frontend/src/test/logic/AdminProductsPage.integration.test.ts`, and `frontend/tests/e2e/auth-flow.spec.ts`.
- Build scripts include backend TypeScript compilation plus CI static checks around payment finalization/idempotency/webhook safety; frontend build includes TypeScript and translation/polling checks.
- Backend `test:e2e` script is explicitly a TODO placeholder. Frontend Playwright infrastructure exists.

### Verification limits and apparent test gaps

- No test, build, typecheck, live API call, browser walkthrough or database operation was executed for this audit. Therefore there are no runtime-verified claims.
- Coverage is not calculated here; existence of tests does not prove recent passing status or adequate admin coverage.
- Major missing verification candidates: admin CRUD/authorization contract tests for every route; settings persistence and kill-switch contract; bulk notification authorization; order cancel/return/refund admin end-to-end; stock adjustment/reservation race tests through API; migration consistency between Postgres identity and Mongo business data; responsive browser coverage of every admin page; finance ledger-vs-order reconciliation.
- Existing working tree had 17 modified/untracked paths prior to report creation. Those changes are unreviewed and may affect source behavior or the user's ongoing work.

## 10. Consolidated completion report

### A. Existing modules

See the inventory matrix above. Confirmed core modules: dashboard, products, users, orders, delivery partner/KYC, route assignment/tracking, payments/finance/recovery/refunds, analytics, notifications, support, settings and profile. Candidate modules not found: supplier management, retailer/seller management, customer credit/outstanding, brand admin, category/subcategory admin, admin role editor and dedicated audit log viewer.

### B. Fully working features (source-backed, not runtime verified)

No feature is labeled **verified working end-to-end at runtime** because no app or test was run. Source shows coherent implementations for JWT/role-protected admin routes, product list/create/update/delete paths, paginated admin order listing, confirm/pack state transitions, delivery approval/KYC routes, route compute/assignment, signed payment webhook processing, inventory reservation services, finance ledger reports and support request resolution. These should be called implemented in code, pending runtime verification.

### C. Partially implemented

- Analytics has real Mongo aggregates, but UI KPI mappings are inconsistent.
- Catalog CRUD exists but category/brand administration, validation consistency and version history are incomplete.
- Orders have lifecycle/assignment/export/purge endpoints, but front-to-back cancellation/return/refund and operational notifications need verification.
- Delivery management is broad, but some list endpoints alias the same handler and routing is externally dependent.
- Finance/reconciliation/refund backend is substantial, but legacy/new payment paths coexist and the actual admin UI coverage is uneven.
- Settings combines environment-derived values with one nonpersistent save and a kill-switch contract mismatch.
- Notification analytics is connected; bulk notification endpoint access control/UI integration needs confirmation.
- Audit records exist without a discoverable admin browser; roles exist without permissions administration.

### D. Missing features

**Essential for currently represented workflows:** persistent business settings (or explicitly read-only UI), admin authorization on every admin/financial/notification route, consistent product validation and inventory-safe stock adjustment, a working version-history API, correct analytics field mapping, reliable order cancel/return/refund workflow and evidence, admin-facing order alerting/queue, unified payment API ownership, accessible audit log review, integration tests for core workflows.

**Optional/business-dependent:** suppliers, retailer/seller onboarding, customer credit/outstanding, brand taxonomy, category/subcategory CRUD, role/permission editor, advanced exports and configurable dashboards. These should not be built until the owner confirms they are business requirements.

### E. Critical bugs and blockers

1. Potentially unauthenticated bulk-notification management endpoints.
2. Payment listing/metrics endpoints are only authenticated, not obviously admin-restricted.
3. Admin settings kill-switch payload incompatibility.
4. Settings save is a no-op from a persistence perspective.
5. Analytics UI metrics do not match backend `userStats` shape and use top-product count as total products.
6. Admin payment and business data crosses Mongo/Postgres identity boundary; consistency is a release risk until written and tested.
7. Product version endpoint returns an empty stub.

The above should be treated as candidates requiring confirmation/fix; severity is not an assertion of a live exploit or user-visible incident.

### F. Module dependencies

```mermaid
flowchart TD
  Auth[Identity and authorization] --> Admin[All admin pages and APIs]
  Catalog[Products and taxonomy] --> Inventory[Stock and reservations]
  Inventory --> Checkout[Order creation]
  Checkout --> Payments[Payment intent and ledger]
  Checkout --> Orders[Order lifecycle]
  Payments --> Orders
  Orders --> Delivery[Route and delivery assignment]
  Delivery --> Tracking[Tracking, proof and completion]
  Orders --> Returns[Cancel, return and refund]
  Payments --> Returns
  Orders --> Analytics[Sales and operations analytics]
  Payments --> Finance[Finance reports and reconciliation]
  Notifications[Notifications and support] --> Admin
  Audit[Audit log] --> Admin
```

Recommended prerequisite order: settle auth/access rules and data-store ownership; standardize catalog/inventory contracts; validate order/payment lifecycle and transaction invariants; complete delivery and returns/refunds; correct finance/analytics projections; then finish admin UI navigation, settings, audit and reports.

### G. Recommended development roadmap

| Phase | Modules / work | Likely files | Acceptance criteria |
|---|---|---|---|
| 0. Baseline and contract inventory | Record current clean/dirty source state; enumerate mounted routes and intended roles; decide Mongo/Postgres ownership and canonical payment endpoints | `createApp.ts`, `routes/admin.ts`, identity/postgres modules, payment routers | Every admin route has owner, method, auth rule, response schema and frontend consumer documented; no secrets copied |
| 1. Access and operational safety | Review bulk notification/payment/coupon access; align kill-switch contract; normalize errors and audit all sensitive admin operations | `bulkNotifications.ts`, finance/payment routes, `AdminSettingsPage.tsx`, `adminOps.ts`, auth middleware | Anonymous/customer test requests are denied where required; UI and server share mode contract; mutations audited |
| 2. Catalog and inventory integrity | Unify product create/update paths, validators, category strategy, version history, stock adjustments | `admin.ts`, catalog controllers, `Product.ts`, `ProductVersion.ts`, inventory services, product pages | CRUD and bulk create validate same schema; version API returns history; stock changes reconcile reservations and audit adjustments |
| 3. Order/payment lifecycle | E2E create→reserve→pay→confirm/pack→assign→deliver and cancel/return/refund, idempotency/races | orderBuilder, `orderStateService`, payment webhook/finalizer/refunds, admin order pages/routes | State graph and permitted actors documented; retries do not double charge, deduct or refund; all status and ledger records reconcile |
| 4. Delivery operations | Resolve route endpoint aliases, validate assignment capacities/availability, tracking/kill-switch UX and failure states | admin tracking/routes, delivery services, route pages/mobile admin | Assignments are race-safe; route preview and Google fallback status clear; live tracking and delivery proof verified on web/mobile |
| 5. Finance and analytics | Correct KPI mapping, standardize ledger as finance source, reconciliation health, exports and payment logs role rules | AdminAnalyticsPage, AdminFinancePage, finance controllers/reports | UI totals reconcile against backend fixtures and ledger; CSV totals/filters match screen; finance access restricted |
| 6. Admin UX and remaining requirements | Shared admin shell/navigation, responsive validation, durable settings, audit browser, business-approved category/credit/supplier scope | frontend admin pages, settings API/models, audit endpoints | All routes reachable, responsive and accessible; settings persist or show read-only; audit searchable; only approved modules added |
| 7. Release verification | Unit/integration/e2e/security tests, migration validation, deployment/config and rollback checks | existing backend/frontend test suites and CI | Builds pass; admin API contract suite, browser workflow suite and security route matrix pass; production readiness signoff documented |

### H. Evidence-based completion estimates

These are approximate source-coverage estimates, not measured production readiness. Estimate method: fraction of core admin capabilities with a visible frontend route, mounted backend route, and data/service implementation, discounted for known stubs/contract gaps and lack of runtime evidence.

| Dimension | Estimate | Basis |
|---|---:|---|
| Admin frontend | 70% | Broad route and page coverage, but inconsistent layout/navigation, partial settings/analytics/payment workflows and no runtime/device validation |
| Admin backend | 75% | Numerous mounted admin/ops controllers and services; gaps in taxonomy, credit, permissions, audit browser and some incomplete/duplicate endpoints |
| Database integration | 65% | Rich Mongo models and PostgreSQL identity/migration work; dual-store ownership/synchronization remains unclear |
| Business logic | 70% | Detailed order, inventory, payment, delivery, refund services exist; workflows span legacy/new paths and lack end-to-end verification |
| Security | 60% | Strong controls in many paths, but route-level auth concerns, mixed roles, local-storage token model and incomplete route-wide verification lower confidence |
| Testing | 60% | Large test infrastructure and domain tests exist, but current pass status/coverage unknown; backend e2e is a placeholder and this audit ran nothing |
| Overall admin system | **68%** | Weighted qualitative midpoint across implementation breadth, data consistency, security and verification; uncertainty remains high until tests/runtime audit |

### I. Business owner decisions required

1. Is Vyaparasetu intentionally single-seller, or should suppliers/retailers/sellers be managed as first-class entities?
2. Are customer credit accounts or outstanding balances part of the actual business model? If yes, what are limits, settlement rules, interest/fees and collections workflows?
3. Who may approve products, modify live prices/stock, process refunds, purge orders and control tracking kill switches? Are distinct admin roles required?
4. Should warehouse/hub/payment settings be editable in-app, or are they intentionally environment-managed/read-only?
5. What are the canonical order/payment/refund status transitions and customer-facing cancellation/return eligibility rules?
6. Should admin finance figures use order totals, captured payment ledger, settlement net of fees, or a specified accounting definition? Which timezone/cutoff applies?
7. What notification channels and order-receipt SLAs are expected for admins?
8. What audit-log retention, export and reviewer access are required?
9. Are brand/category/subcategory management requirements, or is the current fixed category enum intentional?
10. Which web/mobile admin surface is authoritative, and must both expose the same operations?

## Appendix: key source paths

- Web routing: `frontend/src/App.tsx`
- Admin dashboard and pages: `frontend/src/pages/AdminDashboard.tsx`, `AdminProductsPage.tsx`, `AdminOrdersPage.tsx`, `AdminOrderDetailsPage.tsx`, `AdminUsersPage.tsx`, `AdminDeliveryBoysPage.tsx`, `AdminRoutesPage.tsx`, `AdminRoutesPreviewPage.tsx`, `AdminAnalyticsPage.tsx`, `AdminNotificationAnalyticsPage.tsx`, `AdminFinancePage.tsx`, `AdminSettingsPage.tsx`, `AdminProfilePage.tsx`
- Admin auxiliary pages: `frontend/src/admin/support/SupportInboxPage.tsx`, `frontend/src/admin/ops/finance/FinanceReportsPage.tsx`, `frontend/src/admin/ops/payments/recovery/`
- Mobile admin: `apps/customer-app/src/navigation/AdminNavigator.tsx`, `apps/customer-app/src/screens/admin/`
- API assembly: `backend/src/createApp.ts`
- Admin routes/controllers: `backend/src/routes/admin.ts`, `backend/src/routes/adminOps.ts`, `backend/src/controllers/adminController.ts`
- Auth/security: `backend/src/middleware/auth.ts`, `backend/src/middleware/auditLog.ts`, `backend/src/domains/identity/routes/auth.ts`
- Models: `backend/src/models/` and `backend/src/domains/payments/models/`
- Core workflows: `backend/src/domains/operations/services/orderBuilder.ts`, `backend/src/domains/orders/services/orderStateService.ts`, `inventoryReservationService.ts`, `backend/src/domains/payments/services/webhookProcessor.ts`, `backend/src/domains/payments/refunds/refundService.ts`
- Data transition: `backend/src/postgres/identityRepository.ts`, `backend/src/postgres/migrations/`

---

This document is a source-based discovery report for completing the existing project module by module. It does not authorize or describe a rebuild, and no implementation changes were made as part of the audit.
