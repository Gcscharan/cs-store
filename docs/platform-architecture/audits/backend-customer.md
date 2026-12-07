# Backend customer domains audit

Repository: `Dream`  
Branch / commit at audit: `main` / `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`  
Scope: backend identity/authentication, customer profile/address, catalog/search, cart, and order inventory reservation/restore. This is static source tracing; no server, database, or external provider was exercised.

## Entry points and storage ownership

`backend/src/createApp.ts` creates `/api` and mounts identity routes conditionally on `enableAuth`; user, catalog, and cart routes are mounted directly. Global API rate limiting, request/security middleware, JSON parsing, and input sanitization wrap routes. Relevant mounts are `/api/auth`, `/api/user`, `/api/products`, and `/api/cart` (createApp lines 180–186 and 260–325). Route definitions are in `domains/identity/routes/{auth,user}.ts`, `domains/catalog/routes/{products,search}.ts`, and `routes/cart.ts`.

Persistence is primarily MongoDB via Mongoose models: `User`, embedded address subdocuments, `Otp`, `Product`, `Cart`, `InventoryReservation`, and `InventoryAdjustment`. `IdentityRepository` and `UserRepository` are present; catalog controllers directly query `Product`; cart uses `CartRepository` and `ProductRepository`. OAuth account resolution imports a PostgreSQL service, while the normal user model remains Mongo-backed. Do not treat identity as fully migrated to PostgreSQL based on that one OAuth helper.

## Identity and session flows

- `POST /auth/signup` accepts `name` or `fullName`, phone, optional email and addresses. It validates Indian phone format (`^[6-9]\\d{9}$`), optionally checks a default address pincode against the pincode store, checks phone/email uniqueness, creates a `customer` with `mobileVerified: true`, then returns access and refresh JWTs plus a compatibility `token` field. Password is deliberately not required. Source: `domains/identity/controllers/authController.ts` (`signup`, lines 42 onward).
- `POST /auth/login` currently always returns 401 `PASSWORD_LOGIN_DISABLED`; a substantial `_loginDeprecated` password implementation remains in the file but is not called by this route. Supported implemented login is OTP and Google flows.
- `POST /auth/send-otp` validates phone, looks up user, rejects soft-deleted, suspended, and pending accounts, labels new-user OTP `signup` and existing-user OTP `login`, persists OTP with 10 minute expiry and 0 attempts, then sends SMS unless `MOCK_OTP=true`. Mock response includes OTP only in development. Source logs generated OTP to console in the handler regardless of mock mode; this is a security/operational finding to resolve or verify before production use.
- `POST /auth/verify-otp` finds latest unused unexpired record, caps wrong-code attempts at 3, increments attempts, marks valid record used, and returns tokens for an existing account or onboarding state for a new one. OTP expiry and attempts are verified against `Otp` records. The invalid-code debug log includes both `providedOtp` and `expectedOtp`, compounding the OTP disclosure risk. OTP resend route behavior is not present in this auth router; another security OTP router is mounted separately under `/api/otp`.
- Google web flow is guarded by runtime Passport strategy availability and returns 503 when unconfigured. Generic `/oauth` links a provider to an existing email account or issues a 30-minute `GOOGLE_AUTH_ONLY` onboarding token for a new account instead of creating it. `google-mobile` verifies mobile Google credentials. Access/refresh token defaults are 24h/7d (environment overridable). Refresh checks Redis blacklist when Redis is available, verifies refresh token and rejects deleted/suspended users, then rotates refresh token. Redis lookup failure is swallowed, so blacklist enforcement becomes unavailable under Redis outage. Logout attempts to blacklist access/refresh tokens in Redis with 24h/7d TTL; failures are swallowed. Auth middleware behavior must be cross-checked separately for actual access-token blacklist enforcement.
- `GET /auth/me`, `POST/PUT /auth/complete-profile`, password-change, account deletion, push token and notification preference endpoints exist. Password login is disabled, but password-change/deprecated password paths remain; confirm business intent and reachability. Account deletion code removes/deactivates related user data; complete cascade/retention effects need follow-up tracing.
- Auth routes are gated by `enableAuth` (defaults true) while `/user` routes are mounted unconditionally and rely on token middleware. Google config initialization happens only when enabled. Security middleware is shared in `createApp`.

## Profile and address flows

`/api/user/profile`, push-token, referral, notification preferences, and address CRUD are authenticated. Address data is embedded in `User`; there is no separate address collection in this path.

`POST /user/addresses` validates GPS accuracy when supplied (numeric, nonnegative, rejects >100m), six-digit pincode, city, contact name, Indian phone, address line, and label. It validates pincode through configured pincode service and performs geocoding/reverse hints. The controller directly creates/saves address and stores lat/lng, `coordsSource`, `isGeocoded`, pincode-derived districts, default flag, and `validationSource`. Exact logic: `identity/controllers/userController.ts` around `addUserAddress`.

