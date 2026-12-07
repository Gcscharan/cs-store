# CI, build and deployment pipeline audit

Static source/configuration inspection only. No CI workflow was dispatched, no Docker image was built, and no deployment was run. This report describes repository wiring, not hosted-run history.

## CI workflows

Two active workflow files are present: `.github/workflows/test.yml` and `.github/workflows/tests.yml`.

### `test.yml` — extended test matrix

- Declares push and pull-request triggers on `main` and `develop`, Node 18, backend unit/integration, address tests, web Razorpay tests, mobile UPI/Detox, Playwright E2E matrix, main-only load tests, nightly property tests, and a summary job.
- The YAML document contains a second top-level `on:` key at the end for the cron schedule. Duplicate mapping keys make trigger interpretation invalid or parser-dependent; combine triggers under one key. The property job condition also mentions `workflow_dispatch`, but no manual trigger is declared.
- Integration job executes `npm run migrate:test`; `backend/package.json` has no `migrate:test` script. It provisions PostgreSQL and Redis but no MongoDB service, despite order/business tests generally being Mongo backed. The job should be reconciled to the actual test DB needs and migration script.
- Both web payment and E2E jobs run `npm ci` from `frontend/`, but there is no `frontend/package-lock.json`; only the root and backend lockfiles were found. `npm ci` requires a matching lockfile.
- The mobile payment job runs `npx detox ...`, but `apps/customer-app/package.json` does not declare Detox and the mobile app has no package lockfile. The workflow does not install or build the app’s dependencies through the root workspace. This command is therefore not wired to a reproducible dependency install in the current tree.
- Main-branch load job references `tests/load/e2e-flow.yml`, which is absent; only `address-validation.yml` and `payment-processing.yml` exist under `tests/load/`.
- `test-summary` omits the load and property jobs from its `needs` and pass/fail expression. The load job is downstream of E2E and property job is conditional, but neither appears in reported outcome.
- Artifact uploads use v3 actions; hosted action lifecycle/support was not checked. Test credential values are referenced through GitHub secrets and are not present in source.

### `tests.yml` — simpler test workflow

- Runs on pushes to `main` and all pull requests. It separately runs root workspace unit, integration and property scripts on Node 18.
- Integration starts MongoDB and Redis but not PostgreSQL; compare this with integration tests that use PostgreSQL-backed identity and the more elaborate workflow. Environment variables are not explicitly set here beyond `SILENT_TESTS`, so test config defaults determine which backends are used.
- It duplicates test execution already described in `test.yml`; the workflows have different services, triggers and job coverage. A single source of truth is not evident.

## Package commands and build gates

- Root `build` chains backend then frontend build. Backend build runs nine static CI safety scripts before TypeScript compilation. Frontend build runs a polling discipline checker, translation checker, TypeScript compilation and Vite build.
- Backend `test:e2e` is a deliberate TODO stub that exits zero. It must not be interpreted as E2E coverage. Root `test:e2e` delegates to frontend instead.
- `frontend/test:e2e:ci` uses Playwright JUnit output; web workflow runs `test:e2e` from the frontend workspace. The project’s Playwright config and actual test discovery/server setup were not exercised in this audit.
- Backend `lint` invokes ESLint with `--fix`, so it mutates files. Neither checked-in GitHub workflow runs the repository lint/build commands as a dedicated gate.
- Root has workspace packages and a root lockfile. Backend has its own lockfile. Frontend and mobile package directories have no lockfiles in the inspected checkout, despite CI invoking `npm ci` in frontend and mobile subdirectories.

## Deployment validation script

`scripts/validate-deployment.sh` refers to `docker-compose.override.yml`, `docker-compose.prod.yml`, `nginx/nginx.prod.conf`, `scripts/mongo-init.js`, `.github/workflows/ci.yml`, and deployment docs. Some required paths (such as `.github/workflows/ci.yml`) do not exist in this repository; the actual workflows live in `test.yml` and `tests.yml`. Its final messages claim Docker configuration/workflow/docs are valid after existence/grep checks, without testing image builds, service health, production env completeness, or deployment behavior. It is a legacy/stale checker, not a deployment proof.

## Runtime and release configuration

- Root scripts expose Docker Compose build/up/down operations and multiple deployment Compose variants. Production image and compose configuration were not runtime-validated in this CI-focused subaudit; see the dedicated deployment/infrastructure report.
- EAS configuration defines development, preview and production builds, remote versioning and Android submission to the internal track. Mobile EAS config hardcodes development and production API base URLs (not credentials); actual build profile usage and server availability were not verified.
- No deploy/publish workflow was found in `.github/workflows/`; the current workflows are test-only. Release/deployment is therefore not shown as automated by GitHub Actions in this source snapshot.

## Findings summary

1. Duplicate `on` mapping in `test.yml` leaves CI triggers parser-invalid/ambiguous.
2. `migrate:test` script is missing; integration DB topology is inconsistent between workflows.
3. Frontend and mobile `npm ci` invocations lack subproject lockfiles; Detox dependency is undeclared.
4. Main load suite references absent `e2e-flow.yml`.
5. Test-summary omits conditional property and load-test outcomes.
6. A backend E2E script intentionally succeeds without running tests.
7. Deployment validator checks stale filenames/workflow paths and overstates validation.
8. Two workflows duplicate suites with differing triggers/services; no automated release workflow found.

## Reviewed source paths

- `.github/workflows/test.yml`
- `.github/workflows/tests.yml`
- `package.json`
- `backend/package.json`
- `frontend/package.json`
- `apps/customer-app/package.json`
- `eas.json`
- `apps/customer-app/eas.json`
- `scripts/validate-deployment.sh`
- `backend/Dockerfile`
- `frontend/Dockerfile`
- `tests/load/address-validation.yml`
- `tests/load/payment-processing.yml`
- `backend/package-lock.json` and root `package-lock.json` presence; frontend/mobile lockfile absence

