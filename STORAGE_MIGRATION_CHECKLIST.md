# Storage Migration Checklist

Track each item with an owner, evidence link, date and status (`Not started`, `In progress`, `Blocked`, `Verified`). This checklist does not authorize production changes. See [`STORAGE_AUDIT.md`](STORAGE_AUDIT.md) and [`POSTGRESQL_MIGRATION_PLAN.md`](POSTGRESQL_MIGRATION_PLAN.md).

## Pre-migration inventory

- [ ] Identify every production/staging/dev deployment, environment template and secret owner without copying secret values into tickets.
- [ ] Read-only inventory live Mongo databases, collections, document counts, indexes, storage bytes, replica-set topology and retention settings.
- [ ] Inventory Mongo collections outside the Mongoose model list and reconcile current model definitions with live collections.
- [ ] Capture dependency graph for every repository/service/controller, aggregation pipeline, `populate`, transaction/session and direct collection access.
- [ ] Inventory Mongo-specific features, query plans and business workflows; verify whether geospatial, text, vector and analytics searches are active.
- [ ] Identify current Redis keys, queue names, workers, retry/backoff/retention policies, persistence configuration and replay behavior.
- [ ] Verify AWS account services through deployment/account inventory; distinguish application code use from infrastructure disks, DNS, backups and CI.
- [ ] Inventory Cloudinary assets/types, folders, account settings, privacy delivery, transformations, quotas, orphaned media and URL shapes.
- [ ] Inventory Qdrant, Algolia and Kafka deployment enablement, data ownership, rebuild paths and event source of truth.
- [ ] List every upload client, endpoint, auth rule, file type, max size, data reference, display consumer, deletion/replacement and failure mode.
- [ ] Resolve category media source, delivery proof image upload path, profile-image field variations and any `/products/upload-url` contract.
- [ ] Establish baseline traffic, latency, order/payment/inventory invariants, disk growth, backup age, restore time, RPO and RTO.
- [ ] Confirm data classification, PII/KYC access, retention/deletion, encryption and audit requirements.
- [ ] Create and restore-test a protected pre-migration backup; document checksum/count evidence and recovery owner.

## PostgreSQL setup

- [ ] Select PostgreSQL version, host/topology, HA/replication, extensions (including PostGIS only if required), storage class and resource limits.
- [ ] Define network isolation, TLS, encryption at rest, secret management, firewall allowlist and separate least-privilege roles.
- [ ] Select and pin a migration framework and PostgreSQL driver; establish CI migration checks.
- [ ] Provision isolated development/staging database; establish connection-pool limits and health checks.
- [ ] Configure off-host encrypted backups, WAL/PITR if supported, retention, alerting and restore runbooks.
- [ ] Verify backup restore to clean infrastructure and measure achieved RPO/RTO before production data work.
- [ ] Set up monitoring for disk/WAL/IOPS, connections, locks, slow queries, replication lag, backup age and failed migrations.

## Schema and data migration

- [ ] Approve a normalized schema and stable ID mapping for all source collections and references.
- [ ] Preserve immutable order/item/address/payment snapshots and audit/ledger semantics.
- [ ] Define money precision, currency handling, nullable legacy fields, unique constraints, checks, foreign keys and deletion rules.
- [ ] Replace Mongo TTL behavior with documented SQL retention jobs or partition policies.
- [ ] Port all critical aggregation, search, populate and direct collection access with measured query plans.
- [ ] Implement guarded inventory reservation, payment idempotency, invoice allocation and transactional outbox semantics.
- [ ] Write repeatable, resumable, checkpointed export/transform/import tooling; protect PII and avoid destructive defaults.
- [ ] Dry-run import into isolated PostgreSQL and document rejected/ambiguous records for remediation.
- [ ] Compare source/target counts, sums, status distributions, relationships, unique keys and representative record checksums.
- [ ] Reconcile critical users, products, orders, payments, inventory, delivery assignments, wallet and settlement data.
- [ ] Prove repeatable import and incremental delta handling without duplicate side effects.

## File storage migration

- [ ] Decide dedicated persistent filesystem versus self-hosted S3-compatible object storage from measured scale and topology.
- [ ] Define key namespaces, file metadata schema, checksums, ownership, visibility, permissions and retention rules.
- [ ] Build a backend storage adapter and one canonical authenticated media API for web and Android.
- [ ] Add safe path/key generation, MIME/content validation, size limits, atomic writes, malware scanning policy and cleanup/retry handling.
- [ ] Design private KYC/proof retrieval and authorization; do not expose public object URLs for sensitive files.
- [ ] Export source media inventory; copy in resumable batches; validate checksums, object counts and access controls.
- [ ] Keep Cloudinary originals and URLs available as read fallback through a measured rollback window.
- [ ] Verify upload, retrieval, replacement, deletion, deduplication, orphan cleanup and storage outage recovery.
- [ ] Test backup/restore of media bytes and metadata together; verify off-host copy and permissions.

## Backend migration

