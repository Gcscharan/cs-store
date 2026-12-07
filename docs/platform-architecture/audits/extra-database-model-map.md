# Persistence model, relation and transaction map

**Scope:** backend model/schema inventory, Mongo relationship references and unique indexes, PostgreSQL migrations/repositories, and representative transaction boundaries. This is a static source audit, not a live database schema inspection. Index creation and migration execution were not run.

## Inventory and evidence limits

The backend source scan found 57 Mongoose model declarations, 11 SQL migration files defining 19 PostgreSQL tables, plus repository/migration/import/reconciliation code under `backend/src/postgres`. The initial directory-wide query covered 348 `.ts`/`.sql` candidates in `models`, `postgres` and domain folders including tests; the explicit non-test source inventory ledger contains 297 files, including service/migration/repository code outside model declarations. A focused review was performed on the central commerce, identity, delivery and payment schemas and all 11 SQL migration definitions. The companion ledger distinguishes focused reads from source inventory scans. It does not claim every model field and consumer was exhaustively traced.

Mongo references are Mongoose `ref` metadata and application-level ObjectId relationships, not relational foreign keys. Except where a service executes a Mongo session transaction or a schema has a unique index, the database does not enforce cross-document referential integrity. Deletion/cascade behavior must be inspected per service.

## Active ownership picture

### MongoDB business documents

Mongo is connected in `backend/src/config/database.ts` through `connectDB()` using `MONGODB_URI`. It owns most commerce and operational records: `Product`, `Cart`, `Order`, delivery/routing, inventory, payment, ledger, notification, review, support and analytics models. `User` also remains a Mongo model and is read or mutated by multiple identity/delivery/admin controllers.

### PostgreSQL relational domains

Postgres is lazily pooled in `backend/src/postgres/pool.ts` and has 11 ordered migrations:

1. `media_objects`
2. migration checkpoints and staged legacy documents
3. `pincodes`
4. migration error ledger
5. notification health snapshots
6. legacy image archive
7. product/category preference tables
8. user device tokens
9. search sessions
10. relational identity tables (`app_users`, addresses, OAuth identities, delivery profiles/documents)
11. OTP and pending-registration challenge tables

The strongest active relational ownership is identity authentication: `backend/src/middleware/auth.ts` verifies a JWT then reads the active user/role from `IdentityRepository` in PostgreSQL. But Mongo `User` reads/writes remain in `domains/identity/controllers/authController.ts`, delivery auth/controllers, admin code, address/controller paths, and other services. This is a hybrid boundary, not a completed Mongo-to-Postgres migration. Reconciliation/import/staging utilities exist, but their presence does not prove all records were migrated or dual writes are consistent.

Some bounded PostgreSQL domains are directly called from app code: media upload uses `PostgresMediaRepository`; preferences, device tokens, search sessions, notification health snapshots and pincode store have Postgres repository paths. Mongo equivalents also exist for some concerns (e.g. preference models, Pincode model, device token models), so storage ownership is path-specific.

## Entity relationship map (Mongo application references)

```text
Mongo User ──< Cart (unique userId; cart items embed productId refs)
Mongo User ──< Order (order embeds item/address snapshots; item productId refs)
Order ── Product (embedded order-line productId refs)
Order ── DeliveryBoy/User (assigned rider, history, proof and OTP issuer)
Order ──< InventoryReservation >── Product (unique orderId + productId)
Order ──< InventoryAdjustment >── Product (embedded restoration items; unique idempotency key)
Order ──< PaymentIntent ──< LedgerEntry / RefundRequest / recovery audits
Order ──< OrderEvent / DeliveryAttempt / CodCollection / SupportRequest
Route ──< Order IDs; Route ── DeliveryBoy
DeliveryBoy ──< DeliveryEarning / WalletTransaction / SettlementHistory
WalletTransaction ── Order; SettlementHistory ── WalletTransaction IDs
User ──< Review (string IDs rather than Mongoose refs in inspected schema)
User ──< Notification / PushReceipt / DeviceToken and support requests
```

Order embeds delivery address and item snapshots to preserve order-time values; Product/User references are not live joins enforced by Mongo. `CodCollection`, `Payment`, `PaymentIntent`, `Order.paymentStatus`, nested legacy order payment-intent fields, and `LedgerEntry` coexist. Several representations can refer to the same payment lifecycle and require synchronization by services. Order also has `deliveryBoyId` and `deliveryPartnerId` compatibility references and both item `qty`/`quantity` and price aliases (see order audit).

## Important unique and retention constraints

The following are high-impact invariants found in schema definitions:

| Entity | Constraint / index | Purpose and limit |
|---|---|---|
| User | unique phone; sparse unique referral code | Mongo identity uniqueness; email is indexed but was not shown as unique in reviewed schema. |
| Cart | unique `userId` | One persisted cart per user document. |
| Order | unique `(userId,idempotencyKey)` and partial unique `(userId,cartHash,createdAt)` | Creation dedupe; cart hash uniqueness is time-shaped but `createdAt` is part of key, so it does not itself express a rolling five-minute uniqueness window. |
| InventoryReservation | unique `(orderId,productId)` | One reservation row per product/order. |
| InventoryAdjustment | unique `uniqueKey` | Makes restoration adjustment idempotent at this record boundary. |
| PaymentIntent | unique `idempotencyKey`; unique `(orderId,attemptNo)` | Attempt uniqueness and request dedupe; additional partial scanner indexes select nonterminal/missing-gateway-order rows. |
| LedgerEntry | unique `dedupeKey` and additional event-specific compound uniqueness | Append/dedupe payment events. |
| RefundRequest | unique idempotency key | Prevent duplicate refund request from a repeated caller key. |
| WebhookEventInbox | unique dedupe key | Event replay/idempotency boundary. |
| CodCollection | unique `orderId` | One immutable collection per order. |
| Route | unique `routeId` | Route identifier uniqueness; orderIds themselves are array refs without a unique cross-route constraint. |
| OrderEvent / ProcessedEvent / OutboxEvent | event-ID uniqueness; processed event `(eventId,consumerName)` unique | Delivery and consumer idempotency anchors. |
| DeliveryAttempt | unique `orderId` in reviewed schema | Despite attempt-like naming, this model does not allow multiple rows per order; verify intended attempt history representation. |
| Postgres identity | unique phone; referral code unique; FK self-reference for referrer | Relational identity constraints. Address/OAuth/delivery child rows cascade on user deletion; position unique per owner. |
| Postgres media | owner/purpose/checksum and owner/idempotency unique indexes | Deduplication scoped by owner/purpose or owner/key. |

TTL indexes exist for selected transient/retention data (e.g. user device tokens 90 days, processed events 30 days, push receipts 3 days, notification-health snapshots 7 days, delivery socket events 24 hours and preference rows 90 days). TTL deletion is asynchronous Mongo cleanup, not an exact deadline or a legal retention policy. Verify every TTL field's expected freshness and whether referenced records can outlive their parent.

## Transaction boundaries and concurrency

### MongoDB

The codebase uses `mongoose.startSession()` and `withTransaction()` in key order, inventory, payment, refund, assignment, invoice and wallet operations. Examples include `orderBuilder.ts`, `inventoryReservationService.ts`, `orderStateService.ts`, `orderAssignmentController.ts`, `paymentIntentService.ts`, `webhookProcessor.ts`, `refundService.ts`, `invoiceService.ts`, `inventoryReservationSweeper.ts` and `riderWalletService.ts`. These transactions protect participating Mongo writes only. They cannot atomically commit a PostgreSQL mutation or an external Razorpay/Google/media/push call.

Concurrency protection is operation-specific: conditional Mongo updates, unique indexes, optimistic version fields, idempotency records and session transactions coexist. Some route assignment variants explicitly fall back to nontransactional work when transactions are unavailable. Do not generalize transaction guarantees from one service to all writers. Runtime replica-set/topology transaction support was not tested.

### PostgreSQL

`IdentityRepository` uses explicit `BEGIN`/`COMMIT`/`ROLLBACK` when it owns a `PoolClient` for OAuth linking, address mutation and delivery profile changes. Address/profile mutations lock the `app_users` row (`FOR UPDATE`) and rewrite child records in that transaction. Identity `find` uses `REPEATABLE READ READ ONLY` when it owns a connection, then loads user, address, OAuth and delivery data. Child tables have real FK constraints and cascading deletes; this differs from Mongo's application-managed relationships.

`Pool` is shared/lazy. Cross-database workflows have no distributed transaction. For example, JWT authorization may read PG identity while user/order ownership or rider operational data is read from Mongo. A partial commit, stale identity, missing Mongo profile, or identifier reconciliation error can surface across this boundary. Migration scripts stage Mongo source JSON into Postgres and expose checkpoints/errors/reconciliation; this is migration plumbing, not proof of canonical Mongo-to-PG cutover.

## Findings and follow-up questions

1. Define canonical identity storage and transition for each endpoint. Middleware uses PG identity; multiple account/delivery code paths still use Mongo `User`. Specify ID mapping and reconciliation/SLA.
2. Confirm which duplicated Mongo + PostgreSQL entities are active authorities versus legacy/staging: pincodes, user preferences, device tokens, search sessions, notification health, media and user identity.
3. Review key invariants that Mongo cannot enforce across refs: delete behavior for users/products/orders, route order uniqueness across routes, and cleanup of payment/event children.
4. Verify Mongo deployment transaction capability and identify code paths that intentionally continue without transactions.
5. Inspect actual deployed indexes for drift. Source declarations do not confirm index creation completed; startup may skip review index initialization and migration scripts must have run.
6. Clarify whether unique order cart hash is intended to enforce a rolling time window: current compound key includes timestamp.
7. Validate `DeliveryAttempt` unique-per-order against multi-attempt delivery lifecycle expectations.
8. Set privacy/retention policy for TTL-backed audit, event, tracking and user-preference records.
9. Add a data ownership matrix and cross-store consistency strategy before claiming the PostgreSQL migration complete.

## Reviewed-source ledger

The companion `extra-database-model-map-coverage.json` contains the scanned inventory of model declarations, SQL migrations and Postgres repository files, plus a smaller explicit list of linearly reviewed schema/repository files. Test files were inventory-counted when included by the query but not treated as production entities. No database was queried and no migrations/index creation were run.
