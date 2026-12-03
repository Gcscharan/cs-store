# PostgreSQL schema design (implementation baseline)

This is the initial SQL access design: direct `pg` driver, one connection pool, versioned SQL migrations, and explicit repositories. A current full-source scan found 58 active Mongoose model registrations (47 under `backend/src/models`, 10 payment-domain models, and a `ProductRanking` model in the ranking job); it is not yet the normalized schema for those domains.

## Implemented schema

`backend/src/postgres/migrations/001_create_media_objects.sql` defines PostgreSQL BYTEA media records. It enforces UUID identifiers, one storage key per object, allowed purposes/owners/visibility, non-empty bounded payloads, checksum metadata and scoped idempotency/deduplication indexes. KYC is private by constraint. `002_legacy_migration_staging.sql` adds a JSONB staging ledger and resumable extraction checkpoints. Staging tables are transitional and are not the canonical business schema.

`003_create_pincodes.sql` is the first normalized reference-data domain. It preserves each Mongo `_id` Extended JSON value in `legacy_id`, requires a six-digit code and non-empty state, and indexes state/district queries. `PostgresPincodeRepository` provides exact-code and state/district reads. Signup, address-resolution, and delivery-estimate lookups share an explicit provider selector: `PINCODE_STORAGE_PROVIDER` defaults to `mongodb`; `postgres` is opt-in after importing and reconciling the dataset. Other MongoDB application reads/writes are unaffected.

`004_legacy_migration_errors.sql` adds durable per-record migration error records with retry counts and resolution timestamps. Pincode import records validation and unique-conflict errors without discarding the staged source; successful retry resolves prior error entries. `migrate:postgres:export-errors` emits error metadata as JSON Lines. Source documents are excluded unless `--include-source-records` is explicitly supplied.

## Domain schema requirements

The audit's source-model list is a file inventory, not a production collection census. A normalized schema must be designed after read-only inventory and then implemented per domain. Preserve legacy Mongo ObjectIds as text API identifiers in the first transition. Use `NUMERIC(p,s)` for monetary values, timestamptz for instants, foreign keys for verified relationships, JSONB only for intentional snapshots/flexible payloads, and append-only ledger/event tables for financial and audit history. Order line/address/tax snapshots must remain immutable historical data. Inventory writes require guarded `UPDATE ... WHERE available >= requested RETURNING`, row locks or equivalent transactional constraints.

Required domains before cutover: identity, catalog, addresses, carts, orders/line snapshots, payment attempts, inventory/reservations, refunds, delivery/KYC, wallet/settlement ledgers, reviews/support, notifications/device registrations, audit/events, video registry/temporary uploads/pending deletions, and every additional collection found in the live inventory. TTL indexes require explicit retention jobs or partition policies. Unique indexes and transaction semantics must be captured from source schemas and observed data.

## Access and operations

The backend uses `pg` and a bounded pool from `POSTGRES_URL`; migrations use checksums and an advisory lock. Docker Compose defines a persistent local PostgreSQL service. No PostgreSQL domain repositories replace Mongoose yet. Add each domain migration in a new immutable numbered SQL file; never edit an already-applied migration.
