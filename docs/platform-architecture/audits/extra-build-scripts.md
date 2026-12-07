# Build scripts, CI, migrations and worker activation audit

**Scope:** package/workspace scripts, GitHub workflow commands, PostgreSQL migration CLI, application background initialization and standalone worker entrypoints. Static source tracing only; no scripts, tests, migrations or builds were executed.

## Monorepo command map

- Root `build` runs backend build followed by frontend build (`package.json:22-24`). Backend build runs nine source guard scripts and TypeScript compilation (`backend/package.json:16-18`); frontend build runs polling discipline check, translation check, `tsc`, then Vite (`frontend/package.json:7-11`). Neither root build compiles the Expo app.
- Root `test` → `test:all` runs backend `test:all` plus frontend `test:e2e:ci` (`package.json:25-31`). Backend `test:all` covers unit, integration, security, abuse, chaos and API suites (`backend/package.json:86`). It does not run the mobile Jest suite. Frontend CI invokes Playwright E2E, not the separate Vitest unit scripts. The mobile package has Jest scripts but no root test-all/CI link (`apps/customer-app/package.json:1-28`).
- Backend `test:e2e` is a placeholder command that prints TODO and exits 0, so it can appear successful without executing end-to-end coverage (`backend/package.json:74`).
- Root `lint` calls backend lint and frontend lint (`package.json:42-47`), but `frontend/package.json` has no `lint` script. Backend `lint` is `eslint ... --fix`, so nominal lint mutates backend source. Root `lint:fix` aliases the same lint commands; frontend still has no lint command. These package-script inconsistencies are confirmed from manifests, not by execution.
- `mobile:customer` asks npm for workspace `@vyaparsetu/customer-app`, but the only app manifest is named `customer-app`; `mobile:delivery` requests `@vyaparsetu/delivery-app`, while `apps/delivery-app/package.json` is absent and the delivery role is inside customer-app. These root convenience scripts are mismatched with workspace package names/tree. Direct `dev:mobile` uses `cd apps/customer-app && npx expo start` and is present (`package.json:9,18-20`; `apps/customer-app/package.json:2`).
- Root `install:all` runs root npm install and then separate backend/frontend installs. Root workspaces include `apps/*`, backend, frontend and packages, so the later installs are redundant and can produce multiple lock/install states (`package.json:3-5,78-81`).
- Root `start` backgrounds backend and starts frontend preview, but does not build either first and has no readiness orchestration (`package.json:53-55`).

## CI workflow command findings

`.github/workflows/test.yml` integration job uses `working-directory: backend` and runs `npm run migrate:test` against a Postgres service (`.github/workflows/test.yml:98-110`). No `migrate:test` script exists in `backend/package.json`; the defined PostgreSQL command is `migrate:postgres` (`backend/package.json:19-24`). This is a concrete workflow/script mismatch likely to fail at that step. The workflow file also defines separate address, payment, mobile Detox, E2E and load jobs; their runtime success was not checked.

A second workflow, `.github/workflows/tests.yml`, separately runs root npm ci, backend unit/integration/property scripts (`tests.yml:1-55`). This overlaps the first test workflow and uses different service dependencies. The two workflows should not be read as one authoritative, reconciled pipeline. No deploy/release workflow was found in `.github/workflows` during this bounded check.

## Migration activation

- PostgreSQL migrations are invoked by explicit backend npm script `migrate:postgres` (`backend/package.json:19`), and `migrate.ts` runs only under `require.main === module`; it is not part of `backend/src/index.ts` startup. The runner uses advisory lock, schema_migrations version/checksum records, and a transaction for each migration (`backend/src/postgres/migrate.ts:27-82`).
- The root startup and Docker path therefore do not automatically apply PostgreSQL schema migrations; operators/CI must invoke the migration CLI separately. Staging/import/reconciliation scripts are separate explicit commands, not startup hooks (`backend/package.json:20-24,30-38`). Their execution against real data was not attempted.
- Some scripts have destructive-looking names (seed/reset/delete/migrate) and should be understood as explicit operator commands. This audit only read their registration, not their implementation or execution.

## Background process activation observed

`backend/src/index.ts` directly starts an inventory reservation sweeper, payment scanners/reconciliation, queue manager, fallback buffer, ranking, delivery reset, promo notification, experiment monitor, alert monitor and voice dictionary refresh during non-test startup (`backend/src/index.ts:741-845`). These are active startup paths, unlike a file's mere existence.

In contrast:

- `backend/src/jobs/dailySettlementJob.ts` exports `startDailySettlementJob`, but a source search found no import/call site in `backend/src`.
- `backend/src/jobs/videoCleanupJob.ts` exports `startVideoCleanupJob`, but a source search found no import/call site in `backend/src`.
- `backend/src/workers/trackingProjectionWorker.ts` is a separate process entrypoint connecting to Mongo then starting the projection worker; no package script or import from `index.ts` was found. Deployment must start this process separately if projection is expected.
- `routeAutoScheduler` is imported dynamically by an admin controller for schedule information, but no source evidence here that it autonomously registers a timer. Route automation service call-site findings are in `extra-delivery-automation.md`.

## Status summary

| Area | Source status | Caveat |
|---|---|---|
| Backend/frontend build | Connected | Expo/mobile build is separate; no build run in this audit |
| Backend test suites | Connected | Test suites not executed |
| Frontend unit tests | Available by script | Root `test:all` does not call them |
| Frontend E2E | Connected to root test | Browser availability/runtime not checked |
| Mobile Jest | Available in app manifest | Not linked in root test or CI workflows inspected |
| Backend E2E script | Placeholder | Exits 0 without running E2E |
| PostgreSQL migrations | Explicit CLI | Not automatic during app startup; CI calls missing script name |
| Tracking projection worker | Separate entrypoint | No package launch command/import found |
| Daily settlement/video cleanup | Functions exist | No production caller found in backend/src search |

## Reviewed paths

`package.json`, `backend/package.json`, `frontend/package.json`, `apps/customer-app/package.json`, `.github/workflows/test.yml`, `.github/workflows/tests.yml`, `backend/src/postgres/migrate.ts`, `backend/src/index.ts`, `backend/src/workers/trackingProjectionWorker.ts`, `backend/src/jobs/dailySettlementJob.ts`, `backend/src/jobs/videoCleanupJob.ts`, and targeted script/caller search results. First-party script inventory is not exhaustive; all registered scripts and source references relevant to this scope are represented above.
