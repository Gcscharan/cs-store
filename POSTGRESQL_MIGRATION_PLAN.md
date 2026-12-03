# VyaparSetu PostgreSQL and Storage Migration Plan

This plan is based on the source audit in [`STORAGE_AUDIT.md`](STORAGE_AUDIT.md). It proposes an incremental, reversible migration; it does not change application code, production configuration, or data.

## Recommended target architecture

```text
Web ──────┐                     ┌─ PostgreSQL: canonical business records
Android ──┼─ one versioned API ─┤
          │                     ├─ durable media service/object store
          │                     ├─ Redis/BullMQ: queues and short-lived coordination
          │                     └─ Qdrant/search indexes: rebuildable derived data
```

Use PostgreSQL as the system of record for customers/admins, catalog, carts, orders, inventory, payments/references, delivery, reviews, support, notifications and durable operational/audit data. Use a relational schema with explicit foreign keys, constraints, transactions and repository boundaries. Use PostGIS only if inspected delivery/product queries need spatial filtering. Keep Redis for queue/cache purposes rather than migrating ephemeral values into SQL without a requirement. Vector/search indexes remain derived and require idempotent rebuild/reconciliation.

For files, prefer a stable backend-owned media API and a storage adapter. For a single controlled server, files on a dedicated persistent mount can work if capacity, off-host backup, access controls, atomic writes, monitoring and restore are operated. For multiple API instances or growth, self-hosted S3-compatible object storage such as MinIO is more robust than node-local paths. Store file metadata and opaque `storage_key` in PostgreSQL; keep actual bytes outside the database. This also removes web/mobile dependence on Cloudinary URLs. Do not make clients talk directly to PostgreSQL or expose storage credentials.

## PostgreSQL schema strategy

- Preserve existing identifiers initially by storing Mongo ObjectIds as 24-character text or PostgreSQL `char(24)` with a format constraint; avoid changing IDs and client-visible IDs during the first cutover. A later migration to UUIDs can be separate.
- Core normalized tables: `users`, `user_addresses`, `products`, optionally `categories` if category lifecycle is independent, `product_media`, `carts`, `cart_items`, `orders`, `order_items`, `order_status_events`, `payments`, `inventory_reservations`, `inventory_adjustments`, `delivery_partners`, `delivery_assignments/routes`, `delivery_attempts`, `reviews`, `support_requests`, `notifications`, `file_objects`, `outbox_events`, `processed_events`, `audit_logs`.
- Use numeric/decimal types for money (never float); add currency and precision rules. Snapshot purchased product name, unit price, quantity, tax and address on order items/orders as the existing order model does; do not re-read mutable catalog values for historical orders.
- Explicit unique constraints for user phone/email as current behavior requires, product SKU where present, `(product_id,user_id)` review, payment provider IDs, idempotency keys, invoice numbers, and queue/event deduplication keys. Resolve existing duplicates before enabling constraints.
- JSONB is appropriate for bounded provider response snapshots, evolving notification metadata, optional translated labels, and other truly semi-structured records with infrequent relational querying. Do not put products, addresses, order line items, KYC documents, or inventory quantities into opaque blobs.
- Recreate all indexes from measured query patterns, not only Mongoose declarations. Add `EXPLAIN (ANALYZE, BUFFERS)` baselines and use partitioning only for measured high-volume append-only event/telemetry tables.
- Replace Mongo TTL indexes with scheduled deletion/retention jobs or partition policies, with audit-approved retention windows. SQL foreign keys and cascades must be explicit; avoid cascading deletion of financial/audit history.
- Use a migration framework such as node-pg-migrate, Knex migrations, or Prisma Migrate after selecting the repository/data layer approach. The project currently has no PostgreSQL driver/ORM or migration system confirmed; choose one, pin versions, and make schema migrations forward-only and reviewable.

## MongoDB mapping and compatibility matrix

