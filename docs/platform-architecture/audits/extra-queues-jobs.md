# Queue, worker, scheduled job and DLQ audit

Static source inspection only. No Redis or Mongo process was started and no jobs were enqueued. Scope is backend queue/job activation, not every domain-specific poller (see unresolved list).

## Startup and activation

`backend/src/app.ts` creates the production app with `enableQueues: true` and `enableRedis: true`. `createApp.ts` mounts Voice AI, queue administration/metrics and experiment routes only when `enableQueues` is true. Its `/health` reports queue and worker state if both flags are set, but catches initialization/import exceptions and returns HTTP 200 `{status:"ok"}` basic health, so a missing queue system can be hidden by that fallback.

The production bootstrap `backend/src/index.ts` enters the non-test startup block and starts socket Redis, in-memory location timers, notification workers, admin assignment consumer, outbox dispatcher, inventory reservation sweeper, payment/refund reconcilers and then the BullMQ queue. Queue initialization is awaited without a local fallback. It then mounts Bull Board, schedules workers, starts fallback retry, ranking, delivery reset, promo notification, experiment monitor, hourly DLQ retry, queue alerts and voice dictionary refresh. `NODE_ENV === "test"` skips this entire set.

Queue Redis configuration (`config/queueRedis.ts`) requires `REDIS_URL` unless `NODE_ENV=development`, where localhost:6379 is used. The module constructs two IORedis clients at import time (one exported standalone connection and one in `queueConnectionConfig`) and uses BullMQ-required `maxRetriesPerRequest:null`. Failure of `checkQueueRedisHealth()` rejects `queueManager.initialize()`, and the startup path shown does not downgrade the service. Production app defaults queues on.

## BullMQ queue/worker path

Three queues are created: `voice-corrections`, `voice-clicks`, `voice-sync`. Default options are 3 attempts, exponential backoff starting at 1 second, retain 100 completed jobs for 24h and 1,000 failed jobs for 7 days. Queue-specific producer limiters are 500/1000/100 jobs per second, respectively. Generic `addJob` checks waiting count and rejects only when `waiting > 50,000`, allowing one over threshold. Queue-specific add methods create deterministic IDs; click ID includes timestamp and sync ID includes user plus timestamp.

Workers are staggered: corrections immediately at configured concurrency (default 10), clicks after 2s at 2× concurrency, sync after 4s at max(5, floor(concurrency/2)). Worker limiters are 100/200/50 per second. Locks last 30s, stalled checks run each 5s, and 3 stalls move a job to failed. `start()` returns after scheduling `setTimeout` callbacks, not after all workers are actually constructed. Those timeout handles are not retained/cancelled, so shutdown during the 2s/4s window can still create a worker after `stop()` has cleared the worker map. Worker `error` schedules a restart after 5s; restart errors are logged but not retried again unless a subsequent worker error event occurs.

Processors validate payloads and classify failures. Validation and permanent failures are logged and returned (job completes without retry); only transient failures are thrown to BullMQ. Correction processing does atomic upsert on normalized `(wrong,userId)`, increments count, takes max confidence. Click processing inserts append-only ProductClick records: retries can duplicate events if Mongo accepted insert but worker failed before acknowledging. Sync bulk-upserts corrections, but does not use a transaction despite processor comments mentioning transactions. Its job type includes `rankings`, but this processor only applies `corrections`.

## Failure buffer and critical queue mismatch

`FallbackBuffer` keeps an in-memory list (10,000 max), appends each newly buffered record to `fallback-buffer.log`, and retries every 5s once queue health is healthy. It does not read/replay the log on process restart; therefore the comment “crash recovery” is not implemented as durable recovery. `flush()` drains memory then re-adds failed entries.

`voiceController.ts` calls `fallbackBuffer.add('corrections', ...)`, while actual queue enum is `voice-corrections`. On healthy queue, flush calls `queueManager.addJob('corrections',...)`, which throws “Queue corrections not found” and re-buffers indefinitely. This bypasses the named `addCorrectionJob` processor/job name and cannot succeed without correcting the queue name/path.

## DLQ and retries

Failed queue jobs are inspectable via authenticated admin routes `/api/admin/queues/failed/:queueName`; retry and auto-retry endpoints also require admin. Failed listing defaults to jobs 0–50 and forwards unbounded parsed `start/end` values to BullMQ.

