# VyaparSetu Storage Audit

**Scope:** source and checked-in configuration audit, 1 December 2026. This is not a live production inventory. No database contents, secret values, Cloudinary account, AWS account, or server disks were queried. Findings are tagged by evidence type; runtime values and data volumes remain to be verified.

## Executive summary

- **Confirmed by source code:** the Express/TypeScript backend uses MongoDB through Mongoose as its primary application database. Several services use Mongoose sessions/transactions, so a replica set is required for those workflows. The checked-in development Compose file configures a single-node replica set.
- **Confirmed by source code:** Redis is used by BullMQ, rate limiting/idempotency, cache and notification/socket integrations. Startup code declares Redis mandatory, and BullMQ has separate ioredis connections.
- **Confirmed by source code:** Cloudinary is the implemented remote media store for images, product videos and delivery KYC uploads. MongoDB stores URLs/public IDs and other references; files are not written to a backend upload directory by these handlers.
- **AWS:** no AWS service client or active S3 implementation was found in backend application source. S3 setup and presigned-upload guidance in `backend/README.md` is legacy/inconsistent with current source. An AWS SDK-related nested lockfile occurrence is not evidence of service use. AWS account usage remains **unknown**.
- **Other stores:** Qdrant vector search is actively implemented behind its own client. Algolia and Kafka dependencies exist; source contains Algolia integration and an optional Kafka tracking stream, but whether these are enabled in the deployed environment is runtime verification required. These are not substitutes for the transactional database.
- **No PostgreSQL migration is present:** no PostgreSQL driver/ORM or SQL migration path was found in the application manifests/source reviewed. MongoDB remains the current system of record.
- Local Compose uses named volumes for MongoDB and Redis. This is persistent across ordinary container recreation, but not a backup and not protection from host/disk loss. Compose does not define a local upload volume because current upload handlers stream to Cloudinary.

## Evidence labels and coverage

“Confirmed by source code” means a checked-in code path directly demonstrates behavior. “Confirmed by configuration” means a checked-in config or environment template declares it, not that the production value is set. “Runtime verification required” means enabled state, volume, account, dataset, size, backup and service health require inspection of the target deployment. “Legacy/apparently unused” means documentation/config clues lack an implementation path in the scanned source.

Inspected: `backend/src` database/config/model/repository/service/controller/upload/job paths; root and backend package manifests; web and Android upload/media consumers; Compose variants and root environment templates; CI/deployment/config inventory; backup/migration script names and selected migration code paths. Tests were searched for relevant behavior but not executed. The repository has a large set of scripts and documents, some of which contain old example commands and hard-coded connection strings; they are not treated as proof of runtime configuration. Complete production data-volume and cloud-account inventory is unavailable from repository evidence alone.

## Current storage architecture