| Existing feature | Current implementation | PostgreSQL equivalent | Complexity / risk |
|---|---|---|---|
| User/product/order documents and ObjectId | Mongoose models with embedded fields | Tables, child tables, FKs; retain legacy IDs initially | High: schema normalization and client/API compatibility |
| Embedded address/order snapshot/items | Embedded Mongoose subdocuments | Address table plus immutable order snapshots; order item child rows | High: preserving historical snapshots and query semantics |
| Mongoose populate | refs and populate calls | joins/repository query projections | Medium-high: broad query/service rewrite |
| Mongo aggregation | analytics/review/search fallback pipelines | SQL aggregates, CTEs, JSONB operators, materialized views as measured | High: parity and performance for every pipeline |
| Conditional atomic `$inc` / reserve stock | reservation and refcount service updates | guarded `UPDATE ... RETURNING`, transactions, row locks, constraints | High: concurrency tests and contention/deadlock behavior |
| Mongo sessions / `withTransaction` | invoice, order creation, wallet, route assignment, version paths | PostgreSQL transactions and isolation; transactional outbox | High: preserve idempotent external side effects |
| Compound/unique/sparse indexes | Mongoose schema indexes | unique/partial indexes and check constraints | Medium: clean existing data before constraint creation |
| TTL indexes | OTP/session/preferences/telemetry/event records | scheduled retention worker or partition retention | Medium: expiration timing differs; retain semantics explicitly |
| Geolocation fields and route geometry | numeric lat/lng, encoded polyline, no 2dsphere confirmed | numeric columns + PostGIS geography/geometry when required | Medium; determine real query requirements first |
| Text/vector search | Mongo text/aggregation plus Qdrant and Algolia integrations | PostgreSQL FTS/trigram for basic text; retain/rebuild vector/search index | Medium-high; ranking parity and optional integrations |
| Cloudinary references and video lifecycle | URLs/public IDs and cleanup records | `file_objects` metadata + storage adapter/outbox cleanup jobs | High: media copy, URL compatibility, orphan/retry logic |
| BullMQ/Redis jobs | Redis queue state and worker code | Keep BullMQ/Redis initially; durable DB outbox for critical enqueue intent | Medium-high; job replay/duplicate semantics |

## File storage decision

| Option | Advantages | Tradeoffs / operational needs | Fit here |
|---|---|---|---|
| PostgreSQL `BYTEA` | Transactional row-level metadata and bytes; simple small-object handling | DB/WAL/backups grow rapidly; larger backup/restore and vacuum costs; streaming and CDN harder | Not recommended for product media or KYC documents; perhaps only tiny bounded artifacts after measurement. |
| PostgreSQL Large Objects | Streaming API and large-object support | Separate lifecycle/ACL/backup complexity; easy orphaning; app/tooling less transparent | Not recommended for this migration. |
| Persistent filesystem | Simple, fast, controlled path; easy local server deployment | Single-node coupling, permissions/path traversal, backup consistency, shared storage for replicas, capacity/restore planning | Acceptable on dedicated mount for one server if operational controls are established. |
| Self-hosted S3-compatible store (e.g. MinIO) | Object keys/API, multi-app compatibility, scalable media delivery and lifecycle policies | Additional service, disks, credentials, monitoring, upgrades, redundancy and off-site backup | Preferred if multiple API instances, significant media growth, or easier media replication is needed. |

Suggested metadata table fields: `id`, `storage_key`, `original_filename` (sanitized), `mime_type`, `file_size`, `checksum_sha256`, `storage_location`, `owner_type`, `owner_id`, `visibility`, `created_at`, `updated_at`, `deleted_at`. Add uploads state and scan/processing metadata only if the chosen workflow needs it. Never store raw KYC document bytes or secrets in logs.

Proposed directory/key namespaces should follow verified types: `products/`, `profiles/`, `reviews/`, `delivery/kyc/`, `delivery/proofs/`, `temporary/`. Category media should not get a namespace until the current source of category images is resolved. `backups/` must be on a separate protected/off-host target, not inside public file serving.

## Migration phases and gates

Each phase must remain independently reviewable and reversible. Do not delete the source database, Redis queues, Cloudinary objects or legacy URLs until the rollback window has passed and independent backups have been restore-tested.

