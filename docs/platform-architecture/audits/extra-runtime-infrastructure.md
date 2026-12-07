# Runtime infrastructure, startup and shutdown audit

Static source inspection only. No servers, databases, Redis, queues, or deployment processes were started. This is a bounded audit of startup and connection lifecycle, not a runtime availability claim.

## Process topology and startup order

`backend/src/index.ts` is the active process entry point. It imports environment setup, Express app, Socket.IO, Mongo, standard Redis, payment/notification/outbox/tracking services, queue manager/workers, and scheduled jobs into one Node process. `startServer()` runs in this file and performs:

1. `ensureRedisConnection()`; if it fails or Redis is absent, process exits before binding.
2. `connectDB()`; Mongo connection failure also exits.
3. Mongo replica-set capability check (`replSetGetStatus`) outside test mode; process exits if command fails.
4. In non-test mode, attach Socket.IO Redis adapter; start live-location timers, event consumers, outbox and inventory/payment reconciliation services, BullMQ queue/workers, fallback buffer, ranking/reset/promo/experiment jobs, dictionary refresh and delivery load initialization.
5. Bind HTTP server to `0.0.0.0`. Production binds only `PORT` (default 5002); development attempts five sequential ports.

All these workers and HTTP handling therefore share the entry process unless deployment starts additional instances. Several services are initialized before the HTTP listener is opened, so a slow job initializer can delay serving traffic. Some warmups are explicitly non-blocking and duplicated (`warmEmbeddingCache()` is invoked twice in the same startup block).

## Storage and connection ownership

### MongoDB

`connectDB()` uses `MONGODB_URI` with Mongoose pool max 10, server selection timeout 5s, socket timeout 45s and command buffering disabled. Startup insists that replica-set transactions work outside tests. This is consistent with order creation, payment finalization and other source paths that call `startSession()` / `withTransaction()`.

`utils/database.ts` independently registers SIGINT and SIGTERM handlers that close Mongoose and immediately exit. `index.ts` registers additional handlers for the same signals. Multiple listeners can run for one signal; the `utils/database.ts` handler may exit before the HTTP server and queue shutdown in `index.ts` finish. This shutdown ordering was established from source, not reproduced at runtime.

### Redis and queues

`config/redis.ts` creates a node-redis client used by ordinary app features; `ensureRedisConnection()` checks for it and waits up to five seconds for its ready event. `config/queueRedis.ts` separately uses ioredis for BullMQ. It constructs both an exported `queueRedisConnection` and another connection inside `queueConnectionConfig`; whether both are consumed is caller-specific. Redis is mandatory for the standard startup path. The Socket.IO Redis adapter is described as safe to fall back to single-process mode, so cross-instance socket delivery may differ from the queue/cache dependency policy.

The SIG handlers in `index.ts` stop selected jobs, alert monitoring and fallback buffer, then stop queue workers, close queue manager connections and close the HTTP server. They do not visibly close the standard node-redis client, explicitly close the Socket.IO server/adapter, close Mongo/PostgreSQL pools, or stop every initialized polling/reconciliation service. `workerManager.stop()`/`queueManager.close()` do cover queue workers and queue-owned connections. The separate Mongo signal handler also creates an ordering race with this cleanup path.

### PostgreSQL

`postgres/pool.ts` lazily creates a `pg.Pool` on first access (`POSTGRES_URL`, default max 10, idle 30s, connect timeout 5s). The backend startup sequence has no visible Postgres connectivity preflight. `checkPostgresConnection()` exists, but no call from `index.ts` was found in this scope. Auth middleware/repositories can therefore attempt PostgreSQL after the HTTP process is serving; startup `/health` may still pass if PostgreSQL is unavailable. `closePostgresPool()` is used by migration/import/reconciliation CLIs, but no call from the main server shutdown handlers was found.

## Health and readiness semantics

- `GET /health` returns HTTP 200 in the ordinary branch with status `ok`. When both `enableQueues` and `enableRedis` are true it consults queue/worker health, but still responds HTTP 200 for `degraded` and `down`; it only changes the JSON status string. Any exception while building queue health falls back to basic HTTP 200 `ok`.
- `GET /api/health` always returns `{status:"ok"}` and does not check Mongo, PostgreSQL, Redis, workers or queue state.
- Dedicated payment and notification readiness routes return 200/503 according to domain readiness and are intentionally public for probes. Their scope is subsystem-specific, not whole-process health.
- Because liveness and readiness semantics are mixed across endpoints, an orchestrator using `/health` or `/api/health` as readiness can route traffic to a process whose worker queues are down or PostgreSQL/auth dependencies are unavailable. The route is a process liveness signal at best, not a complete dependency gate.

## Transaction and deployment assumptions

There are at least 48 static `startSession`/transaction references in the searched backend domains/controllers/services. Main startup enforces Mongo replica-set support except `NODE_ENV=test`, while some independent assignment/batch paths have transaction fallbacks or different guarantees (covered in route/delivery reports). This is a deployment constraint: standalone Mongo may allow basic endpoints but cannot satisfy the production transaction-dependent flows.

The code is not cleanly split into independent API and worker roles in `index.ts`; a deployment that scales this process horizontally will start per-process timers, reconciliation loops, consumers and queue workers on each replica unless individual services coordinate using distributed claims/locks. Socket cross-node fanout separately depends on adapter readiness. This report does not infer which deployment currently runs multiple instances.

## Findings to verify operationally

1. Resolve duplicate Mongo SIG handlers and make shutdown await one ordered lifecycle for HTTP, socket adapter, timers, workers and all data pools.
2. Decide which readiness endpoint represents required dependencies and return a non-2xx status for required service failures. Keep liveness distinct.
3. Decide whether PostgreSQL should be startup-required; currently no main-entry preflight is visible despite active identity lookup paths.
4. Confirm whether both queue ioredis clients are intentional and close all Redis clients on shutdown.
5. Inventory every initializer's stop API; index shutdown only covers a subset of its timer/poller startup calls.
6. Confirm multi-instance worker ownership and exactly-once/at-least-once behavior against distributed locks; process-local interval initialization repeats per replica.
7. Verify server startup latency and failure boundaries in a deployed process; this audit did not execute startup.

## Reviewed files

The companion `extra-runtime-infrastructure-coverage.json` lists the inspected source files and notes that coverage is bounded.