| Provider | Purpose | Actual usage | Data stored / confidence |
|---|---|---|---|
| MongoDB + Mongoose | Application system of record | **Confirmed by source code/configuration**: `connectDB`, Mongoose models, repositories/services; `MONGODB_URI`; local Compose `mongo:7.0`, `mongodb_data`, `rs0` | Users, products, orders, payments, carts, delivery, inventory, review, notification, audit/analytics, preferences and operational records. Runtime dataset and production topology unknown. |
| Redis | Queue, cache, coordination and ephemeral state | **Confirmed by source code**; `REDIS_URL`; Compose Redis 7 with `redis_data` | BullMQ queue/job state; cache keys, idempotency, rate-limit and socket/notification related state. Exact key inventory/retention depends on call sites and deployment. |
| Cloudinary | Uploaded media storage, delivery/transformation | **Confirmed by source code**: SDK config and `upload_stream`/uploader calls in backend | Product/profile/review images, product videos, delivery KYC image documents. Production account contents/retention unknown. |
| Browser localStorage / Android AsyncStorage | Client-side persistence | **Confirmed by source code**: frontend auth slice; customer app Redux persistence | Browser auth/session state and Android persisted app state/cache. These are device/browser-local, not server-of-record data; enumerate keys and logout clearing behavior during privacy review. |
| Local filesystem | App static assets and transient processing | **Confirmed by source code/configuration** for checked-in assets, image buffers and generated documents; no persistent upload directory implementation found in upload routes | Repo assets and runtime temp/in-memory buffers. Local application uploads being persisted to disk: not confirmed. |
| Qdrant | Vector search index | **Confirmed by source code**: `qdrantClient`, `vectorSearchService`, jobs | Product embeddings/index points likely; actual collection, data and endpoint runtime require verification. Rebuild/sync path exists in jobs. |
| Algolia | Search integration | Dependency and source integration present; active provider configuration **runtime verification required** | Search index may be external; source-level query/index behavior must be reviewed when planning removal. |
| Kafka | Optional tracking event stream | Source supports a Kafka driver selected by configuration; **runtime verification required** | Tracking/event stream only when selected; default driver and broker state depend on runtime config. |
| PostgreSQL | Proposed target only | **No active implementation found** in package manifests/app source inspected | None confirmed. |
| AWS (S3, EBS, RDS, DynamoDB, CloudFront, Amplify, other) | Possible historical/deployment service | **Legacy/apparently unused** for application data in checked-in source; runtime cloud account unverified | No current AWS service interaction or client found. S3 README samples are not proof. |
| Firebase Storage / GCS / Supabase Storage | Potential providers searched | No storage SDK/provider implementation found in relevant source/manifests | None confirmed. Firebase Analytics/Messaging packages do not establish Firebase Storage use. |

### AWS usage findings

`backend/README.md` documents `AWS_REGION`, access-key variables, an S3 bucket, a nonexistent/absent `dist/services/s3Service` example, and a presigned upload flow. The present backend manifest does not declare an AWS S3 SDK as a direct dependency, and source search found no S3 client or AWS service calls. Therefore S3, EBS, RDS, DynamoDB, CloudFront and Amplify are **not confirmed as used by the application**. AWS account resources, infrastructure-level disks/backups, CI secrets and deployed binaries were not observable and require runtime/account verification. The lockfile's transitive/nested AWS credential package is not enough to claim usage.

### Cloudinary findings

`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` are declared in templates. Backend `cloudinaryService`, `MediaImageService`/`CloudinaryProvider`, `imageService`, upload routes, admin video alias and delivery KYC controller contain active SDK operations. Images and videos are streamed from in-memory Multer buffers. KYC documents use an authenticated Cloudinary resource type; delivery documents are persisted as URL/public ID references in the delivery profile. Profile/review uploads call the general authenticated `/api/uploads/cloudinary` handler, which stores the result remotely and returns URL fields. Product uploads are then saved as product image/video references by product management flows. The actual Cloudinary account, privacy delivery method, quota, backups and old objects need runtime verification.

## File upload and retrieval inventory