- [ ] Add bounded PostgreSQL repositories and schema migrations behind module-level feature flags.
- [ ] Keep MongoDB as source of truth during initial schema/repository phases.
- [ ] Add shadow reads and compare normalized result payloads before enabling writes.
- [ ] Define dual-write/outbox, retry, deduplication, ordering and reconciliation behavior for every module.
- [ ] Migrate users/auth and catalog first only after contract tests and ID compatibility are verified.
- [ ] Migrate cart, reviews and support with API DTOs unchanged where possible.
- [ ] Migrate orders, inventory, payments, invoices and outbox only after concurrency/idempotency tests pass.
- [ ] Migrate delivery, route assignment, wallet/COD/settlement with ledger reconciliation.
- [ ] Preserve BullMQ/Redis initially; verify critical enqueue intents are durable and replayable.
- [ ] Rebuild vector/search indexes from canonical data and verify idempotent replay.
- [ ] Remove no old integration or dependency until usage searches, deployment inventory and rollback window all agree.

## Web migration

- [ ] Keep the same backend API contract and versioned media URL behavior across rollout.
- [ ] Verify login, catalog, product images/videos, categories, cart, checkout, order history, reviews and support.
- [ ] Verify admin product upload/edit/delete, image replacements, videos, delivery KYC review, user/admin screens.
- [ ] Confirm no browser code contains storage credentials or requires direct Cloudinary/S3 access.
- [ ] Verify stale presigned-upload endpoint callers against actual backend routes and remove/replace only in a separately reviewed change.
- [ ] Test broken/missing media fallback and cached URL invalidation.

## Android verification

- [ ] Verify API base URL points to the canonical backend in each build variant.
- [ ] Verify customer profile image, review image, product listing/detail images and video consumers.
- [ ] Verify admin product create/edit image and video upload paths and role authorization.
- [ ] Verify delivery KYC upload and private document display/review authorization.
- [ ] Remove direct provider URL construction only after the backend returns compatible canonical URLs.
- [ ] Test upload interruption/retry, offline state, cached image refresh, older installed app compatibility and Android release build.
- [ ] Confirm mobile app contains no PostgreSQL credentials or object-store secrets.

## Testing and operational readiness

- [ ] Connection, migration, schema/index/check/FK and transaction rollback tests pass.
- [ ] Data integrity, relationship, count/sum and full critical-table reconciliation pass.
- [ ] Inventory concurrency and checkout rollback tests pass.
- [ ] Payment callback idempotency, retries and duplicate webhook tests pass.
- [ ] Delivery assignment, earnings, COD and wallet ledger tests pass.
- [ ] File upload/retrieval/delete/auth/privacy/checksum and outage tests pass.
- [ ] Queue restart, Redis loss, replay and duplicate consumer tests pass.
- [ ] Search/vector rebuild and reconciliation tests pass.
- [ ] Web and Android workflows pass end-to-end against the same backend.
- [ ] Load, connection-pool, disk-capacity, backup, restore and failure recovery drills pass.
- [ ] Alerts, dashboards, runbooks, on-call ownership and measured RPO/RTO are in place.

## Cutover

- [ ] Production-like cutover rehearsal completed and timed; abort and rollback practiced.
- [ ] Change freeze/final delta mechanism documented; split-brain writes are prevented.
- [ ] Fresh encrypted off-host backup restored successfully immediately before cutover.
- [ ] Reconciliation has no unexplained differences; business owner and operations approve evidence.
- [ ] Feature flags, routing, monitoring, rollback owner and communications are ready.
- [ ] Switch one bounded module/traffic slice at a time where possible; validate counts and invariants after each.
- [ ] Confirm login, products/media, cart, checkout, payment idempotency, inventory, delivery and admin operations.
- [ ] Keep MongoDB and Cloudinary intact/read-only or as fallback during the approved rollback window.
- [ ] Monitor latency, errors, disk, connection pool, queue depth, payment/order anomalies and media failures continuously.

## Rollback readiness

- [ ] Define exact trigger thresholds and decision authority for abort/rollback.
- [ ] Verify source Mongo snapshot and target PostgreSQL backups are independently restorable.
- [ ] Prove how post-cutover writes are preserved when routing back (reverse sync or controlled freeze/reconciliation).
- [ ] Prevent duplicate payment/order side effects during replay or route reversal.
- [ ] Confirm old clients and URLs remain supported; Cloudinary files remain available.
- [ ] Validate target-to-source reconciliation or safe write freeze before rollback; never assume a connection-string flip is sufficient.
- [ ] Record rollback decision, actions, validation and follow-up owner.

## Cleanup after rollback window

- [ ] Verify PostgreSQL is authoritative, all modules and clients are stable, and backup/restore drills pass.
- [ ] Reconcile any late Mongo or Cloudinary writes; archive source snapshots according to retention policy.
- [ ] Confirm all API consumers, scheduled jobs, scripts, CI/CD and support runbooks have moved off retired paths.
- [ ] Remove legacy integrations, dependencies, environment variables and endpoints in separate reviewed changes only after usage is proven zero.
- [ ] Delete or expire old data only under approved retention policy and after a final verified backup.
- [ ] Close migration with measured RPO/RTO, reconciliation evidence, incident log and operational ownership documented.
