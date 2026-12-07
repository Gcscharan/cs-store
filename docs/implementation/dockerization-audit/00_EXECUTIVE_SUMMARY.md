# Dockerization audit — executive summary

**Status (2026-12-07): Docker development is runtime-usable for browser web; full-platform parity is incomplete. Production configuration is not deployable as written.** Audit was performed on the existing containers and source without rebuilding images, running migrations, touching customer data, creating accounts/orders, or calling live providers.

## Runtime verified

- Compose services: MongoDB 7 + one-shot replica-set initializer, PostgreSQL 16, Redis 7, Express backend, Vite frontend. Current long-running containers are healthy on `dream_vyaparsetu-network`.
- Current container ports: web 5173, API 5002, Mongo 27017, PostgreSQL 5432, Redis 6379. Compose source now declares loopback-only DB/cache ports and local rotating logs; existing containers have not been recreated, so these changes are pending application. Frontend `/api` proxy and Socket.IO polling handshake work; product list API responds. Mongo, PostgreSQL and Redis have named data volumes. PostgreSQL and Mongo are reachable from backend; Redis DNS/PONG recovered after recreating the detached backend container.
- Backend starts queue workers inside the API process; no separate worker service. OTP/login/signup use Mongo `Otp`, while PostgreSQL has a separate identity OTP repository used by other flows.
- Login/signup mock OTP is emitted to backend stdout only when `NODE_ENV=development` and `MOCK_OTP=true`. Follow with `docker compose logs -f backend | grep '\[MOCK OTP\]'`.

## Confirmed defects and blockers

- `docker-compose.prod.yml` cannot be merged with the base: `nginx` has no image/build and the overlay asks for `production` stages not configured on the base Dockerfiles. Its proxy upstream port (5000) also differs from the main stack API port 5002.
- MongoDB, PostgreSQL and Redis publish on all host interfaces. Mongo has no auth in the local compose configuration. Do not use this compose configuration as production.
- `docker-compose.dev.yml` is a second conflicting legacy stack, with different DB names, Mongo topology and ports. Main Docker Mongo data (`cps-store`) is distinct from local development's configured external DB.
- Mobile example/dev URLs point to port 5001 and a fixed `10.0.0.1`; main Compose publishes 5002. Physical-device connectivity was not verified.
- OTP logging was tightened across audited email/SMS/payment/delivery paths; primary auth codes are only in explicit local mock logs, not API responses. Hard-coded provider credentials were removed from identified email utilities; revoke/rotate them before production.
- Customer/admin/delivery authenticated business flows were not executed. No test suites/builds were run; the request says not to rebuild, and shared working tree has extensive pre-existing changes.

See [21 Final report](21_FINAL_DOCKERIZATION_REPORT.md), [20 blockers](20_REMAINING_BLOCKERS.md), and the subsystem reports. Mobile native execution is host/device based; it is not a Compose service by design.
