# Domain Events and Outbox Audit

**Scope:** event contracts, producer calls, durable outbox, bootstrap, subscribers, deduplication, retries and operator visibility. Static source inspection only; no Mongo replica set or provider runtime was exercised. Companion ledger: `extra-domain-events-coverage.json`.

## Event contract inventory

`BaseEvent` requires `eventId`, `eventType`, numeric `version`, ISO-like `occurredAt`, actor `{type,id?}`, source and arbitrary `data`. Five event modules declare 26 event type strings in total:

| Family | Declared event types | Producer evidence |
|---|---|---|
| Order (9) | ORDER_CREATED, ORDER_CONFIRMED, ORDER_PACKED, DELIVERY_ASSIGNED, ORDER_PICKED_UP, ORDER_IN_TRANSIT, ORDER_DELIVERED, ORDER_FAILED, ORDER_CANCELLED | Order builder and order-state transition service; dev test endpoint also emits sample events |
| Payment (5) | PAYMENT_PENDING, PAYMENT_SUCCESS, PAYMENT_FAILED, REFUND_INITIATED, REFUND_COMPLETED | Webhook processor emits success/failure; refund service emits completion. PAYMENT_PENDING and REFUND_INITIATED are only in event constructors/dev test emitter in searched production paths. |
| Delivery (7) | DELIVERY_PICKUP_REMINDER, DELIVERY_OTP_GENERATED, DELIVERY_COMPLETED, EARNINGS_CREDITED, EARNINGS_DAILY_SUMMARY, PERFORMANCE_MILESTONE, COD_SETTLEMENT_REMINDER | Delivery controller emits DELIVERY_COMPLETED and EARNINGS_CREDITED. The other contracts have no non-test producer located in this trace. |
| Account (3) | ACCOUNT_PROFILE_UPDATED, ACCOUNT_PASSWORD_CHANGED, ACCOUNT_NEW_LOGIN | Profile controller and auth controller emit real events. |
| Promo (2) | PROMO_CAMPAIGN, SYSTEM_ANNOUNCEMENT | Promo job emits PROMO_CAMPAIGN; system announcement located only in event contract/dev emitter. |

The event contracts default to UUIDv4 IDs, version 1 and current time. A caller may override ID/time for most families. `promo.events.ts` always generates a random ID and does not accept a stable override. `stableEventId` hashes a caller-supplied key with SHA-256 and formats the first 32 hex chars in UUID-like groups; it is deterministic but is not a cryptographic UUID v5 implementation.

## Durable publish and dispatch

1. Producers call `publish(event[, {session}])`.
2. The bus silently ignores null/non-object events and missing ID/type.
3. It inserts an `OutboxEvent` (`PENDING`, `attempts:0`) with unique `eventId`; duplicate-key errors are treated as already-published and ignored. If a Mongo session is supplied, the insert joins that transaction.
4. A process-local subscriber set holds callbacks. Production bootstrap initializes the notification orchestrator, admin assignment consumer and outbox dispatcher outside test mode.
5. Dispatcher polls once per second, atomically claims one due PENDING event with a process lock, marks it DISPATCHING, then calls subscribers sequentially in registration order.
6. If every callback resolves, status becomes DISPATCHED. If any callback throws, delivery is retried with exponential delay. A crash leaves DISPATCHING until stale-lock recovery returns it to PENDING.

Outbox event persistence is durable in Mongo, but subscriber registration is in memory and consumer delivery is **at least once**, not an exactly-once guarantee. A process with no subscribers still makes `deliverToSubscribers` return successfully and marks the outbox row DISPATCHED.

## Producers and transaction alignment

- `orderBuilder.ts`: ORDER_CREATED uses stable key `order:<orderId>:created` and writes the outbox row with the order transaction session. However, its catch logs non-duplicate publish errors and continues; a real outbox insert failure therefore does not abort the order transaction. This can create an order without its ORDER_CREATED event/admin assignment notification. Duplicate-key is intentionally swallowed.
- `orderStateService.ts`: state events use stable key `order:<orderId>:status:<toStatus>` and are inserted with the same Mongo session as order state/history. Publish errors propagate through the transition transaction. The key does not include transition version/sequence; if a status can be revisited (for example assignment → packed → assignment), the later legitimate transition reuses the event ID and is silently discarded by the unique outbox index.
- `webhookProcessor.ts`: PAYMENT_SUCCESS/FAILED events use stable order-scoped IDs. They are emitted in payment flow paths; exact transaction coupling varies by branch and must be read with the payment ledger audit. Failure notifications are keyed per order rather than per payment attempt, so repeated failures for separate attempts can collapse to one event.
- `refundService.ts`: REFUND_COMPLETED uses stable `refund:<refundRequestId>:completed`; publication follows the completion mutation, and duplicate publication is idempotent at outbox key.
- `deliveryOrderController.ts`: completion and earnings events are published after delivery/earning work. Event publish errors are logged and swallowed as non-blocking. The event constructors create fresh UUIDs, so retried controller paths can produce new event IDs; downstream business uniqueness is a separate concern.
- `userController.ts` and `authController.ts`: profile update uses stable event identity; login/password-changed events use fresh IDs.
- Promo job emits per-user PROMO_CAMPAIGN events with fresh IDs and catches per-user publish errors. Its scheduler starts from backend bootstrap. Re-running an hourly eligibility sweep can generate another event for the same coupon/user because no stable campaign/coupon key was observed.

