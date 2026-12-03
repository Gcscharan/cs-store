# PostgreSQL data migration plan

## Implemented extraction stage

`backend/src/postgres/stageMongoCollections.ts` reads explicitly named MongoDB collections in `_id` order and stages their Extended JSON documents in PostgreSQL JSONB. It defaults to dry-run; `--apply` is required for writes. Batches (default 250, max 2,000) and checkpoints commit atomically. Source `_id` values are serialized as Extended JSON so ObjectIds and other BSON types remain distinguishable. Upserts make a repeated batch idempotent. Progress logs contain collection/count only. Supply a MongoDB read-only account; the script never performs Mongo writes.

Example from `backend/`:

```sh
npm run migrate:postgres:stage-mongo -- --collections=users,products
npm run migrate:postgres:stage-mongo -- --collections=users,products --apply
npm run migrate:postgres:stage-mongo -- --collections=users,products --apply --refresh
npm run migrate:postgres:reconcile-staging -- --collections=users,products
```

The second command requires configured `MONGODB_URI`, optional `MONGODB_DATABASE`, and `POSTGRES_URL`, with migrations already applied. Start with synthetic/local data. The script is a transport/staging tool only; it does not map, normalize, validate business relationships, or switch application reads/writes.

Use `--apply --refresh` to rescan from the beginning and idempotently upsert existing IDs. This captures source updates whose `_id` sorts before a completed checkpoint; it resets that collection's checkpoint and may restart from the beginning after interruption. Neither mode provides a consistent snapshot or change-data capture, so reconcile against a quiescent/restored source copy before treating staged contents as a migration snapshot.

`migrate:postgres:reconcile-staging` compares the current source IDs and relaxed Extended JSON document contents against JSONB staging in bounded batches. It reports per-collection counts and exits nonzero on missing, extra, or mismatched documents. This validates only transport fidelity; a domain-specific transform still needs its own reconciliation.

## First normalized domain: Pincode

`003_create_pincodes.sql`, `PostgresPincodeRepository.ts`, and `migratePincodesFromStaging.ts` implement a low-risk reference-data slice. Once the Mongo `pincodes` collection has been staged, run `npm run migrate:postgres:pincodes` to validate it without writes; add `--apply` to import. It preserves source IDs, maps `pincode/state/district/taluka`, normalizes whitespace and numeric values, rejects invalid records and duplicate codes, and performs idempotent batch upserts. It does not delete SQL rows absent from the source or mutate Mongo. Three lookup flows can opt in with `PINCODE_STORAGE_PROVIDER=postgres`; the default remains MongoDB and no environment has been switched. Verify source/target counts and API parity before enabling the flag.

After import, `npm run migrate:postgres:reconcile-pincodes` performs a read-only field-by-field comparison of staged and normalized rows, reporting invalid/duplicate sources, missing targets, mismatches and target-only rows. A zero-difference result is required before opting in. It has only been exercised against a synthetic two-row dataset so far.

## Domain migration sequence

1. Capture live collection names, counts, BSON types, indexes, TTLs and source consistency window using read-only access.
2. Define normalized target tables and mapping/validation per collection. No collection may be silently skipped; explicitly classify obsolete/embedded/operational domains and retain source evidence.
3. Stage snapshots and record errors/checkpoints.
4. Transform one low-risk domain at a time using repeatable SQL transactions and stable legacy IDs.
5. Reconcile counts, required fields, references, unique constraints, money totals and workflow invariants before proceeding.
6. Migrate critical domains only after tested transaction/retry behavior and synthetic concurrency coverage.
7. Use controlled write freeze or a proven change-capture/delta mechanism for final synchronization; this initial stager is not a live replication system.
8. Keep source systems untouched through a separately approved cutover and rollback window.

## Source model tracking

The earlier audit counted 47 non-test model files under `backend/src/models`. A broader current-source scan found **58 active Mongoose model registrations**: those 47, 10 additional payment-domain models, and the `ProductRanking` model declared in a job. A matching production collection is not implied. Some models may be operational, embedded, or use explicit collection names; all must be confirmed from schema declarations and a read-only live inventory.

| Model registrations | Status |
|---|---|
| `AuditLog`, `BulkNotificationJob`, `Cart`, `CodCollection`, `Coupon`, `DeliveryAttempt`, `DeliveryBoy`, `DeliveryEarning`, `DeliverySocketEvent`, `DeviceToken`, `Experiment`, `InventoryAdjustment`, `InventoryReservation`, `InvoiceCounter`, `LowStockNotification`, `Notification`, `NotificationAudit`, `NotificationHealthSnapshot`, `Order`, `OrderEvent`, `Otp`, `OutboxEvent`, `Payment`, `PendingDeletion`, `PendingUser`, `Pincode`, `ProcessedEvent`, `Product`, `ProductClick`, `ProductVersion`, `PushReceipt`, `PushRetry`, `Review`, `RiderWallet`, `Route`, `SettlementHistory`, `SupportRequest`, `TemporaryUpload`, `User`, `UserCategoryPreference`, `UserDeviceToken`, `UserPreference`, `UserSession`, `VideoRegistry`, `VoiceCorrection`, `VoiceMetrics`, `WalletTransaction` | Pending; not normalized or imported into domain tables |

No model is silently marked obsolete or complete. Parent models may contain embedded subdocuments; the source inventory and schema declarations must determine whether those become child tables, snapshots, or retained JSONB values.

Additional registrations found outside `backend/src/models`: `DailyReconciliationSummary`, `LedgerEntry`, `PaymentIntent`, `PaymentRecoveryAudit`, `PaymentRecoveryExecutionAudit`, `ReconciliationAuditLog`, `ReconciliationReport`, `ReconciliationRun`, `RefundRequest`, `WebhookEventInbox`, and `ProductRanking`. All remain pending SQL mapping and migration.