Address update validates changed pincode shape, detects changes to address line/city/state/pincode and re-geocodes; if full geocoding fails, pincode geocode is used and marked as estimated centroid; if both fail, 400. It resolves canonical pincode district/state, checks name/city/phone, sets defaults across embedded addresses, then saves the user. Delete promotes the first remaining address when deleting the default. Set-default clears all other flags then saves. These are read-modify-save operations without an explicit transaction or uniqueness constraint on `isDefault`; concurrent edits can race.

There is a second `UserAddressService` implementation with its own add/update geocoding/resolution path. Current controller address CRUD largely uses direct `User` writes rather than that service; the two implementations differ in validations (for example GPS accuracy is in controller) and need consolidation/consumer reachability verification. Address operations do not themselves assert delivery radius/serviceability; checkout/delivery quoting is a separate flow.

## Catalog and search

`GET /products` and `/products/:id`, `/products/categories`, `/products/:id/similar`, and admin-protected write routes are mounted in `domains/catalog/routes/products.ts`; search routes mount before `/:id` to avoid path capture. Product reads filter `deletedAt: null` and `isSellable != false`; `isActive` is not part of the common public read filter. Product listing accepts page/limit (limit capped at 50), category, min/max price, regex name search, tags, rating, sort key/order. Default sort is newest first. Results include normalized legacy media and pagination. Categories are a fixed allowlist with counts aggregated from sellable products, cached 60 sec; list cache 30 sec; search omitted from list caching. Detail read validates Mongo ObjectId then queries sellable product and uses detail cache. Errors include generic category 500 and product list 500 with error text.

`Product` schema constraints: required trimmed name (max 200), description (max 1000), category enum (18 values), price >=0, `pricePerUnit` required with min .01 and <= price (defaults to price), `mrp >=0`, GST 0–100 with default 18, stock/reservedStock >=0, default active/sellable/published, soft delete, nonnegative weight, SKU unique sparse, tags, media variants, optional embedding excluded by default. Text and category/price/lifecycle indexes. These model constraints are not equivalent to route validation; inspect admin create/update controller to enumerate write-time behavior separately.

Search endpoint is `/products/search?q=...`, with suggestions both at `/products/search/suggestions` and backward-compatible `/products/search/suggestions`. `SearchService` owns actual provider/index behavior. Empty query returns empty result (200). Controller parses paging, sorting, min/max/category/rating and maps products to `data` response. Search exceptions return 500; suggestion exceptions return empty suggestions with 500. Search implementation, fallback/index status, and route-level input bounds require further audit.

Product controller imports media normalization, cache invalidation, all-user notification dispatch, and auto-translation. These imported side effects must be confirmed by tracing create/update functions and are not implied solely by imports.

## Cart flow and exact arithmetic

All cart endpoints require bearer auth and `customer` role. `GET /cart` returns empty in-memory response without persisting an empty cart. `POST /cart` is a compatibility dispatcher: body `productId` means add; otherwise it calls getCart. Explicit `/add`, `/update`, `/remove`, `/clear`, and `/:productId` routes also exist.

Add: quantity defaults to 1; requires productId and quantity >0. Product lookup requires sellable/not-deleted (via `ProductRepository`); fallback raw lookup gives specific unavailable/inactive/deleted errors. Available quantity is `stock - reservedStock`, and requested quantity must not exceed it. Atomic Mongo aggregation pipeline upserts per-user cart; same product increments quantity, else appends item. Snapshot price is `pricePerUnit || price`; image preference thumb → small → medium → original → placeholder. Totals recomputed server-side as `Σ(item.price * item.quantity)` and itemCount `Σ(quantity)`.

Update: product must already exist in cart. For quantity >0, current product and available stock are checked; quantity <=0 removes item. Atomic pipeline recalculates total and count. Remove validates item present, then pipeline filters it and recalculates. Clear sets array and totals to zero. Cart document has unique userId, snapshot item name/price/image/quantity and product ref. There is no guest cart or server-side guest-to-user merge in these routes.

Read populates products and formats from current product: if product stock <=0, returned line price is zero; otherwise it uses current `pricePerUnit || price` rather than stored snapshot price. Deleted/unpopulated products yield empty name and are pruned from persisted cart. `formatCartItem` tests stock only (`<=0`), not `stock-reservedStock`, while add/update checks reserved stock. GET recalculates returned total from formatted current values but persists only when deleting bad rows (document total/count may therefore remain stale in normal reads). Cart total uses floating JavaScript/Mongo numeric arithmetic without explicit currency rounding. Checkout must independently recalculate authoritative totals; cart price/stock checks are non-reserving and can race with concurrent checkout.

Route wrappers/controller map service errors to statusCode, often 400/404; unexpected errors are 500. Repository uses atomic findOneAndUpdate aggregation pipelines, but availability check and cart mutation are separate operations, so cart add does not reserve inventory and simultaneous carts can both pass pre-check.

