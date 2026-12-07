# Redis, queues and workers

Redis service DNS and PONG were verified after backend recreation. Compose sets `REDIS_URL=redis://redis:6379`, depends on Redis health, and attaches services to one bridge network. Earlier the running backend had no network attachment (`Networks={}`), causing `EAI_AGAIN redis`; `docker compose up -d --no-deps --force-recreate backend` restored the correct network and health.

Queue and worker manager startup is embedded in backend `src/index.ts`; correction/click/sync workers start within one backend process. There is no separate worker container; use backend logs for worker events. Multiple backend replicas could duplicate in-process schedulers (no leader election found). Worker manager logs whole `job.data`, which can include personal/business data; reduce to safe identifiers. Queue startup was runtime-confirmed from logs; complete job execution was not.