| Phase | Work and likely files/modules | Dependencies and risks | Tests / acceptance | Rollback |
|---|---|---|---|---|
| 0. Baseline and inventory | Audit all `backend/src/models`, repositories/services/controllers, `backend/src/scripts`, web/mobile API consumers, deployment configs; create count/size/index/URL inventory using approved read-only production access | Requires deployment owner access; identify undocumented jobs and exact collections | Signed inventory and query/workflow catalog; backup snapshot restore verified | No runtime changes |
| 1. PostgreSQL infrastructure | New infra config, Compose/dev config, secrets templates, health checks, TLS, resource limits, backup target | Disk, memory, connections, extensions, security, operations | Provisioned test/staging DB; connection, restore and failover runbook | Remove isolated target; source untouched |
| 2. Schema and repositories | New SQL migrations and PostgreSQL repository layer; begin core entities in bounded modules (`users`, `catalog`) | ID mapping, constraints, indexes, query parity | Contract tests and representative query plan; seed/fixture parity | Disable target repositories; Mongo still source |
| 3. Export and transforms | New versioned export/import scripts, checkpoints, checksums; never modify old backup/migration scripts blindly | PII protection, snapshot consistency, ObjectId refs and mixed legacy shapes | Repeatable dry run; counts, nulls, checksums, FK reconciliation | Discard target database only after approval and ensure it is isolated/test data |
| 4. Shadow reads / dual-write | Module-specific service/repository changes; transactional outbox for cross-store events | Dual-write inconsistency and write ordering; avoid naïve synchronous writes | Compare canonical normalized read results; discrepancy threshold zero for critical data | Feature flag back to Mongo reads/writes; replay outbox or reconcile |
| 5. Files and media adapter | Backend media adapter, metadata model, upload routes/controllers; web `FileUpload` and media components; Android profile/review/admin/KYC upload and `SmartImage` | Large transfer, auth, MIME validation, KYC privacy, legacy URL compatibility, orphan handling | Copy checksums/counts; upload/replace/delete/retrieve auth tests; old URLs stay valid | Keep Cloudinary as read fallback and keep its objects through window |
| 6. Business modules | Orders/payments/inventory, delivery/wallet, support/reviews, notifications/audit modules and their `backend/src/domains/**`, models, services, controllers | Highest transaction/concurrency and historical data complexity | Concurrency, checkout, idempotency, ledger reconciliation, API contract parity | Per-module feature flags; pause writes only under rehearsed cutover plan; Mongo remains restorable |
| 7. Queue and derived indexes | Preserve BullMQ initially; bridge critical DB writes with outbox; rebuild Qdrant/Algolia indexes from canonical PostgreSQL | Duplicate jobs, job state retention, eventual consistency | Replay/rebuild and consumer idempotency tests; queue failure/restart drills | Re-enable old source event generation and drain/replay safely |
| 8. Web and Android verification | Keep stable API DTOs; update URL handling only when API has backward-compatible response; verify cached image invalidation | App store version skew and stale installed Android clients | Web checkout/admin smoke; supported Android versions upload/display/checkout and offline behavior | Backend supports old and new media URL formats during rollback window |
| 9. Staging cutover rehearsal | Production-like copy, load test, restore drill, runbook, freeze window plan | Capacity, downtime, final delta, external payment side effects | Timed end-to-end rehearsal, reconciliation zero, approved RPO/RTO | Rehearse abort at every cutover step |
| 10. Production cutover | Snapshot and final delta, short controlled write pause or proven change-data capture, route API to PostgreSQL, monitor | Avoid split-brain and duplicate payments/orders; rollback writes cannot simply be discarded | All gates below; business owner sign-off after evidence exists | Keep Mongo read-only and current backup; reverse routing only with reverse-sync or controlled write pause/reconciliation |
| 11. Retirement | Remove Mongo/Cloudinary/AWS only after retention and rollback window | Old clients, scheduled jobs and stale API consumers | Dependency, endpoint and cloud-account inventory cleared; archive verified backups | Retain restorable snapshots and documented recovery capability |

### Required code areas (initial map)

- Database bootstrap/config: `backend/src/utils/database.ts`, `backend/src/config/database.ts`, startup and `backend/src/createApp.ts`.
- Models/services: `backend/src/models/**`, domain repositories/services/controllers under `backend/src/domains/**`, plus cross-domain `backend/src/services/**` and `backend/src/controllers/**`.
- Critical workflows: order builder and payment/order operations, inventory reservation, invoice counter, wallet/settlement, delivery assignment, outbox/idempotency, video cleanup.
- Uploads: `backend/src/domains/uploads/**`, `backend/src/domains/media/**`, `backend/src/routes/admin.ts`, `backend/src/routes/deliveryAuth.ts`, `backend/src/controllers/deliveryKycController.ts`.
- Web: `frontend/src/components/FileUpload.tsx`, image components, product/admin/profile/review pages and `frontend/src/store/api.ts`.
- Android: profile, review, admin product create/edit, delivery KYC and `SmartImage` plus API URL configuration.
- Deployment: root Compose and production/development Compose files, Dockerfiles, environment templates, CI/deployment manifests and backup scripts.