| File type | Upload endpoint | Current storage | Database reference | Retrieval flow / consumers |
|---|---|---|---|---|
| Product/catalog image(s) | `POST /api/uploads/images` (mobile); `POST /api/uploads/cloudinary` (web `FileUpload` and mobile profile/review legacy path); product route also has Multer middleware (`backend/src/domains/catalog/routes/products.ts`) | Cloudinary; image upload uses memory storage and validation/compression | Product `images` array stores public ID, transformed variant URLs and dimensions; carts/orders may snapshot image URL; review image URL list | API returns URLs/refs; web uses product image components/Cloudinary optimization; Android uses `expo-image`/Cloudinary URL and other image components. Full production usage needs trace against current stored records. |
| Product video | `POST /api/uploads/video`, `POST /api/admin/upload/video`; admin create/edit screens. Admin flows also reference videos in product records | Cloudinary `resource_type: video`; Multer memory storage | Product `videos` URLs/public IDs; `VideoRegistry`, `TemporaryUpload`, `PendingDeletion` track hash, refcount and cleanup | API returns URL/thumbnail; web/product details and mobile admin/product consumers display URL. Cleanup service deletes Cloudinary videos. |
| Delivery KYC document (Aadhaar front/back, PAN, selfie) | `POST /api/delivery/kyc/upload` with `document` and `documentType` | Cloudinary authenticated image resource in `delivery/kyc/<deliveryBoyId>` | DeliveryBoy `kyc.documents[]`: type, URL, public ID and upload time | Delivery screen uploads; admin KYC review and delivery profile consume references. Backend upload requires authenticated delivery role; access rules for retrieval/Cloudinary delivery need runtime/security review. |
| Customer/profile image | `POST /api/uploads/cloudinary` (mobile sends base64 JSON; handler explicitly supports it; web `FileUpload` sends base64 JSON) | Buffer in process then Cloudinary | User `avatar` URL field | Web/mobile render image URL; mobile `SmartImage` also contains a hard-coded Cloudinary cloud name for a direct URL construction path. This is a client-side provider coupling. |
| Review image | `POST /api/uploads/cloudinary` followed by review submission | Cloudinary | Review `images[]` URL strings | Web and Android review views render URL. Upload handler authenticates; review ownership/authorization is separate from media storage. |
| Delivery proof photo/signature | `Order` schema has delivery proof URL/photo URL/signature reference fields | Upload producer/storage path not established by inspected routes; runtime/code-path audit required | Order embedded delivery proof references | Order/delivery consumers may display stored URL. Marked **unknown** until all delivery proof capture code is traced end to end. |
| Category image | No dedicated category model/upload endpoint found; categories appear as product enum/string values | Not established; might be static asset or legacy URL | No category collection/model confirmed | Android bundled category images and web static/mock assets exist; production source of any category media needs runtime/data verification. |
| Local static images/icons | No API upload | Repository public/assets and Android bundle | Not applicable | Served as app bundle/static assets; these should remain in build artifacts, not migrated as user-uploaded media. |

**Authentication and consistency:** upload routes use `authenticateToken`; delivery KYC additionally requires delivery role, admin video alias requires admin. Upload to Cloudinary and saving product/profile/review references are separate requests/operations, so failures can leave orphaned remote objects or references to missing objects. Video workflow has explicit temporary-upload and delayed deletion models, but normal image upload does not show equivalent cleanup in the inspected path. Cloudinary deletes are explicit for video cleanup; image replacement/deletion cleanup was not established. The KYC controller stores private/authenticated content, but a signed or proxy retrieval flow was not fully established. Product and media API paths differ between web/mobile and some callers refer to endpoints (`/products/upload-url`) for which no live implementation was confirmed; treat contract validation as a migration prerequisite.

Base64 is used as an upload transport format for profile/review/general images; the backend decodes it to an in-memory `Buffer` before sending it to Cloudinary. No evidence was found that uploaded file bytes are persisted as Base64 inside MongoDB. Android Redux persistence uses AsyncStorage; browser auth state uses localStorage. Web/Android bundles also include static assets and image placeholders. These client stores and bundled files are not part of the server database migration.

## Database collections and migration inventory

Mongoose model files under `backend/src/models` (default collection naming is Mongoose-derived unless an explicit collection option exists). This is the **source model inventory**, not proof every collection exists in the deployed database. Models embedded in parent documents are not separate collections.

