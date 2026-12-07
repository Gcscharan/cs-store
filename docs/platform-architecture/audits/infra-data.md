# Persistence, infrastructure and verification audit

Static source inspection only. No DB, migration, deployment, or test command was executed.

## Storage topology and lifecycle

- MongoDB/Mongoose is the runtime primary for most domain records. `backend/src/index.ts` refuses startup without `MONGODB_URI`; `backend/src/config/database.ts` delegates to `connectDB()` and can initialize indexes/reviews. `docker-compose.yml` provisions MongoDB 7 as a single-node replica set because transaction workflows require replica-set support.
- Redis is used for cache, rate limiting, queue coordination, token blacklist checks and Socket.IO adapter. `backend/src/config/redis.ts` waits up to 5 seconds for readiness and describes Redis as mandatory; callers may still catch Redis errors and continue (e.g. blacklist middleware proceeds if Redis lookup fails). `queueRedis.ts` is a separate ioredis client for BullMQ. This is two client/configuration surfaces over Redis.
- PostgreSQL is explicitly a staged migration target, not a full cutover: `docker-compose.yml` labels it as a development target and says existing services keep using Mongo until domain-by-domain cutover is proven. Runtime identity uses `IdentityRepository` and PostgreSQL access, while products/orders/payments/delivery remain largely Mongo models. This split makes cross-store identity/domain consistency an architectural dependency.
- PostgreSQL pool is configured in `backend/src/postgres/pool.ts`; SQL migrations are applied by `backend/src/postgres/migrate.ts` and recorded in `schema_migrations`. Staging, import, reconciliation and error export scripts exist. Their presence documents migration machinery, not proof of completed data migration.

## PostgreSQL schema inventory

`backend/src/postgres/migrations/` includes:

1. `001_create_media_objects.sql`: media metadata and BYTEA content, allowed MIME/purpose/owner values, 50 MiB maximum, checksums, soft deletion, private KYC visibility, owner/purpose/checksum and owner/idempotency uniqueness.
2. `002_legacy_migration_staging.sql`: source checkpoints and JSONB staged Mongo records keyed by source/collection/id.
3. `003_create_pincodes.sql`: six digit unique pincode and state/district data.
4. `004_legacy_migration_errors.sql`: bounded error text, attempts and open-error index.
5. `005_notification_health_snapshots.sql`: numeric operational health snapshots.
6. `006_legacy_image_archive.sql`: private legacy image archive and verification state.
7. `007_user_preferences.sql`: user/product and user/category scores with nonnegative checks and retention indexes.
8. `008_user_device_tokens.sql`: token primary key, platform enum-like check, active indexes.
9. `009_search_sessions.sql`: per-user/session recent query and clicked product arrays.
10. `010_identity.sql`: app_users roles/status/deletion/referral, addresses, OAuth identities, delivery profiles/documents, relational constraints.
11. `011_identity_challenges.sql`: identity OTP and pending-registration structures.

Mongo model inventory includes User, Product, Cart, Order, Payment, DeliveryBoy, Route, InventoryReservation, InventoryAdjustment, PaymentIntent, LedgerEntry, RefundRequest, SupportRequest, AuditLog, notifications/token/outbox/event models and operational records. Mongoose schemas define indexes, enums, defaults, and validators, but many relationships are ObjectId refs without database-level foreign keys. `Order` embeds item/address/history snapshots and references User/Product/DeliveryBoy. Product stock and reservation records require transactional consistency. Multiple payment representations (Payment, order payment fields, PaymentIntent, LedgerEntry, RefundRequest) must remain reconciled.

## Redis, cache and operations

Redis configuration is environment based, supports TLS URL detection and exposes connection status. Socket adapter duplicates Redis clients for pub/sub. Application cache middleware and domain cache services coexist; cache invalidation is explicit in product update paths. Tracking uses Redis and in-memory/projection stores in different services. The repository has chaos tests for Redis timeout, Mongo outage, network latency and payment gateway delay; these are tests, not evidence those scenarios were run in this audit.

Potential reliability concern: Redis failure behavior is not uniform. Some functions degrade/catch and continue; queue initialization may be critical. Each caller must be traced before declaring Redis optional or mandatory for a feature.

## Deployment and CI

- Development Compose includes Mongo replica-set init, Redis, PostgreSQL, backend and supporting services; several additional compose files exist for Railway, production, dev and overrides.
- `backend/src/config/validateEnv.ts` validates required runtime configuration and rejects example JWT secrets; secret values are intentionally omitted from this report.
- CI workflows include unit, integration and property test jobs. Integration job provisions MongoDB and Redis. Root/backend scripts also expose security, chaos, stress, contracts, load and generated tests. Backend `test:e2e` is a TODO echo/exit path, whereas frontend Playwright configuration and tests exist.
- Compose defaults and deployment variants can differ; compare `docker-compose*.yml`, Dockerfiles, Railway configs and environment validation before claiming production parity.

## Shared packages

`packages/shared-utils` exports delivery fee/distance, pincode, timeline and payment state helpers; web/mobile consumers depend on some shared code, but local duplicated constants/calculators also exist. Package declares build output under `dist`, with source exports packaged; compiled `dist` files are generated artifacts and were not treated as independent source of truth. `packages/types` supplies shared type contracts. `packages/i18n` contains source and checked-in dist artifacts.

A critical consistency theme is duplicated business rules across the backend, shared package and clients. Each consumer should be tied to a canonical function or marked as a mirror requiring parity verification.

## Test inventory and confidence

Found unit, integration, security, property, chaos and load test suites covering inventory races, order/payment state invariants, delivery fee, tracking, notifications, finance and migrations. CI declares unit/integration/property jobs in `.github/workflows/tests.yml`; root package scripts describe additional workflows. No test results were produced here. Existing tests establish intended invariants only after they are executed against a known revision and environment.

## Reviewed source set

See `infra-data-coverage.json`. This bounded review covered selected migration, DB, Redis, Compose, CI, shared package and test-inventory files. It did not inspect every deployment variant, every model field, every test body, or every repository source file. Those remain unresolved rather than assumed mapped.

## Findings to carry into the master architecture

- Treat Mongo as active domain storage and PostgreSQL as partial target/selected active identity storage, never describe completed migration.
- Make cross-store identity synchronization explicit in authentication, account deletion, address and delivery-profile flows.
- Map each Mongo transaction/session boundary and every outbox/event/queue path before describing atomicity.
- Document Redis dependency and degradation per caller; separate general Redis and BullMQ clients.
- Record database indexes/unique keys as concurrency guards only where actual service code handles duplicate-key races.
- Mark migration and deployment verification as not runtime verified.