## Consumers and idempotency

### Admin assignment consumer

Subscribes only to ORDER_CREATED. It inserts `(eventId, consumerName='adminAssignment')` into `ProcessedEvent`, then calls `assignOrderToAdmin`, which has an atomic `adminAssigned != true` DB guard. Duplicate key skips delivery. However, the processed marker is written **before** the assignment side effect and is not removed if `assignOrderToAdmin` throws. A transient DB failure after marker insertion makes the outbox retry skip the assignment forever. The service’s atomic guard helps duplicate safety but does not repair this lost-work window.

### Notification orchestrator

It is subscribed in production and immediately returns successfully when `NOTIFICATION_ORCHESTRATOR_ENABLED !== 'true'`. In that configuration the outbox considers notification events delivered. The legacy `notificationWriter` has an initializer and ProcessedEvent handling but no production call to `initializeNotificationWriter()` was found. Therefore event-backed in-app notification persistence depends on explicitly enabling the orchestrator; it is not automatically provided by the legacy writer. Some order-state paths still send direct push notifications when the orchestrator is disabled, but this does not substitute for persisted in-app notifications and not every event path has a direct push.

When enabled, orchestrator dedupe is per event ID. It inserts ProcessedEvent before recipient resolution/channel processing. If recipient resolution fails after the marker, retry skips. Per-recipient processing failures are caught and logged so the callback resolves; the dispatcher records DISPATCHED even if a recipient/channel failed. Channel-specific retry infrastructure exists for push, but this is not equivalent to replaying the domain event. The ProcessedEvent TTL is 30 days; after expiry, a sufficiently late duplicate event may be processed again.

The old `notificationWriter` also creates its ProcessedEvent before Notification.create and removes it if a caught create error occurs. A process crash between the marker and notification insert leaves a marker that suppresses a later retry.

### Sequential fan-out behavior

`deliverToSubscribers` awaits callbacks in a Set sequentially. If an earlier consumer throws, later consumers are skipped for that attempt; retry starts again at the first subscriber. Consumer idempotency is therefore required. The orchestrator is initialized before admin assignment in `index.ts`, so an orchestrator exception delays assignment consumer execution until retry.

## Retry, dead-letter and operator path

- Dispatcher default poll interval: 1 second; stale lock TTL: 30 seconds.
- Backoff is `min(10 minutes, 1000ms × 2^attempts)` with exponent bounded 0–20.
- It defines configurable `maxAttempts` default 25 and marks `FAILED` when total attempts reach that value.
- It separately hard-codes dead-letter after `deliveryAttempts > 10`. With defaults, this dead-letter guard is reached before `maxAttempts=25`, making normal FAILED transition effectively unreachable; the maxAttempts option and hard threshold disagree.
- The lock expiry recovery increments `attempts`, not `deliveryAttempts`, and applies a 2-second retry schedule. A slow callback exceeding 30 seconds can be recovered while still running; the old callback’s final DISPATCHED/FAILED update filters only by event ID rather than verifying lock ownership, allowing stale worker completion to race with a newly claimed delivery.
- Ten consecutive dispatcher tick-level failures cause `process.exit(1)`; individual delivery failures are handled and do not increase this counter.
- Admin `GET /admin/ops/outbox/failures` returns only status FAILED. No `/outbox/dead-letter` listing/replay route was found under adminOps, so the primary hard-dead-letter state is not surfaced through this endpoint. Notification health/recovery counts DEAD_LETTER and FAILED and detects stuck locks; recovery releases stale locks, but no source-reviewed replay/repair operator action was located.

## High-value gaps and decisions

1. Make order-created outbox persistence failure abort the order transaction or create a separately monitored repair path.
2. Move consumer dedupe marker after a successful side effect, or transactionally couple marker and effect; at minimum undo marker on thrown assignment errors.
3. Add transition sequence/version to order status event IDs so legitimate repeated transitions are not suppressed.
4. Clarify payment-failure event granularity: per order vs per payment intent/attempt.
5. Define behavior when orchestrator flag is false: explicitly initialize legacy writer or clearly disable event notifications and surface that mode in health.
6. Make recipient/channel failure retry semantics explicit. Current orchestrator can ACK an event after per-recipient failure.
7. Reconcile hard dead-letter threshold 10 with configurable maxAttempts 25 and make admin endpoint/repair tooling include DEAD_LETTER.
8. Guard final worker updates by current lock owner/status; choose lock TTL relative to worst-case handler duration.
9. Decide whether promo reminders need deterministic coupon/user/campaign dedupe.
10. Audit whether DELIVERY_OTP_GENERATED data may contain a real OTP; notification metadata/outbox data should not expose authentication secrets if this event is ever produced.

## Source ledger

Reviewed code paths and line spans are in `extra-domain-events-coverage.json`. Scope is event contracts, core event bus/outbox, active bootstrap, active producers, two active consumers, dedupe model and admin outbox listing. Kafka tracking stream is a separate event transport and is not treated as this domain-event bus.
