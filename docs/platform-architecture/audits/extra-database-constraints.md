# MongoDB schema constraints and concurrency audit

Static source review of selected MongoDB models and their callers. PaymentIntent, LedgerEntry, RefundRequest and InventoryReservation transaction details are covered in the separate `orders-payments.md` and `backend-customer.md` reports; this report focuses on adjacent constraints and cross-domain guarantees. No database connection was opened, no live `getIndexes()` output was inspected, and no tests were run.

## Constraints that materially affect behavior

| Entity | Declared constraint / retention | Concurrency meaning and finding |
|---|---|---|
| User | `phone` has field-level `unique:true` and a second unique partial index on `{phone:1}`; `referralCode` is unique+sparse | The two phone declarations target the same key pattern but differ in partial options. Verify actual deployed indexes and index build/startup behavior; do not assume the partial index supersedes the field index. Phone is also required and format validated. |
| Cart | Unique `userId` | One persisted cart per user; create races should resolve with duplicate key handling, not assume a prior find-then-create is safe. |
| DeliveryAttempt | Unique `orderId`; immutable update middleware | At most one attempt document per order, even though the user-facing domain has repeated failed-delivery/reschedule concepts. `recordDeliveryAttempt` checks for an existing row, inserts before the order-state transition, then returns 409 for later attempts. A transition failure can therefore leave an immutable attempt row that blocks retry. |
| CodCollection | Unique `orderId`; immutable update middleware | Prevents two COD receipts per order. Delivery controller creates the receipt and then performs later wallet/order effects; unique key resolves duplicate inserts, but collection and delivery completion are not shown to share one transaction in the scoped call path. |
| Route | Unique `routeId`; query indexes on `(status, computedAt)` and `(deliveryBoyId,status)` | No unique index prevents an order ID from appearing in multiple route `orderIds` arrays. Duplicate route membership must be prevented by atomic order claims and/or explicit validation at assignment time. |
| InvoiceCounter | Unique `year`; atomic upsert+increment on deterministic `_id` | Counter increment is an atomic sequence operation and accepts an optional session. `getFinancialYear` returns the calendar year in both branches. Its comments describe FY 2023–24 as 2024 but also say May 2024 is 2024 for FY 2024–25; fiscal-year label policy is inconsistent and requires clarification. |
| DeliveryEarning | Unique `(orderId, deliveryBoyId)` | Allows one earning row per order/rider; this also prevents multiple earning types for that pair because `type` is not part of the key. Confirm whether commission/tip/bonus rows are intended to coexist. |
| WalletTransaction | Partial unique `(riderId,orderId,type)` for `EARNING` and `COD_COLLECTED` only; append-only middleware rejects update queries | Earning and COD-credit duplicate races are protected by the unique index and wallet updates occur in transactions in those service paths. `SETTLEMENT` and `ADJUSTMENT` records have no equivalent uniqueness key; null `orderId` is excluded from the partial index. Settlement history has no request/idempotency key. |
| OutboxEvent | Unique `eventId`; compound retry scan `(status,nextAttemptAt,occurredAt)` | Prevents duplicate event row IDs and supports polling claims. Delivery remains at-least-once; unique event row does not make subscriber side effects exactly-once. |
| ProcessedEvent | Unique `(eventId,consumerName)`; TTL 30 days | Each consumer deduplicates independently, but after TTL cleanup the same historical event can be accepted again. Consumers need idempotent effects beyond the dedupe retention horizon. |
| OrderEvent | Indexes for order timeline and unpublished event scan; no unique event/dedupe key | State transitions create OrderEvent inside a transaction with the Order update. A separate publisher/consumer retry must not infer duplicate prevention from this schema. |
| UserSession | Unique `(userId,sessionId)`; TTL 24h on `updatedAt` | Session lifetime slides only when the document is updated. Confirm active session refresh writes `updatedAt`; otherwise an active context can be removed by TTL. TTL removal is asynchronous. |
| UserDeviceToken | Unique physical token; user/last-active lookup; TTL 90d on `lastActiveAt` | Token reassignment/upsert must handle duplicate-key races; activity refresh is required to retain the row. `DeviceToken` is a separate admin-token collection with a different key `(adminId,deviceToken)` and no TTL index in its model. |
| PendingUser / Otp | TTL on `expiresAt` with `expireAfterSeconds:0` | TTL asynchronously deletes expired records; every verification path still needs an explicit expiry guard. Do not treat TTL as the authorization check. |
| DeliverySocketEvent | TTL 24h on `createdAt`; rider/time and order/time indexes | Offline event replay older than retention is unavailable from this store. Confirm client cursor/recovery behavior and whether other durable event sources cover the gap. |
| PushRetry | Due-retry index; TTL 7d on `updatedAt` declared twice identically | Pending retries can be preserved only while `updatedAt` is refreshed within the retry window. The duplicate identical schema declaration is redundant; verify effective index list during deployment. |
| PushReceipt | Unique provider `ticketId`, status/checkAfter scan, TTL 3d after `updatedAt` | Provider ticket duplication is prevented; cleanup is coupled to last update time. A repeatedly updated row may survive longer than three days. |
| NotificationHealthSnapshot / NotificationAudit | TTL 7d / 90d respectively | These are retention policies, not business-history guarantees. Ensure dashboards/incident evidence needing longer retention is stored elsewhere. |
| TemporaryUpload / PendingDeletion | Unique Cloudinary public ID and age/status query indexes, but no TTL declaration in these models | Cleanup depends on an active scheduled cleanup consumer; the model indexes alone do not expire temporary records. |

