# Admin API authorization, controller behavior, and operations audit

**Scope:** Static review of the mounted main admin router, selected admin controllers, authentication/role middleware, audit logging, and admin operations endpoints. No API calls, database runtime, or test suite execution. This is an independent bounded audit; it does not cover every mounted `/admin/*` sub-router or every controller line.

## Mount and authorization model

`backend/src/createApp.ts:193-198,284-303` loads the main admin router and separate `/admin/ops`, `/admin/tracking`, tracking-learning, on-call, escalation, queue, experiment, and bulk-notification routers. The main router is mounted at `/api/admin` (`:284`). The top-level `/admin` mount itself does not install authentication; the routes in `backend/src/routes/admin.ts` attach `authenticateToken` and `requireRole(["admin"])` individually. In the reviewed main-router registrations, every active route has both guards. Thus main-admin access is role `admin`, not an operations sub-role. Separate operational routers have their own role policy and need separate ledgers.

`authenticateToken` verifies a bearer JWT, validates a 24-hex `userId`, reloads identity from PostgreSQL, denies deleted/suspended accounts, and attaches fresh DB role to the request (`backend/src/middleware/auth.ts:65-153`). The JWT role claim is not the effective authorization source. If Redis blacklist lookup fails, authentication continues to JWT verification (`:89-99`), so revocation enforcement is degraded during Redis failure. `requireRole` normalizes target and user roles to lower case and returns 401 without an attached user or 403 on role mismatch (`:155-199`).

Some controllers repeat role checks after the router guard (`adminController.ts:594-607,624-637,674-687,726-739,802-815,982-997,1058-1067`). These provide defense in depth but the rest rely on route middleware. Resource ownership is generally not the decision for admin CRUD because admin routes expose broad operational access. Parameter ID validation is uneven and often left to Mongoose casting/error behavior.

## Main admin route map

The mounted router (`backend/src/routes/admin.ts`) includes:

- Settings/profile and video upload: `GET/PUT /settings`, `POST /upload/video` (`:54-154`).
- Dashboard/users/products: `/stats`, `/dashboard`, `/analytics`, `/dashboard-stats`, `/profile`, `/users`, user delete/promote, and product list/create/update/patch/delete/publish/bulk/version (`:156-406`).
- Orders/finance: order list, attempt/COD record, assign-admin, assign partner, GST report, support inbox/resolve, purge, export (`:408-522,589-662`).
- Delivery and routes: partner list/approve/suspend/KYC, route compute/assign/list/status/detail/recent/overview (`:452-587`).
- Order transitions: confirm, pack, return (`:589-654`).

All these active registrations carry `authenticateToken` and `requireRole(["admin"])`; selected sensitive mutations additionally use `auditLog`. The audit middleware is best effort: persistence errors are logged and `next()` still runs (`backend/src/middleware/auditLog.ts:69-109`), so it does not fail closed.

## Findings: route wiring and permissions

1. **Duplicate dashboard and analytics registrations.** `GET /dashboard` and `GET /analytics` are each registered twice (`backend/src/routes/admin.ts:158-161`). The first definitions include `auditLog`; the later definitions do not. The first handler ends the request through `getStats`, so later same-method/path registrations are effectively shadowed for normal completion. Keep route identity and audit coverage reconciled.
2. **“Available partners” aliases do not impose availability.** `/delivery-partners/available` and `/delivery-boys-list` both reuse `getAdminDeliveryBoys` (`admin.ts:467-476`). That handler filters only `status=active|inactive` into `isActive`; it computes active order load but does not filter returned rows to `availability === available` (`adminController.ts:817-837,854-905`). The URL name therefore overstates the filter.
3. **Dashboard/analytics are aliases, not distinct analytics services.** `/stats`, `/dashboard`, and `/analytics` all route to `getStats` (`admin.ts:157-161`). `getStats` makes parallel Mongo aggregations for paid sales, monthly sales, statuses, payment statuses, delivery counts/earnings, users, top products, and recent orders (`adminController.ts:27-198`). `from` and `to` are parsed into dates without validity/order checks; invalid ranges can fail the aggregation and return 500 (`:29-50,199-202`). `period` falls back to a rolling 30 days for unrecognized values.
4. **Router-wide audit logging is selective.** Route mutations such as confirmation, pack, return, product creation/patch/publish/bulk, partner approval/suspension, settings PUT, and support resolve do not consistently include `auditLog`, even though neighboring actions do. Every route’s middleware sequence is visible in `admin.ts`; auditing should not be inferred from `requireRole`.
5. **KYC review is admin-only at the router and validates decision/rejection reason.** It writes status, reviewer ID, timestamp and reason to DeliveryBoy KYC (`backend/src/controllers/deliveryKycController.ts:217-251`). It does not itself update the separate `User.status` or `DeliveryBoy.isActive` fields in this function; coordinated approval is a separate action.