## Testing and validation plan

Run these after each implementation phase in isolated test/staging environments; these are plans, not claims that tests were run.

1. Connection, schema migration up/down/reapply, index/unique/check/FK validation, transaction rollback, backup/restore, connection pool saturation and restart recovery.
2. Export/import row/document counts, stable ID and relationship checks, sums/totals, payment/order status distribution, nullable/malformed legacy fields, checksums for files, duplicate/unique conflicts, randomized sampling plus full critical-table reconciliation.
3. Concurrent inventory reservation/release/commit, order creation rollback, invoice number uniqueness, payment callback idempotency under retries, delivery assignment races, wallet/COD ledger reconciliation, outbox duplicate/replay tests.
4. Media upload format/size validation, MIME spoofing, auth/role access, upload interruption, deduplication, retrieval, replacement, deletion, cleanup retry and authorization for private KYC files. Verify old product/profile/review/KYC references still render.
5. API contract regression: login/session, products/catalog, cart, checkout, historical orders, refunds/payments, delivery lifecycle, support, admin management, notifications. Web and supported Android release builds must use the same canonical backend and preserve older-client compatibility for the rollout window.
6. Queue worker restart/replay, Redis outage, derived search/vector rebuild, cache loss, observability alerts and load tests based on baseline traffic.
7. Failure drills: DB fail/restart, filesystem/object-store full, primary host/disk loss, backup credentials unavailable, network partition, restore onto clean infrastructure. Record achieved RPO/RTO rather than promise them.

**Cutover acceptance:** verified recent off-host backup and restore; no unexplained reconciliation differences; stable order/payment/inventory invariants; all active API clients pass; media checksums and permissions verified; queues replay safely; dashboards and rollback owner staffed; no secret/client DB access; measured capacity headroom; written business approval. Keep old stores intact and read-only throughout a defined rollback period.

## Deployment, backup, recovery and rollback

- Use separate PostgreSQL roles for migrations, application runtime and read-only reporting. Require TLS, network allowlists, encrypted disks, managed secrets, connection pooling, least privilege and audited access.
- Take consistent logical backups plus WAL archiving/point-in-time recovery where operationally supported. Copy encrypted backups to a separate failure domain (different host/account/site); enforce retention and periodic restore drills. If media is stored separately, back up object metadata and file bytes with checksums and a consistent inventory manifest.
- Define business-approved RPO and RTO before sizing. Monitor database/file disk growth, inode use, WAL, queue depth, connection pool, error rates, backup age, failed backups and restore-test age. Alert before full disk; test crash recovery.
- Store database/files/backups on separate disks or failure domains. A backup on the application server does not protect against server, theft, fire, ransomware or disk failure.
- Before cutover, capture a source snapshot and record exact counts/checksums; stop or safely capture writes for final delta; route API traffic; validate immediately. Prevent simultaneous writable sources.
- Rollback to Mongo requires a tested way to preserve writes created after cutover: reverse replication/dual-write or a controlled write freeze and reconciliation. Simply changing the connection string loses post-cutover changes and can duplicate external side effects. Keep Cloudinary assets and old API-compatible URLs during the rollback period.

## Complexity estimate by module

| Module | Estimate | Main reason |
|---|---|---|
| Users/auth/addresses | High | Embedded addresses/preferences, auth behavior, unique keys and mobile compatibility |
| Catalog/products/media | High | Flexible media shape, full-text/semantic search, URL and Cloudinary transition |
| Cart | Medium | User/product references and item snapshots; contract compatibility |
| Orders/payments/inventory | Very high | Atomicity, idempotency, concurrency, provider callbacks, financial reconciliation |
| Delivery/routes/wallet/COD | Very high | Assignment races, location/route semantics, ledger correctness and embedded histories |
| Reviews/support | Medium | Straight relational fit but ID cleanup and unique/index parity |
| Notifications/preferences/queues | High | Mixed durable/ephemeral state, TTL/retention, push provider and BullMQ semantics |
| Analytics/voice/experiments | Medium-high | Aggregation and potentially large event volume; retention/partition decisions need measured data |
| Qdrant/Algolia/Kafka integrations | Medium-high | Derived state rebuild, enablement inventory and event replay correctness |

No time estimate is defensible until dataset sizes, active module usage, legacy shape rates and production deployment topology are measured.
