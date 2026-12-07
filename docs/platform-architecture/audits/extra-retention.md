# Retention, deletion, and cleanup audit

Static source trace only. This report distinguishes implemented policies from jobs that exist but are not started. No scheduled job, database TTL monitor, account deletion, or storage deletion was executed.

## Account deletion: two routes have different destructive behavior

`createApp.ts` mounts identity auth at `/api/auth` and user routes at `/api/user`. Both routers expose authenticated `DELETE /delete-account` handlers, so the application has two endpoints:

- `DELETE /api/auth/delete-account` uses `authController.deleteAccount` and only `User.findByIdAndDelete(userId)`. It does not visibly remove/anonymize related cart, order, payment, OTP, or notification data.
- `DELETE /api/user/delete-account` uses `userController.deleteAccount` and starts a Mongo session/transaction. It deletes carts, anonymizes order user reference and some customer/address fields, deletes `Payment`, OTP by phone, notifications and the Mongo `User`. It then says token invalidation is handled by client logout; no token blacklist write is shown in this handler. It does not visibly clean delivery profile/device/session/preference/referral/media records or PostgreSQL `app_users` identity.

This is a confirmed endpoint inconsistency. The comprehensive handler's order anonymization replaces address name/phone and unsets selected customer fields, but retains address structure (including address line/coordinates) and preserves order records. The success response claims “All personal data has been removed,” which is broader than the fields shown. The simple auth endpoint physically deletes only the Mongo user document. Account deletion semantics and data retention need a single policy and cross-store reconciliation.

## Scheduled cleanup jobs

### Video/media cleanup is defined but not started from backend bootstrap

`backend/src/jobs/videoCleanupJob.ts` defines a daily `0 0 * * *` cron job that runs three ordered methods: temporary upload cleanup (>2h), pending Cloudinary deletion (>24h), and VideoRegistry soft-delete cleanup (>1h after Cloudinary deletion). Each method in `videoService.ts` processes at most 100 records per invocation. Failed orphan deletion is logged and retained; pending deletion releases its lock, increments retryCount, logs a critical message from the third failure onward; there is no finite retry/dead-letter cap in the shown loop. If refcount becomes positive, the pending delete record is removed/cancelled. Cloudinary success is followed by DB mark and pending-record removal.

Repository-wide caller search found the job declaration but no call/import from `backend/src/index.ts` or another active bootstrap. The job therefore appears **unactivated** in the inspected runtime path. Likewise, `startDailySettlementJob` is declared but was not referenced by `index.ts` in the searched paths; settlement activation is unresolved and belongs in the finance schedule audit.

### Active in-process or worker cleanup

- `liveLocationStore.start()` is called during non-test server startup; its comments assign stale data removal to Redis TTL. Related Redis tracking hot/projection stores clamp requested TTL to 60 seconds–24 hours, defaulting to one hour; projection worker uses `TRACKING_PROJECTION_TTL_SECONDS || 3600` with a 24h maximum.
- `initializeInventoryReservationSweeper()` is called at non-test startup. It expires stale active reservations and releases their reserved stock; inspect the inventory audit for exact interval and transaction semantics.
- Notification retry/receipt/recovery managers are initialized from server bootstrap. Their records also have TTL indexes described below.
- A dead-letter queue hourly retry interval is set in `index.ts`; it is separate from database retention and should not be treated as permanent archive.

## Mongo TTL index registry observed

MongoDB TTL deletion is asynchronous and is not an exact-time guarantee. The policy below is based on schema indexes; actual cleanup depends on index creation in the running database.

| Collection / field | Configured retention | Notes |
|---|---:|---|
| `Otp.expiresAt` | At timestamp | `expireAfterSeconds: 0`; expiry defaults to 10 minutes. Used and expired rows expire by `expiresAt`; TTL monitor timing can lag. |
| `PendingUser.expiresAt` | At timestamp | `expireAfterSeconds: 0`; pending registration rows expire at caller-supplied deadline. |
| `UserSession.updatedAt` | 24 hours | Timestamp updates on document save; this is inactivity-like only if all relevant activity updates the document. |
| `UserDeviceToken.lastActiveAt` | 90 days | Device token stays while last activity advances; stale device token pruning. |
| `UserPreference.lastUpdated` | 90 days | User preference rows expire. |
| `UserCategoryPreference.lastUpdated` | 90 days | Category preference rows expire. |
| `ProcessedEvent.processedAt` | 30 days | Idempotency/deduplication memory may disappear after 30d; replay behavior after this window needs policy review. |
| `DeliverySocketEvent.createdAt` | 24 hours | Delivery socket history expires. |
| `PushReceipt.updatedAt` | 3 days | Receipt rows expire after last update, not creation. Worker may stop polling unresolved items before TTL. |
| `PushRetry.updatedAt` | 7 days | Index is declared twice with identical key/options. Pending retry safety depends on updates advancing `updatedAt`; duplicate index declaration needs schema/index audit. |
| `NotificationAudit.createdAt` | 90 days | Audit history is retained 90d. |
| `NotificationHealthSnapshot.createdAt` | 7 days | Rolling health samples. |

`ReconciliationRun` comments say TTL cleanup is optional, but the source currently adds a plain `startedAt` index with **no** `expireAfterSeconds`; no automatic TTL retention is implemented for these run records by that index. PostgreSQL migration indexes named `*_retention_idx` on search sessions, preferences, and device tokens are ordinary indexes, not deletion policies, unless a separate database process applies cleanup (not found in this scoped trace).

## Data durability and unresolved retention

- Product deletion is a soft-delete (`isSellable:false`, `isActive:false`, `deletedAt`) in the catalog path; no automatic hard purge was found in this scope. Existing product references/orders should remain auditable.
- Order/payment/ledger records are business history; no broad TTL was found. Account deletion has two conflicting routes, one of which deletes user but leaves associated data.
- PostgreSQL `app_users` has `is_deleted`/`deleted_at`, but the two Mongo account-deletion handlers do not visibly update it. OAuth/account lookup code actively rejects deleted PostgreSQL identities, making cross-store deletion divergence important.
- Database backup and restore policy is documented elsewhere but not source-enforced by these retention services. Backup expiry, legal holds, and erasure from backups are not established here.
- No universal retention/deletion registry or data-class policy was found. Several TTLs remove operational/event records while finance/order records remain; product/privacy policy approval is needed for personal data and audit retention.

## Reviewed source paths

Exact paths and manually inspected status are in `extra-retention-coverage.json`. This is a bounded pass over account deletion, TTL models, cleanup jobs/services and bootstrap references; it is not an exhaustive model or scheduled-task audit.
