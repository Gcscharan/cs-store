# Deployment, Docker and reverse-proxy audit

Static inspection of Compose, Dockerfiles, Nginx, ignore files and server health endpoints. Compose `config --quiet` was run for validation; no images were built and no containers or services were started. Paths below are repository-relative. Findings are current working-tree state.

## Topology observed

The default Compose stack (`docker-compose.yml`, automatically merged with `docker-compose.override.yml`) runs MongoDB 7 as a one-node `rs0` replica set, a `mongo-init` one-shot initializer, Redis 7, PostgreSQL 16, a development backend, and Vite frontend. Mongo/Redis/Postgres use named volumes. The backend waits for all three dependencies to become healthy; the frontend waits for backend health. The default backend and frontend bind source directories and are development images.

Other topologies exist independently:

- `docker-compose.dev.yml` is a legacy `cps-store` stack using backend port 5000, no Postgres, and simple `depends_on` ordering.
- `docker-compose.prod.yml` is an overlay intended for `docker-compose.yml`, but currently cannot be normalized by Compose (see confirmed failure below).
- `docker-compose.railway.yml` defines a separate backend/frontend/Redis stack with externally supplied Mongo URI and secrets; Compose accepts its structure but warns for unset required variables when the local environment does not provide them.
- Dockerfiles contain separate frontend development and production stages, a standalone backend development Dockerfile, and a standalone backend production Dockerfile.
- `nginx/nginx.conf`, `nginx/nginx.prod.conf` and `frontend/nginx.conf` represent three different proxy configurations. Their upstream ports and deployment responsibilities do not align consistently.

## Confirmed deployment blockers and mismatches

### Production Compose overlay is invalid

`docker compose -f docker-compose.yml -f docker-compose.prod.yml config --quiet` exits 1 with: `service "nginx" has neither an image nor a build context specified`. The base Compose file has no Nginx service definition; the production overlay adds restart/volumes/resources only. It also does not publish 80/443 for this Nginx service.

The same overlay asks the backend and frontend builds for `target: production`, but the inherited base build definitions point at `backend/Dockerfile.dev` and `frontend/Dockerfile.dev`; neither Dockerfile defines a `production` stage. The backend's `production` image is a separate `backend/Dockerfile`, and the frontend's production stage is in `frontend/Dockerfile`. The overlay does not switch those Dockerfile paths or build contexts. Fixing only the missing Nginx image would therefore still leave build-target failures.

### Nginx upstream ports disagree with service ports

`nginx/nginx.conf` and `nginx/nginx.prod.conf` proxy backend to port 5000 and frontend to 5173. The current default stack uses backend port 5002 and frontend 5173. The Railway stack runs the backend on configured `PORT` (default 5001) and its frontend production Nginx on 8080. Thus the Nginx configs do not describe one matching deployment topology.

The production Nginx file expects `nginx/ssl/cert.pem` and `key.pem`, but there is no `nginx/ssl` directory in the repository checkout. The production Compose overlay bind-mounts that absent path.

### Standalone backend production Dockerfile has questionable build contract

`backend/Dockerfile` is a single stage and has no stage named `production`, despite the production overlay's target request. Its `EXPOSE ${PORT}` is expanded from build-time `ARG PORT=5001`; runtime Railway `PORT` may differ. Compose Railway publishes `${PORT}:${PORT}`, but the standalone Dockerfile health check uses runtime `PORT`, so health check can work if the process binds it. The file runs `npm install` rather than a lockfile-driven `npm ci` and does not declare a production-only dependency install or non-root runtime user.

### Frontend Nginx marks JavaScript as Brotli without enabling static Brotli

`frontend/nginx.conf` adds `Content-Encoding br` and JavaScript content type to every `.js` path (lines 72–76), while the actual Brotli directives are commented out and `frontend/Dockerfile` does not generate `.br` assets. Requests can receive ordinary JavaScript bytes advertised as Brotli, which browsers cannot decode. The same config permits broad `http:`, `https:`, `data:`, `blob:` and `unsafe-inline` sources in CSP; the central production Nginx uses a different policy.

