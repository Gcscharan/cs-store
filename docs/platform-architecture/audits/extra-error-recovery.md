# Cross-cutting failure, retry, rollback and compensation audit

Static source inspection of a bounded set of mobile queue/retry, API transport, backend idempotency, transaction, outbox and BullMQ files. This report does not establish runtime behavior. It complements the payment, delivery, events and queue domain reports; where those reports already traced a specific subsystem, this report focuses on cross-cutting policy and mismatches.

## Request retry policy (mobile)

`apps/customer-app/src/api/axiosBaseQuery.ts` retries at most three times after the first attempt, with 1s, 2s, then 4s waits. GET/HEAD are retryable; mutations are retryable only if the caller passed an `Idempotency-Key` header; any HTTP 4xx is terminal. Network failures and 5xx are eligible where the method rule permits. The transport default timeout is 15s, with a caller-overridable `X-Request-Timeout`.

The client-side safety rule assumes an idempotency header means server-side at-most-once. The shared `backend/src/middleware/idempotency.ts` implementation does not provide that guarantee by itself: absent key bypasses it; Redis read failure fails open; lookup and cache write are not atomic; response caching happens in a fire-and-forget `redis.set`; cache TTL is only 60 seconds. The caller contract and server guarantee therefore need endpoint-specific verification. Domain order creation has a distinct Mongo unique-key transaction path and should not be conflated with this middleware.

## Transaction and rollback behavior

- `orderBuilder.ts` uses `session.withTransaction` for order and reservation persistence and explicitly wraps transaction errors as requiring MongoDB transactions/replica-set support. Gateway HTTP work is outside that transaction. Razorpay intent row preparation is in the DB transaction and provider order creation is subsequent, leaving a recoverable intermediate state if provider creation fails.
- `orderStateService.ts` wraps state transition, history/event insertion and related compensation writes in a transaction and retries recognized transient transaction errors up to three times. No standalone/no-transaction fallback is visible in this service.
- `orderAssignmentController.ts` memoizes whether transactions are supported. If a transaction-unsupported error is seen, it reruns the multi-document order/rider mutation with `run()` and no session; later assignment operations skip transaction use. This allows partial state if one write fails after another succeeds. The safer behavior is not uniform across mutation paths.
- `inventoryReservationSweeper.ts` uses a transaction for ACTIVE→EXPIRED plus `reservedStock` decrement; transaction errors are caught at the periodic tick boundary, logged, and after ten consecutive failures it terminates the process. No non-transaction fallback is shown.
- `orderBuilder.ts` catches nonduplicate `ORDER_CREATED` outbox publish failures inside its transaction and logs them instead of rethrowing. The order can commit while the corresponding event is absent. Duplicate-key event errors are intentionally suppressed, but the catch currently treats other event persistence errors as nonfatal too.

## Outbox versus queue retries

The outbox uses exponential delay `1000 × 2^attempts`, capped at ten minutes, and stale `DISPATCHING` recovery after a default 30-second lock TTL. Subscriber delivery is at least once. A hard dead-letter threshold is 10 delivery attempts, while a configurable `maxAttempts` default of 25 controls the separate FAILED transition; these policies can diverge. Each subscriber must be idempotent, and external side effects need their own dedupe/compensation. Per-domain event reports document consumer dedupe and acknowledgment gaps.

BullMQ default job policy is three attempts with exponential one-second backoff and retention of completed/failed records. The in-memory `FallbackBuffer` is separate: it buffers up to 10,000 jobs, polls every five seconds, and appends records to `fallback-buffer.log`, but its `start()` retry timer only flushes the current process memory array. No disk replay reader was found in that file. A buffered job can therefore be lost on process restart despite the crash-recovery comment. Queue-name mismatch and activation findings are detailed in `extra-queues-jobs.md`.

## Mobile offline delivery behavior

There are multiple unrelated queue implementations:

1. `offlineQueue.ts` persists generic SAFE actions. It discards malformed stored JSON by resetting to empty; AsyncStorage write failures are swallowed so enqueue can appear successful while data exists only in memory. Replay gives up and removes an action after three failures. This class has a `init(executor)` requirement, but no `offlineQueue.init(...)` call site was found in the non-test mobile source search. `backgroundLocationTask.ts` does enqueue location updates through this singleton, so replay activation is unresolved.
2. `offlineMutationQueue.ts` stores delivery mutations in another key with cap 20; when full it drops the oldest action. `useOfflineQueueReplay.ts` retries only on an offline→online edge, increments retry count for network failures without a terminal ceiling, and deletes queue entries for HTTP/server errors, displaying an alert. App restart while already online is not sufficient to create the false→true edge in that hook. Replay can therefore stall until connectivity changes.
3. `DeliveryRouteScreen.tsx` has its own AsyncStorage queue and retry/backoff. Its drain checks connectivity with a ping but the intended delivery mutation is commented out; it then logs queue-drain success, removes the order from pending sync, and shows a success toast. This is a false-success path: connectivity is mistaken for successful mutation delivery. See also the focused delivery audit for the online OTP/completion mismatch.

These stores use different identifiers, retry limits, queue capacities and persistence semantics. They are not one durable queue and do not share a common terminal/dead-letter review mechanism.

## Retry/compensation gaps to track

| Area | Observed behavior | Failure implication |
|---|---|---|
| Generic mobile offline queue | AsyncStorage write exceptions swallowed; max 3 attempts then remove | Action may be reported queued but not durable; terminal failure only analytics |
| Delivery mutation queue | cap 20 drops oldest; connectivity-edge replay only; removes HTTP failures | Important rider mutations can be discarded without server application |
| Delivery route screen queue | ping is treated as delivery API success | Offline delivery action can be falsely reported synced |
| Shared API idempotency | 60s Redis response cache, non-atomic read/write, fail-open | Concurrent/retried operations may duplicate or replay stale response |
| Single order assignment | no-session retry mode after unsupported transaction | Multi-document order and rider records can diverge |
| Order-created event | nonduplicate publish errors swallowed in transaction | Persisted order can lack downstream event/notification |
| Fallback queue buffer | persisted log is never loaded by this class | Restart can discard buffered work |
| Order state transition | recognized transaction error retry max 3 | Other errors fail terminally; no broad transaction fallback |

## Error/exception coverage boundaries

The mobile transport retries idempotent reads and explicitly keyed mutations; ordinary mutations are not replayed. This avoids blindly repeating unknown writes but means a timed-out non-idempotent mutation requires user recovery or a status lookup. The current sources do not present a uniform UI/process for resolving unknown-outcome order/payment requests across all screens.

The audit did not run tests, start services, connect to MongoDB/Redis, call payment/map providers, or simulate process crashes. It does not claim all `catch` blocks or transaction boundaries across the 1,186 app/backend TS/JS files were inspected. The reviewed-file ledger lists each file directly examined and additional exclusions/questions.

## Reviewed source set

See `extra-error-recovery-coverage.json` for line counts and source paths. Key paths include:

- `apps/customer-app/src/api/axiosBaseQuery.ts`
- `apps/customer-app/src/services/offlineQueue.ts`
- `apps/customer-app/src/services/offlineMutationQueue.ts`
- `apps/customer-app/src/hooks/useOfflineQueueReplay.ts`
- `apps/customer-app/src/tasks/backgroundLocationTask.ts`
- `apps/customer-app/src/screens/delivery/DeliveryRouteScreen.tsx`
- `backend/src/middleware/idempotency.ts`
- `backend/src/domains/events/outboxDispatcher.ts`
- `backend/src/queues/queueManager.ts`
- `backend/src/queues/fallbackBuffer.ts`
- `backend/src/domains/operations/services/orderBuilder.ts`
- `backend/src/domains/orders/services/orderStateService.ts`
- `backend/src/domains/orders/services/inventoryReservationSweeper.ts`
- `backend/src/controllers/orderAssignmentController.ts`