| Source model(s) | Purpose / approximate schema | Relationships and migration notes |
|---|---|---|
| User, PendingUser, Otp, UserSession | Identity, registration staging, OTP and short-lived conversational session | User embeds addresses/preferences/profile; unique/index/TTL semantics. Split user/address/preferences where independent lifecycle demands. Password hashes must be preserved/rehash-compatible. |
| Product, ProductVersion, ProductClick, Coupon, Pincode, Cart | Catalog, history, analytics clicks, discounts, delivery postal coverage and customer cart | Product includes embedded translated fields, image/video refs, tags and embedding; cart embeds item snapshots and references User/Product. Normalize catalog/category only where separate lifecycle exists; JSONB for optional translation or truly flexible data only. |
| Order, OrderEvent, Payment, InvoiceCounter, OutboxEvent, ProcessedEvent | Orders and embedded items/address/history, payment provider records, invoice numbering, outbox and deduplication | Critical monetary and idempotency data. Model line items, history, payment attempts and outbox as relational child tables; transaction boundaries and unique idempotency keys are mandatory. |
| DeliveryBoy, Route, DeliveryAttempt, DeliveryEarning, CodCollection, SettlementHistory, RiderWallet, WalletTransaction | Delivery identity/KYC, route and assignment state, attempts, earnings, COD, settlements and ledger | Order/user relationships; location and route data; use PostGIS only if real geospatial predicates require it. Keep append-only financial/event histories. |
| InventoryReservation, InventoryAdjustment, LowStockNotification | Inventory reservation lifecycle, adjustments and alerts | Product/order references, uniqueness and atomic concurrency. SQL row locks/check constraints/transactions; never import stale reservations as active without reconciliation. |
| Review, SupportRequest, AuditLog | Customer review, support inbox and audit records | Unique review per product/user; references to user/order. Audit retention and immutable semantics require explicit policy. |
| Notification, NotificationAudit, NotificationHealthSnapshot, DeviceToken, UserDeviceToken, PushRetry, PushReceipt, BulkNotificationJob, UserPreference, UserCategoryPreference | In-app/push delivery, token/preferences, retry, aggregate health and bulk job state | Mix of durable business events and expiring operational records. TTL semantics require scheduled deletion/partition retention in SQL. External push tokens remain references, not file storage. |
| VoiceCorrection, VoiceMetrics, Experiment | Voice input correction metrics and experiments | Aggregation-heavy analytics; preserve raw/event lineage and retention. Consider PostgreSQL partitioning or separate analytics store if measured volume warrants. |
| VideoRegistry, TemporaryUpload, PendingDeletion | Cloudinary video hash/refcount and staged/delayed deletion metadata | Keep durable metadata in relational DB; enforce uniqueness and deletion workflow consistency with file store. |
| DeliverySocketEvent | Short-lived delivery socket events | TTL index (24h); likely durable queue/cache alternative or time-partitioned/retention table depending replay needs. |

Additional model filenames discovered: `BulkNotificationJob`, `CodCollection`, `DeliveryAttempt`, `DeliveryBoy`, `DeliveryEarning`, `DeliverySocketEvent`, `DeviceToken`, `Experiment`, `InventoryAdjustment`, `LowStockNotification`, `NotificationAudit`, `NotificationHealthSnapshot`, `PendingDeletion`, `ProcessedEvent`, `PushReceipt`, `PushRetry`, `SettlementHistory`, `UserDeviceToken`, `WalletTransaction`. All listed `backend/src/models/*.ts` non-test files were searched for model declarations; exact effective collection names, indexes, population graph, live row counts, and legacy unmodeled collections must be captured from the connected database before design sign-off. No dataset size estimate is available from code.

### MongoDB behavior and PostgreSQL mapping

Confirmed MongoDB-specific behavior includes Mongoose `populate`/ObjectId relationships, embedded subdocuments, aggregation pipelines (metrics, search fallback, reviews, popularity/ops), atomic `$inc` and conditional updates for reservations/refcounts, sessions and `withTransaction`, compound/unique indexes, and TTL indexes (OTP, pending registration, user/device preferences, sessions, notification telemetry and push receipts). No GridFS or change-stream use or `2dsphere` index was found in the reviewed `backend/src` search. Location fields are numeric lat/lng and route geometry; route/geospatial query needs must be checked before choosing PostGIS. PostgreSQL equivalents: foreign keys and join tables; relational child tables plus JSONB only for intentionally flexible payloads; `UPDATE ... WHERE ... RETURNING`, row locks and serializable/retryable transactions; SQL aggregates/materialized views; unique/check constraints; scheduled retention jobs/partition drops; PostGIS if proximity/range queries are confirmed.