## Findings: settings and product mutations

- `GET /settings` returns warehouse/hub/capacity settings from environment/config and a hardcoded `killswitchEnabled: false`; it also returns the public Razorpay key ID and a boolean configured value, not the secret (`backend/src/routes/admin.ts:54-85`). The kill-switch field is not dynamically read here.
- `PUT /settings` accepts store name/email/phone, logs which values were supplied, and returns them under `applied`; the code states no Settings collection exists and does not persist the fields (`admin.ts:93-123`). Success is therefore acknowledgement-only.
- The JSON product `POST /products` directly builds/saves a Mongo product. Required checks are presence of name/price/category/stock; images are transformed from provided URLs; status controls `isActive`/`isSellable`; it does not visibly reuse the domain product controller (`admin.ts:203-255`). Numeric parsing and validation rely partly on model validation.
- `PATCH /products/:id` casts supplied fields and calls `findByIdAndUpdate(...,{new:true})` without visible `runValidators:true` (`admin.ts:264-313`). Contrast `PUT /products/:id`, which requires several fields, checks `pricePerUnit <= price`, and sets `runValidators:true` (`adminController.ts:1292-1367`). The two admin update APIs have materially different validation contracts.
- Product delete is a soft delete (`isSellable:false`, `isActive:false`, `deletedAt`) and invalidates product cache (`adminController.ts:1371-1412`). The separate publish route updates product status/sellability but no matching restore-from-soft-delete behavior is apparent in the reviewed route (`admin.ts:321-350`); `getAdminProducts` filters `deletedAt:null` (`adminController.ts:689-709`).
- Bulk upload caps batch size at 200 and checks basic presence of name/price/category. It loops and creates records one by one, reports partial failures, sets `isActive:true` but does not visibly validate finite/positive price or wrap the batch in a transaction (`admin.ts:356-406`). A mid-batch failure intentionally leaves earlier records created. The bulk path does not use the catalog create controller and initializes empty images.
- Product version history endpoint always returns `{versions:[],total:0}` (`admin.ts:351-354`): placeholder API despite route existence.

## Findings: user and delivery-partner administration

- `GET /users` returns selected name/email/phone/role/status fields with page/limit bounds (limit max 100), optionally filtering an unvalidated role string (`adminController.ts:624-672`). `DELETE /users/:id` calls `UserAccountService.deleteAccount` without checking that target is not the current admin or protected admin account (`admin.ts:175-190`). The service uses a Mongo transaction to delete cart/OTP/notification rows, anonymize order PII, preserve payments, and mark the User deleted/suspended (`domains/user/services/UserAccountService.ts:209+`). It reports `userDeleted:true` although the operation marks the record rather than hard-deleting it.
- `makeDeliveryBoy` changes User role/status to delivery/pending, then creates a DeliveryBoy record with default bike and offline state (`adminController.ts:1415-1497`). User and delivery profile writes are separate and there is no visible transaction; failure after the first save can leave a delivery-role User without its profile.
- `approveDeliveryBoy` sets and saves User status active before resolving/saving the DeliveryBoy profile as active/available (`adminController.ts:982-1051`). A missing profile returns 404 after the User has already been activated. The two writes have no surrounding transaction in this handler.
- `suspendDeliveryBoy` saves User suspended, then updates profile inactive/offline when found (`adminController.ts:1053-1121`). A failure between writes may leave inconsistent availability; absence of a delivery profile is treated as successful suspension.
- Admin partner listing includes current location and KYC documents; authenticated admin response creates signed Cloudinary URLs for documents when a public ID is available (`adminController.ts:828-965`). Confirm that only the intended admin UI consumes these short-lived URLs and that no fallback raw URL is externally accessible.
- `getAdminDeliveryBoys` computes active load from order status fields rather than trusting possibly stale `currentLoad`, and handles both DeliveryBoy and User ID references (`:854-905`). This is useful for display, but assignment endpoints still need server-side eligibility/capacity checks under concurrency.

## Findings: order and route mutations