## Inventory reservation and restoration

Inventory is tied into order/payment paths, not cart writes. `InventoryReservation` is unique on `(orderId, productId)`, statuses `ACTIVE|COMMITTED|RELEASED|EXPIRED`, qty >=1, expiry and timestamps. `InventoryAdjustment` uniqueKey ensures one-time restoration per order/reason (`CANCELLED|RETURNED`). Both are Mongoose/Mongo models.

`reserveForOrder` is passed a Mongo session and runs reservation rows and product stock updates inside caller transaction. Default TTL 15 min. Per item quantity normalized to finite number and must be >0. Idempotent upsert creates ACTIVE; if existing ACTIVE refreshes TTL/qty without re-incrementing; COMMITTED no-op; RELEASED/EXPIRED can be atomically reactivated then guarded update increments reservedStock only if `stock - reservedStock >= qty`. If stock guard fails, state is reset/deleted and 409 conflict. Unique key and conditional state updates arbitrate concurrent attempts; broader transaction behavior depends on caller's `withTransaction`.

`commitReservationsForOrder` finds ACTIVE rows, transitions each to COMMITTED conditionally, then guarded product update decrements stock and reservedStock only when both are sufficient; failed product update reverts reservation to ACTIVE and throws conflict. `releaseActiveReservationsForOrder` moves ACTIVE to RELEASED and clamps reservedStock to max(0, current-qty), guarding concurrent retries via conditional transition. `restoreCommittedReservationsOnce` creates unique adjustment then increments stock, transitions committed rows to RELEASED; duplicate adjustment returns false and releases matching reservation rows without re-adding stock.

A sweeper polls every default 30 sec, batch size 50, selects expired ACTIVE rows, runs transactional status release plus clamped reservedStock decrement. After 10 consecutive tick failures it exits the process. It is initialized elsewhere; startup registration and timer shutdown behavior need verification. Reservation consumers include paymentIntentService, webhookProcessor, payment reconciliation/verification, order builder, order state service, and stuck payment scanner; state-machine integration should be represented by payments/orders audits.

## Confirmed gaps / unresolved items

1. Password login route is explicitly disabled while deprecated implementation and password-change code remain; document as disabled legacy and verify clients do not depend on it.
2. OTP generated value is logged to console by active send endpoint; remove or prove production log redaction.
3. Address business logic is split between controller and `UserAddressService`; reachability and behavioral parity are unresolved.
4. Address default uniqueness and competing address edits have no evident database-level protection in the inspected path.
5. Cart uses precheck then write; add is not a stock reservation. Concurrent cart actions may race; cart total arithmetic has no explicit currency rounding; checkout must be canonical.
6. Product read filter excludes deleted and unsellable, but does not exclude `isActive=false`; verify whether inactive products can leak into public catalog.
7. Catalog list parses numeric filters/sort keys with limited validation and echoes internal error details on 500; assess API exposure and malformed-query cases.
8. Detail/list/cache invalidation and external media/search integrations require runtime checks; this audit did not contact Redis, MongoDB, geocoder, SMS, OAuth, search index, or media storage.
9. Several source files have `.bak` variants and older cart/product implementations. They were not treated as active unless imported by mounted route; confirm no build-time inclusion/runtime imports.
10. Backend file universe is larger than this assigned domain; coverage below is scoped and must not be represented as repository-wide.

## Source inspection ledger (selected active chain)

- App/mounts: `backend/src/createApp.ts`
- Identity: `backend/src/domains/identity/routes/auth.ts`, `routes/user.ts`, `controllers/authController.ts`, `controllers/userController.ts`, `backend/src/domains/user/services/UserAddressService.ts`, `UserProfileService.ts`, `UserAccountService.ts`, `backend/src/postgres/identityRepository.ts`, `oauthAccountService.ts`
- Catalog/search: `backend/src/domains/catalog/routes/products.ts`, `routes/search.ts`, `controllers/productController.ts`, `controllers/searchController.ts`, `backend/src/domains/search/services/SearchService.ts`, `backend/src/models/Product.ts`, `backend/src/utils/productReadCache.ts`, `backend/src/domains/media/services/MediaImageService.ts`
- Cart: `backend/src/routes/cart.ts`, `backend/src/domains/cart/controllers/CartController.ts`, `services/CartService.ts`, `repositories/CartRepository.ts`, `repositories/ProductRepository.ts`, `utils/CartUtils.ts`, `types/CartTypes.ts`, `backend/src/models/Cart.ts`
- Inventory: `backend/src/domains/orders/services/inventoryReservationService.ts`, `inventoryReservationSweeper.ts`, `inventoryService.ts`, `backend/src/models/InventoryReservation.ts`, `InventoryAdjustment.ts`, `backend/src/models/Otp.ts`
- Related route sets: `backend/src/routes/pincodeRoutes.ts`, `locationRoutes.ts`; inventory reservation call sites in payments/order domains listed above.
