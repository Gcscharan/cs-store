# Final Dockerization report

## Answers to the requested questions

1. **Entire platform Dockerized?** No. Browser web + backend/infrastructure are Dockerized in development; native mobile runs on host/device. Production Compose is invalid.
2. **Inside Docker:** frontend dev server, backend API + in-process workers/schedulers, MongoDB, PostgreSQL, Redis, Mongo init job.
3. **Outside Docker:** browser/device clients, Expo native runtime, external providers. No standalone worker service.
4. **Why OTP disappeared?** Login/signup mock branch returned before old SMS console logging; detached Compose logs are separate from host `npm run dev` terminal. A local-only `[MOCK OTP]` line now appears in backend logs.
5. **OTP generation/verification?** Login/signup mock request and verification were exercised during prior user-directed test; current audit verified log output. It stores OTP in Mongo for this path, 10-minute expiry, three-attempt limit and single use. Other OTP channels remain partially verified; shared logs still require care.
6. **Safe dev diagnostics:** `docker compose logs -f backend | grep '[MOCK OTP]'`, only with development + mock OTP enabled. Avoid shared/prod logs.
7. **Functionality differences:** Docker uses local `cps-store` instead of host-configured external DB; mobile API sample points to stale host/port; web proxy works. Authenticated commerce/delivery flows not compared.
8. **Docker defects:** Backend temporarily detached from network (corrected); production compose invalid; stale duplicate compose; current DB/cache ports exposed pending recreation; mobile URL drift.
9. **Corrected:** Backend Compose recreation restored network; local mock OTP logging added; code removed from login/signup API response; audited email/SMS raw-code logs and hard-coded mail credentials removed; loopback DB/cache bindings and local log rotation declared for next recreation.
10. **Databases/cache:** Mongo rs0, PostgreSQL and Redis currently connected; PG schema has 11 migrations. Current runtime ports remain broadly exposed until containers are recreated with the revised Compose config.
11. **Workers:** Queue workers start in backend and Redis connectivity is verified; full job processing not audited. Schedulers are in-process.
12. **Portals:** Customer web page/product listing/proxy verified; admin/delivery SPA routes served and guards exist. Authenticated workflows unverified.
13. **Clients:** Browser web reaches Docker backend through Vite proxy. Mobile client URL config is stale and device connectivity unverified.
14. **Persistence:** Named volumes configured for Mongo, PG, Redis. No restart experiment/backup verification. Existing containers were not restarted to apply revised port/logging settings.
15. **One command:** default dev Compose can start stack.
16. **Command:** `docker compose up --build` (detached: `docker compose up --build -d`).
17. **Backend logs:** `docker compose logs -f backend`.
18. **Worker logs:** same backend stream, filter worker/queue events; no separate worker service.
19. **Unverified:** authenticated E2E, checkout/payments, delivery device workflows, provider callbacks, mobile devices, restart persistence, tests/builds and production runtime.
20. **Docker dev ready?** Usable for browser development with caveats; not fully parity-verified. Avoid exposure to untrusted networks.
21. **Docker production ready?** No.

See [Executive summary](00_EXECUTIVE_SUMMARY.md), [current architecture](02_CURRENT_DOCKER_ARCHITECTURE.md), and [blockers](20_REMAINING_BLOCKERS.md). Backend TypeScript no-emit check passed. No app or Docker image rebuild, broad test suite, or Expo export was done.