## Redis inventory and restart behavior

| Use | Evidence | Failure/restart consequence |
|---|---|---|
| BullMQ queues and job states | `bullmq`, `ioredis`, queue manager, separate queue Redis config | Redis unavailable blocks queue operations; startup/config path calls it mandatory. Persisted jobs survive only if Redis persistence is correctly configured and volume survives. Compose has a named data volume but no explicit AOF/RDB policy. |
| Cache | `redis` client, e.g. auto-translation cache | Cache loss causes misses/recomputation, generally recoverable. |
| Idempotency/rate limiting and coordination | Redis call sites and middleware; other rate limiters may be in-process | Restart can erase idempotency keys/limits, potentially allowing duplicate/replayed operations unless durable DB uniqueness also protects the business write. |
| Socket/notifications | Redis socket adapter and related services are present | Adapter failure can impair cross-process fanout; local process behavior depends on configuration. |

Redis should be considered reconstructible only after identifying durable source-of-truth and replay behavior for every queue. Add explicit persistence configuration, disk monitoring and backup/restore tests if jobs must survive restart. Do not treat Redis volume as backup.

## Data dependency map

```text
Web (Vite) ─┐                       ┌─ Cloudinary (upload and delivery)
Android ────┼─ Express API ─────────┼─ MongoDB (business system of record)
            │                       ├─ Redis/BullMQ (queues/cache/coordination)
            │                       ├─ Qdrant (vector index)
            │                       ├─ optional/configured search & event integrations
            └─ static/bundled files  └─ payment, maps, auth, notification providers
```

Clients do not receive database credentials in the audited upload/media paths. Some Android image code constructs Cloudinary URLs directly; migrate that to API-returned canonical URLs or a stable media URL contract so the same backend contract serves web and Android.

## Reliability risks, unknowns and limitations

- Single-host local disks/volumes improve operator control but create a shared failure domain. Database, uploads and backups on one physical disk can all be lost together. Require separate off-host encrypted backups, retention, restore drills, capacity/IOPS monitoring, disk alerts and documented RPO/RTO.
- MongoDB and Redis Compose volumes are host-local. The checked-in Compose file is development-oriented, not a complete production HA or backup plan. A single Mongo replica-set member permits transaction API use but is not high availability.
- No current upload-to-local-disk implementation was found. Filesystem permissions, path traversal protection, file serving/auth, atomic rename, cleanup and cross-process access are therefore target architecture requirements, not current guarantees.
- Cloudinary availability/quota/network issues affect upload and possibly media delivery. KYC privacy, URL access and key rotation need review against the live account. Orphaned image uploads are possible.
- Exact deployed environment variable values were not read or exposed. `.env` secret values were not inspected. Production providers, actual Redis persistence, MongoDB replica set, Cloudinary account/media count, bucket/cloud resources and backup schedules are **runtime verification required**.
- No live database query was made; collection existence/counts, bytes, indexes in production and data anomalies are unknown. Backups present in repository are not proof of current backup health and must be treated as sensitive data artifacts.
- Large repo audit limits: code/config paths were searched systematically, but not every generated/build artifact or every script was semantically reviewed. Before execution, inventory all production-only deployments, scripts and old clients; verify all API contracts and every stored media URL shape.

## Decisions supported by this audit

Move structured business records to PostgreSQL only after schema and workflow parity are proven. Keep image/video/document bytes out of PostgreSQL by default; use controlled persistent filesystem storage or self-hosted S3-compatible object storage, with metadata and ownership references in PostgreSQL. Preserve static assets in app/web builds. Keep vector search as a separately assessed index with a rebuild path. Do not remove Cloudinary/AWS dependencies or cut over based solely on this report.