- `GET /orders` returns order detail fields and computes `allowedActions` from status (`adminController.ts:726-800`). It advertises `CONFIRM/CANCEL` for CREATED and `PACK/CANCEL` for CONFIRMED, `ASSIGN` for PACKED and `UNASSIGN` for ASSIGNED. Separate order transition service is authoritative; action list may drift from actual role/state transition guards.
- Explicit `/orders/:id/confirm`, `/pack`, `/return` use `orderStateService.transition` with actorRole ADMIN and authenticated actor ID (`admin.ts:589-654`). The route catches and forwards errors to central middleware.
- Manual `/routes/:routeId/assign` checks route CREATED/unassigned, finds the selected delivery partner and prevents a rider with an existing active route, but a comment says admin may assign to any partner; no active/availability/vehicle eligibility check is applied in the shown handler (`adminController.ts:239-281`). It saves route assignment before sequentially transitioning and updating each order (`:283-...`); there is no single encompassing transaction. Partial failures can leave route assigned with some orders transitioned and others not.
- `/routes/compute` explicitly accepts preview mode only and excludes orders in active ASSIGNED/IN_PROGRESS routes; preview clusters are non-persistent (`adminController.ts:1511-1607`).
- `/routes/assign` recomputes the selected cluster server-side, checks partner has no active route, duplicate IDs, max preview capacity, order existence/PACKED status, no pre-existing deliveryBoyId and address coordinate bounds (`adminController.ts:1835-1945`). It creates the persisted Route first, then sequentially transitions orders and updates delivery fields (`:1947-2019`). No encompassing transaction/CAS claim ties route creation, rider eligibility and all order updates together; simultaneous assignments can pass separate read-then-write checks. Route creation may persist if a later order transition fails.
- `/orders/purge` requires the exact confirmation token string and is admin-only/audit-log guarded (`admin.ts:509-515`, `adminController.ts:2022-2075`). It deletes all Mongo Orders and, by default, all Routes in separate `deleteMany` calls, without a transaction; it does not delete associated payments, ledger rows, inventory reservations or events in this handler. This is destructive and can leave orphaned/inconsistent associated records if used outside disposable data cleanup.
- `GET /gst-report` validates required dates, valid date parsing and `from < to` before calling finance GST service (`adminController.ts:2087-2125`), unlike the main dashboard date filter.

## Admin operations and audit support

`/api/admin/ops/*` is a separate router mounted at `/api/admin/ops` (`createApp.ts:285`) and reviewed partially. It restricts metrics, tracking kill-switch access, outbox failures, stuck reservations and inventory drift to admin (`backend/src/routes/adminOps.ts:12-120`). Kill-switch mutation includes audit log (`:23-34`). Reservation and outbox views are read-only capped listings; inventory drift compares active reservation quantity sums with Product.reservedStock (`:57-120`). There is no replay mutation in this router’s reviewed first 120 lines. Tracking operational routes also use `requireOpsRole` in separate files; do not assume this main-admin role matrix describes those endpoints.

The audit log redacts keys containing password/signature/OTP/hash/secret/token/authorization/cookie, truncates depth and collection size, records actor/method/entity and continues if write fails (`backend/src/middleware/auditLog.ts:8-47,69-109`). Redaction does not automatically cover arbitrary sensitive values stored under innocuous key names.

## Evidence ledger and limits

Reviewed source paths are listed in `extra-admin-rbac-coverage.json` with line spans. The audit focused on main admin routes and selected controllers; it did not complete route-by-route reconciliation for all `/api/admin/tracking/*`, queues, experiments, notifications, finance/payment recovery and customer support subrouters. Runtime permission checks, Mongo transaction support, race behavior, and actual clients were not exercised.

## Priority follow-up

1. Decide whether dashboard route duplicates should be removed and make audit middleware coverage explicit.
2. Make settings persistence and kill-switch reporting match UI labels, or identify acknowledgement-only fields as non-persistent.
3. Validate all product mutation paths consistently and distinguish partial-success bulk behavior from atomic imports.
4. Use a transaction or compensating workflow for partner promotion/approval/suspension and route assignment side effects.
5. Reconcile delivery partner selection endpoint semantics (`available`) and actual assignment eligibility with server-side atomic checks.
6. Define safeguards for admin user deletion and all-order purge, including dependent payments, reservations, ledger and event records.
7. Reconcile derived admin allowed actions against authoritative order transition map.