Automatic retry runs once per hour from the main bootstrap and is also manually triggerable. It inspects only the first 50 failed jobs in each queue on each pass. `attemptsMade < 5` permits manual retry even though default configured attempts are 3, effectively restarting exhausted jobs. It retries only errors whose `failedReason` text contains network/timeout/connection; unknown reasons default permanent. Substring error classification differs from processor classifier (which also checks Mongo error names and treats unknown errors as permanent). Repeated hourly retry can revisit the same first 50 jobs, leaving later failures untouched. There is no separate BullMQ queue named DLQ; failed jobs in the original queue constitute the operational failed set. Retention is seven days, so failed records can disappear after age/count pruning.

## Scheduled jobs: active vs merely exported

| Job | Activation observed | Behavior / concern |
|---|---|---|
| Ranking | Imported and started in `index.ts` in non-test startup | Immediate run, then every 10 minutes. Errors are caught/logged. Stop function exists but is not called in shutdown handlers. |
| Delivery reset | Imported and started in bootstrap | Checks every 60s; resets daily counters and cleans stale assignments. Uses UTC ISO date, not explicit local-day timezone. Stop function exists but is not called at shutdown. |
| Promo notification | Imported and started in bootstrap | Immediate run then hourly interval; own stop function is called on shutdown. Eligibility uses customer/address/order criteria and preferences. |
| Experiment monitor | Imported and started in bootstrap | Immediate run then hourly; stop function is called. |
| Queue failed-job retry | Inline interval in bootstrap | Runs hourly; interval handle is not stored or cleared during shutdown. |
| Voice dictionary refresh | Started in bootstrap | Periodic interval handle is saved globally and stopped on shutdown. |
| Daily settlement | Exported from `jobs/dailySettlementJob.ts`, no import/call found in backend source | Cron `30 18 * * *` (documented 00:00 IST); finds wallets with positive pending balance and settles serially. Present but not active in observed server entrypoint. |
| Video cleanup | Exported from `jobs/videoCleanupJob.ts`, no import/call found | Cron midnight server-local timezone; cleans orphan uploads, pending deletions then soft-deleted rows. Present but not activated by observed entrypoint. |
| Tracking projection worker | Separate executable file calls DB connect + worker start and keeps process alive; no package script/deployment compose service reference found | Code can run when invoked directly, but deployment/start command activation was not evidenced. |
| Qdrant/embedding jobs | Files exist under `jobs/`; not mapped as recurring schedules by main startup in inspected call chain | May be manually/admin invoked or separate scripts; callers and production schedule need verification. |

Other domain timers are intentionally outside this queue-focused ledger: outbox, order event broadcaster, reservation sweeper, push receipt/retry/recovery, payment/reconciliation scanners, delivery socket metrics. Main startup explicitly initializes several; each has a separate subsystem audit.

## Findings and unresolved items

1. Fallback buffer uses the wrong queue identifier (`corrections` vs `voice-corrections`), so its retry path remains stuck.
2. Buffer log is append-only but never loaded; crash recovery claim is unsupported by implementation.
3. Failed auto-retry scans only 50 jobs per queue hourly and uses a looser `<5` attempt threshold than default 3; later DLQ items may starve.
4. Worker startup is staggered asynchronously after `start()` returns; delayed timeout callbacks are not cancelled on shutdown.
5. Click job insert is append-only and can duplicate after ambiguous acknowledgement. Verify consumer idempotency expectations.
6. `SyncJobData.rankings` is unused by processor; source callers and intended sync semantics need reconciliation.
7. Daily settlement, video cleanup and tracking projection executable have no observed production activation in the main startup/deployment commands inspected.
8. Ranking/delivery reset and the inline DLQ interval are not stopped in SIGTERM/SIGINT handlers; process exit behavior may mask timer cleanup.
9. Health endpoint falls back to HTTP 200 basic health on queue initialization failure, which can under-report queue outage.
10. Queue Redis module requires production `REDIS_URL`; check import/start order and deployment environment.

## Reviewed source ledger

`backend/src/app.ts`; `backend/src/createApp.ts`; `backend/src/index.ts` startup and shutdown; `backend/src/config/queueRedis.ts`; `backend/src/queues/{queueManager,workerManager,fallbackBuffer,types}.ts`; all three queue processors; queue retry/error/idempotency helpers; queue admin routes; ranking, delivery reset, promo notification, experiment monitor, daily settlement and video cleanup jobs; tracking projection worker entrypoint; `backend/src/controllers/voiceController.ts`; `backend/package.json` scripts and compose worker declarations.