## Cross-model integrity limits

- Mongoose `ref` declarations are application-level references; these schemas do not create relational foreign keys. Deleting or migrating referenced users/products/orders can leave dangling references unless callers coordinate cleanup.
- `Route.orderIds` is an array and has no uniqueness constraint across routes. Assignment services must use a conditional order status/owner claim to prevent route overlap under concurrent planners.
- `DeliveryAttempt` is one immutable row per order, not an append-only attempt history. Failure transition or downstream work can fail after the row is created; the current endpoint then sees the unique row and answers “already recorded” on retry.
- `CodCollection` is also immutable and one-per-order. It provides idempotency for receipt creation, but the schema alone does not atomically couple receipt, delivered state, and rider wallet credit.
- `WalletTransaction` partial uniqueness protects only EARNING and COD_COLLECTED for an order/rider. Settlement records are distinguished by nullable order IDs and are not keyed to a payout request. `SettlementHistory` is immutable but not unique by a settlement identity; concurrent settlement attempts must be serialized by wallet balance CAS/transaction semantics rather than the history collection.
- `DeliveryEarning` unique pair excludes `type`; the model permits `TIP` and `BONUS`, yet the key allows at most one row across all types for one order and rider.
- `ProcessedEvent` TTL is finite, so idempotency is bounded by retention unless the durable side effect has an additional stable unique key.

## Index deployment and data verification

A source search of backend startup/configuration found no explicit `syncIndexes()`, `createIndexes()` or `ensureIndexes()` call in the reviewed application bootstrap. Mongoose schema indexes may be created according to connection `autoIndex` behavior, but deployment-level settings and existing database indexes were not queried. Before relying on any uniqueness/race guarantee, compare the declared schema indexes with the deployed `listIndexes()` output and inspect duplicate legacy data. This is especially important for the duplicate `User.phone` declarations and duplicate `PushRetry.updatedAt` TTL declaration.

The source tree has 47 root `backend/src/models/*.ts` files plus 10 domain payment model files. This bounded review directly inspected the constraints listed above and used the payment/inventory report for overlap context; it did not inspect every field or every model consumer.

## Reviewed files

Core constraint files: `User.ts`, `Cart.ts`, `DeliveryAttempt.ts`, `CodCollection.ts`, `Route.ts`, `InvoiceCounter.ts`, `DeliveryEarning.ts`, `WalletTransaction.ts`, `SettlementHistory.ts`, `OutboxEvent.ts`, `OrderEvent.ts`, `ProcessedEvent.ts`, `UserSession.ts`, `UserDeviceToken.ts`, `DeviceToken.ts`, `PendingUser.ts`, `Otp.ts`, `DeliverySocketEvent.ts`, `PushRetry.ts`, `PushReceipt.ts`, `NotificationHealthSnapshot.ts`, `NotificationAudit.ts`, `TemporaryUpload.ts`, `PendingDeletion.ts`. Call sites checked include `deliveryOrderController.ts`, `orderStateService.ts`, `riderWalletService.ts`, `deliveryEarningService.ts`, `outboxDispatcher.ts`, `eventBus.ts`, and invoice service.

## Open verification questions

1. What indexes exist in production, and does model index creation run at startup or through a separate migration process?
2. Are multiple delivery attempts per order required? If yes, should history be keyed by `(orderId, attemptNo)` or another stable attempt id?
3. Can rider commission, tip, and bonus be separate records for a single order/rider?
4. What serializes settlements and payout retries, and what is the idempotency key for a payout?
5. What is the intended financial-year label (start year or end year), and should `getFinancialYear` key counters accordingly?
6. Are event replay and session/device retention horizons compatible with recovery and product requirements?