## Network, storage and secret configuration

- Default Compose publishes MongoDB `27017`, Redis `6379`, and PostgreSQL `${POSTGRES_PORT:-5432}` to the host. These images are configured without authentication in this Compose file. This is acceptable only on a trusted development host; the same base services are inherited by the intended production overlay.
- The default Postgres password falls back to the literal development value `dev_postgres_change_me`. Backend `POSTGRES_URL` uses the same fallback. Keep this strictly local and require externally managed credentials in any reachable environment.
- Railway Compose has no MongoDB service and passes Mongo URI/secrets through environment interpolation (appropriate for externally managed deployment secrets), but missing values interpolate to empty strings and generate warnings; Compose structure validation does not establish that deployment has all required values.
- Railway exposes only backend and frontend; Redis is internal to its Compose network. Redis has no authentication configured. The production overlay also inherits the default Mongo/Redis/Postgres host port publications.
- The root `.dockerignore`, `backend/.dockerignore`, and `frontend/.dockerignore` exclude `.env` files, dependencies, build output and common generated files. The root ignore has exceptions for `.env.example` / `.env.sample`. No credential values are reproduced in this report.
- Vite build arguments include Maps key, Razorpay public key and Sentry DSN. Those are delivered in client build output and must be treated as public client configuration, not server secrets.

## Health and dependency behavior

Backend exposes `/health` and `/api/health` from `backend/src/createApp.ts`. `/api/health` is a basic unconditional 200. `/health` optionally checks queues/workers but catches errors and also returns 200 with basic status. Default Compose and Railway backend probes target `/api/health`; they confirm the HTTP process answers, not database connectivity or payment readiness. Frontend probes test `/` in development and `/health` in Railway; `frontend/nginx.conf` defines `/health` as a static unconditional 200, not an upstream check.

Default Compose uses health-conditioned `depends_on` for backend, with replica-set initialization required before startup. The legacy dev file uses short-form ordering only, so backend may start before Mongo/Redis is ready. Railway uses health-conditioned Redis but only ordering for frontend→backend. No readiness gate verifies external Mongo reachability before the backend is marked healthy.

## Validation results

Commands run without exposing resolved environment values:

| Configuration | Result |
|---|---|
| `docker compose config --quiet` | Pass |
| `docker compose -f docker-compose.yml -f docker-compose.prod.yml config --quiet` | Fail: Nginx service lacks image/build context |
| `docker compose -f docker-compose.railway.yml config --quiet` | Pass, with warnings for unset required environment variables and obsolete `version` key |
| `docker compose -f docker-compose.dev.yml config --quiet` | Pass, with warnings for unset OAuth/Maps variables and obsolete `version` key |

The Compose CLI validation does not build Dockerfiles or verify whether each declared target stage exists, whether a runtime image can start, or whether the deployed port and provider configuration is correct.

## Reviewed files

- `docker-compose.yml`
- `docker-compose.override.yml`
- `docker-compose.dev.yml`
- `docker-compose.prod.yml`
- `docker-compose.railway.yml`
- `backend/Dockerfile`
- `backend/Dockerfile.dev`
- `backend/.dockerignore`
- `frontend/Dockerfile`
- `frontend/Dockerfile.dev`
- `frontend/.dockerignore`
- `frontend/docker-entrypoint.sh`
- `frontend/nginx.conf`
- `nginx/nginx.conf`
- `nginx/nginx.prod.conf`
- `.dockerignore`
- `backend/src/createApp.ts`
- `backend/src/index.ts`
- root, backend and frontend `package.json` scripts

This is a bounded infrastructure audit; it does not inspect all cloud-hosted settings, registry credentials, host firewall rules, active TLS certificate provisioning, or the live deployment environment.
