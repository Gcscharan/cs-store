# Docker container inventory

Source: `docker-compose.yml`, override, Dockerfiles and `docker compose ps/images/networks/volume ls` on 2026-12-07.

| Service | Runtime/config | Dependencies | Ports/volume | State |
|---|---|---|---|---|
| `mongodb` | Mongo 7, single-node `rs0` | none | 27017; `dream_mongodb_data` | healthy |
| `mongo-init` | one-shot replica-set init | mongodb healthy | no persistent state | exited 0 as expected |
| `postgres` | PostgreSQL 16 | none | 5432; `dream_postgres_data` | healthy |
| `redis` | Redis 7 | none | 6379; `dream_redis_data` | healthy |
| `backend` | `backend/Dockerfile.dev`, ts-node-dev | Mongo init, PG, Redis healthy | 5002 | healthy after recreation |
| `frontend` | `frontend/Dockerfile.dev`, Vite | backend started | 5173 | healthy |

All services use `dream_vyaparsetu-network`; restart policy `unless-stopped`; Docker `local` log driver is now declared in Compose for rotation; existing containers retain the prior driver until recreated. Backend and frontend source are bind-mounted in development. Expo app and workers are not separate Compose services; workers initialize in backend. Compose source now declares DB/cache ports loopback-only; current containers have not been recreated, so runtime bindings remain unchanged until then. Production compose is invalid; see report 18.
