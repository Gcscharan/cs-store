# PostgreSQL schema and migration audit

Static source inspection of `backend/src/postgres/migrations/*.sql`, the migration runner, package scripts, and principal repository callers. No database connection or migration command was run.

## Migration runner and activation

`backend/src/postgres/migrate.ts` discovers files matching `^\d+_[a-z0-9_]+\.sql$`, sorts lexicographically, and can list them in `--dry-run` mode without checking applied status. Normal mode acquires PostgreSQL advisory lock `7735721049`, creates `schema_migrations`, checks version and SHA-256 checksum, then runs each migration in a transaction and records it. Modified applied migration files cause an error. The lock is released in `finally`.

The runner is not imported by backend startup (`backend/src/index.ts`/`createApp.ts`); it is exposed as an explicit `backend/package.json` script `migrate:postgres`. PostgreSQL integration tests call it, but runtime deployments need an explicit operator/deployment invocation. Thus table presence is not guaranteed by app boot. The separate `migrate:postgres:stage-mongo`, `:pincodes`, and reconciliation scripts are also explicit commands. Some SQL migrations lack `IF NOT EXISTS`, so the runner's ledger/checksum is required to avoid reapplication; a partially applied schema outside the ledger can fail and needs DBA recovery.

`POSTGRES_URL` is mandatory when `getPostgresPool()` is first called. Pool defaults to 10 connections, 30s idle timeout, 5s connection timeout; SSL is enabled only by `POSTGRES_SSL=true`. No live configuration was inspected.

## Schema inventory and callers

| Migration | Tables / role | Runtime callers and status |
|---|---|---|
| 001 media objects | `media_objects` with MIME/purpose/visibility/size/checksum/content checks and partial unique indexes | PostgreSQL media repository/controller uses it; KYC rows must be private. Product media also has Cloudinary path, so not all media authority has migrated. |
| 002 legacy staging | `legacy_migration_checkpoints`, `legacy_migration_records` JSONB | `stageMongoCollections`, import and reconciliation scripts; migration staging, not proof all commerce records moved. |
| 003 pincodes | `pincodes` normalized six-digit pincode/state/district/taluka | `PostgresPincodeRepository` through pincode store; importer and reconciler are explicit commands. Another static pincode resolver also exists. |
| 004 migration errors | `legacy_migration_errors` with unique source/collection/phase/source/error code, attempts/resolution | Staging/import/reconciliation error lifecycle and export script. Error text may include source diagnostics; export access/output handling should be reviewed. |
| 005 notification health | `notification_health_snapshots` score/status/time-series | Postgres helper inserts, prunes at 7 days and reads snapshots. Exact active scheduler/caller and retention semantics are unresolved. |
| 006 legacy image archive | `legacy_image_archive` private archive/status/checksum metadata and optional bytes | No active runtime caller found in scoped repository search; likely migration/archive staging. Requires caller trace. |
| 007 preferences | `user_preferences`, `user_category_preferences`, score/count/time indexes | `preferenceService` invokes PostgreSQL updates and reads; retention deletes older than 90 days during update. User/product IDs are text without FK constraints. |
| 008 device tokens | `user_device_tokens`, platform check, user and retention indexes | User profile and push gateway register/read/remove tokens; schema is active. Token is global primary key, so a token reassigned to another user overwrites owner. |
| 009 search sessions | `search_sessions`, composite user/session key and updated index | `sessionService` saves, reads and records clicked-product context; client/session expiry and retention cleanup activation unresolved. |
| 010 identity | `app_users`, `user_addresses`, `user_oauth_identities`, `user_delivery_profiles`, `user_delivery_documents` | `IdentityRepository`, auth middleware/controllers, registration and migration import/reconcile paths. It is an active identity authority. Business orders/products remain Mongo-owned in reviewed paths. |
| 011 identity challenges | `identity_otps`, `pending_registrations`, `pending_registration_addresses` | OTP, phone account and pending registration repositories/services; active auth challenges. OTP attempts constrained 0–3, code length 6; pending registration expiry indexed, not auto-deleted by schema. |

`schema_migrations` is created by the runner itself rather than a numbered SQL file.

## Identity schema details and boundaries

`IdentityRepository` reads `app_users`, then separate address, OAuth identity and delivery profile/document tables. The migration uses `TEXT` IDs to preserve existing Mongo IDs. PostgreSQL has foreign keys for subordinate identity rows and referral link. Role is constrained to customer/admin/delivery; status pending/active/suspended. The identity middleware rehydrates the role/status from PostgreSQL, while business models and many legacy user reads remain Mongo. The importer copies Mongo staging records to these normalized relations; reconciliation scripts compare values. These migration/import tools are opt-in, so code being present does not establish data completeness or ongoing dual-write consistency.

Identity schema has both `notification_preferences JSONB` and language settings in `app_users`; notification settings also appear in application/profile models. There are duplicate push-token fields (`push_token`, `expo_push_token`) alongside normalized `user_device_tokens`, creating synchronization/ownership questions.

## Important drift / unresolved checks

- No automatic migration-on-startup path found. Deployment ordering and readiness checks must guarantee schemas exist before routes that query them.
- Migration dry-run only prints filenames; it does not compare checksums or database-applied state.
- The `migrate.ts` checksum policy detects edits after application, but SQL execution/DDL semantics and partial/manual schema drift were not tested on PostgreSQL.
- `pincodes` PostgreSQL lookup coexists with CSV/in-memory/pincode API paths; exact canonical behavior and fallback activation should be reconciled.
- `notification_health_snapshots`, `legacy_image_archive`, preference retention and search-session retention need consumer/scheduler registration checks.
- Text IDs and missing foreign keys in preference/search/device-token tables permit orphan rows; determine if this is intentional for Mongo/Postgres identity boundary.
- Device token schema uses token as global primary key while app token ownership can change. Check transfer and multi-user/device behavior.
- OTP has no unique constraint limiting one active code per phone/type; repository queries/order/locking implement behavior. Validate concurrent resend/verification guarantees and cleanup schedule.
- `pending_registrations` lacks phone/email uniqueness constraints; registration service must own duplicate/lock rules.
- User schema `push_token` fields overlap normalized token table; migration path for legacy token consumers remains unclear.
- IDs, email/phone case normalization, address coordinate nullable requirements and enum vocabularies differ from Mongo schemas; importer normalization/reconciliation is required before calling parity complete.
- No runtime evidence establishes which migrations were applied in any target environment.

## Reviewed-source ledger

All 11 numbered SQL migrations were read. Also reviewed migration runner, PostgreSQL pool, `IdentityRepository`, identity import/challenge scripts, staging/reconciliation scripts at a route/caller level, and selected callers for pincode, preferences, search sessions, notification snapshots, device tokens and media. The companion coverage JSON lists the inspected paths and explicitly unresolved caller families. This is a bounded persistence audit, not a complete PostgreSQL production readiness review.
