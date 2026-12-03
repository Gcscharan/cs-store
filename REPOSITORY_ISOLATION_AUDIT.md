# VyaparSetu Repository Isolation Audit

**Audit date:** 2026-12-01 (client date)  
**Scope:** Read-only inspection of the current checkout. No build, test, migration, or history-changing command was run.  
**Evidence note:** This report was generated against the working tree, which has 40 existing changed/untracked status entries. Findings about tracked files are from this checkout; do not discard or overwrite those working changes. No secret values are reproduced.

## 1. Executive summary

The repository is a broad npm-workspace monorepo with three substantial runtime systems: a Vite/React website in `frontend/`, an Expo/React Native app in `apps/customer-app/`, and an Express/Socket.IO backend in `backend/`. The website and mobile app are distinct applications, but they are not presently isolated: both import `@vyaparsetu/shared-utils`; mobile additionally imports `@vyaparsetu/types` and `@vyaparsetu/i18n`. Their package manifests use `"*"` workspace versions and the root `package.json` owns the workspace map. Mobile TypeScript paths explicitly point outside the app into `../../packages`.

**Readiness: not ready for direct directory-only extraction.** The key blockers are shared package sourcing/build rules, incompatible/ambiguous package manifest identity (`frontend` is `cps-store-frontend`; mobile package is `customer-app`), root workspace/script/config assumptions, two competing Android project trees, and CI/Docker workflows built around the monorepo root. There is no `@vyaparsetu/api-client` package in `packages/`; clients implement their own API clients. No imports from client code into backend source were found in the source-import scan, so backend is a network service boundary rather than a local library dependency.

**Recommended target:** keep backend as its own service/repository boundary (it can remain in this current repository during a staged transition); establish independent web and mobile repos after making each client self-contained, preferably consuming versioned shared contracts/utilities from a dedicated private package repository/registry. Avoid copying mutable shared source into both clients as the long-term approach. Preserve old history via filtered Git extraction after dependency work and CI validation; do not rewrite the current repository in place.

## 2. Current repository architecture

| Area | Location | Ownership/role | Extraction note |
|---|---|---|---|
| Web app | `frontend/` | React, Vite, React Router, Redux Toolkit/RTK Query, Socket.IO client, tests, Docker/nginx/Railway config | Candidate for web repo, but depends on root workspace and `packages/shared-utils`; root CI/Docker references it. |
| Mobile app | `apps/customer-app/` | Expo/React Native customer/admin/delivery experience, navigation, Redux persistence, native configuration, assets/tests | Candidate for mobile repo; TypeScript aliases currently reach `../../packages`. |
| Backend | `backend/` | Express API, Socket.IO server, persistence/integrations, tests, migrations and scripts | Independent deployment/service boundary; own `package.json` and lockfile. |
| Shared packages | `packages/{types,shared-utils,i18n}` | Types, business/helper functions and translations | Currently workspace-resolved; no API client package present. |
| Root orchestration | `package.json`, `package-lock.json`, `tsconfig.json`, `docker-compose*.yml`, scripts | Workspace resolution and cross-service developer/test orchestration | Must be replaced or deliberately retained in a platform/backend repo; root lockfile is not suitable as each app's independent lock. |
| QA/tools | `qa/`, `scripts/`, `playwright-mcp/`, `tests/` | Cross-app QA, utilities, automation | Assign each tool by actual target/dependencies; some will be backend/platform or CI repo rather than clients. `playwright-mcp` has a nested `.git` and root `.gitmodules` mapping error. |
| Deployment | `nginx/`, root compose files, `frontend/Dockerfile*`, `backend/Dockerfile*`, `services/embedding-service/`, `.github/` | Mixed client/backend/infrastructure workflows | Split per deployment owner. Compose is currently root-context based. |
| Docs/reports | Root Markdown, `docs/`, `reports/`, `release/`, `.kiro/`, `.windsurf/`, `.idea/`, `.vscode/` | Product, audit, IDE or generated documentation | Review for secrets/internal operational details and ownership before migration; do not bulk-copy all reports into client repos. |

### Significant directory inventory

| Directory/file | Purpose and owner | Web | Mobile | Shared / generated / independent? |
|---|---|---:|---:|---|
| `frontend/src/` | Browser UI, app shell, routes/pages, admin/delivery, hooks, state, API, payments, locales | Required | No | Web-owned; internally organized into `app/`, `api/`, `store/`, `pages/`, `components/`, `contexts/`, `hooks/`, `utils/`, `payments/`, `locales/`, `test/`. |
| `frontend/public/` | Browser static assets, `sw.js`, manifest, sitemap, placeholders | Required | No | Web-owned assets; service worker is browser-specific. |
| `frontend/tests/`, `frontend/src/test/` | Playwright e2e and Vitest logic tests | Required | No | Web-owned; some e2e tests expect backend endpoints and test credentials. |
| `frontend/dist/` | Built website output, tracked files exist | Deployment artifact | No | Generated and environment-sensitive; do not migrate as source of truth. Rebuild in CI. |
| `frontend/Dockerfile*`, `nginx.conf`, `railway.toml` | Web deployment/build | Required | No | Rework Docker build context away from root workspace and package mount. |
| `apps/customer-app/src/` | React Native screens/navigation/components/services/state | No | Required | Mobile-owned; contains customer, admin and delivery flows. App navigation entry is `index.ts`/`App.tsx`; Expo config says entry `./index.ts`. |
| `apps/customer-app/assets/` | App icon/splash and bundled image assets | No | Required | Mobile-owned; inspect all native assets before excluding anything. |
| `apps/customer-app/src/api/`, `services/`, `hooks/` | Axios/RTK Query API, auth, socket, location, notifications | No | Required | Mobile-local implementation; talks to backend over HTTP/Socket.IO. |
| `apps/customer-app/src/__tests__/`, nested `__tests__/`, `scripts/` | Jest tests and legacy/manual integration scripts | No | Required | Mobile-owned, but several tests derive monorepo root and read `.env`; revise in extraction. |
| `apps/customer-app/android/`, `ios/` | Expo prebuild native projects (Gradle and Xcode project/Podfile present) | No | Required if retaining committed native projects | These are app-specific native project trees. `.xcode.env.local` is machine-specific. Native files contain potentially sensitive configuration; inspect tracked artifacts before migration. |
| Root `android/` | Second Android Gradle app project, package namespace `com.vyaparsetu` | No | Unclear/likely stale or alternate | Root `app.json` points to mobile entry under `apps/customer-app/index.ts`, but app-specific Expo config is under `apps/customer-app/app.json`; root Gradle project has distinct Kotlin/namespace and generated resources. No iOS counterpart. Treat as unresolved legacy/alternate project; compare native package IDs/build history before removal. Do not copy it automatically. |
| `backend/src/` | API domains, routes, models, jobs, queues, services, middleware, migrations | No local import | No local import | Backend-owned. HTTP API and Socket.IO server are the coupling boundary. |
| `backend/tests/`, `backend/src/**/__tests__/` | Unit, integration, property, security, API and load tests | No | No | Backend-owned; dependent databases/services needed. |
| `backend/.env.example` | Backend configuration template | No | No | Backend-owned template; secrets are not to be copied to clients. |
| `packages/types/` | `@vyaparsetu/types` TypeScript exports | Indirect contract | Direct | Workspace package; extraction needed for mobile, although web source scan did not show direct import. |
| `packages/shared-utils/` | `@vyaparsetu/shared-utils` source and tracked `dist/` | Direct | Direct | Shared dependency; package exports only `dist` while TS aliases point at source for mobile. Must define build/publish contract. |
| `packages/i18n/` | `@vyaparsetu/i18n` React/i18next resources | No direct evidence | Direct | Workspace package. Web currently has its own `frontend/src/locales` and language context. |
| `services/` | Auxiliary embedding service (Python) | Indirect backend feature | No direct evidence | Backend/platform deployment; separate language/runtime. |
| `scripts/` | Root dev/network/bootstrap/QA scripts | Mixed | Mobile scripts included | Classify and relocate only scripts required by the target; root scripts refer to workspaces/paths. |
| `qa/`, `mcp-screenshots/`, `reports/` | QA automation, run artifacts, screenshots | Some web | Some mobile | Mostly tooling/artifacts, not runtime dependencies; review selective ownership and generated data. |
| `docker-compose*.yml` | Multi-service development/deploy orchestration | Uses web | Not app build | Platform/backend workspace concern. Compose mounts `./packages` into frontend, confirming source workspace dependence. |
| `.github/workflows/` | Current CI workflows | Mixed | Mixed | Workflows include root, backend, frontend and mobile jobs; split/adapt after repository boundaries are chosen. |

## 3. Web application audit

**Evidence:** `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/store/`, `frontend/src/app/`, `frontend/src/config/`, and `frontend/src/hooks/`.

- Browser entry is `frontend/src/main.tsx`, then `App.tsx`; Vite config loads React plugin and serves on port 3000, proxying `/api` and `/socket.io` to `VITE_API_PROXY_TARGET` defaulting to `localhost:5002`.
- Routing is in the app source (React Router dependency); Redux Toolkit and RTK Query are in `src/store` and `src/app`. API setup includes Axios/RTK Query; `src/config/runtime.ts` resolves `VITE_API_URL`, and `src/app/api` is consumed by feature APIs.
- Customer, admin, and delivery experiences coexist in the same browser app (`src/pages`, `src/admin`, `src/components/delivery`). Authorization is client presentation; backend remains authoritative.
- Payments include Razorpay web SDK package `razorpay`; real secrets belong only on backend. Socket.IO client hooks/components connect to backend server. Browser service worker and PWA assets live under `public/`.
- Tests include Vitest logic in `src/test/logic` and Playwright in `tests/`; package scripts expose typecheck/build/unit/e2e. `build` invokes polling-discipline and translation scripts, TypeScript and Vite.
- Dependencies external to `frontend/`: `@vyaparsetu/shared-utils` via root workspace; root `node_modules`/lockfile and workspaces; root Docker compose references and `packages` mount; Vite `tsconfig.node.json` is local. No root TS config extension is evident for the app config.
- No web imports of backend source were found. Web backend coupling is API URLs, REST contract, cookies/tokens, CORS, and socket events.

**Isolation requirement:** create app-owned package lock and CI; either publish the used shared-utils APIs or replace with a versioned client package; copy/adapt Docker configuration with `frontend/` as build root; define web environment template and hosting config in the new repo. Check imports from `@vyaparsetu/shared-utils` in `CartPage.tsx`, `CheckoutPage.tsx`, `OrderDetailsPage.tsx`, `OrderTrackingPage.tsx`, `AddressesPage.tsx`, `usePincodeValidation.ts`, `DeliveryFeeDisplay.tsx` and related components.

## 4. Mobile application audit

**Evidence:** `apps/customer-app/package.json`, `app.json`, `eas.json`, `tsconfig.json`, `index.ts`, `App.tsx`, and `src/{navigation,api,store,hooks,services,screens}`.

- Expo managed/prebuild React Native app; it is not a separately authored Kotlin application. The app entry is `index.ts`; `App.tsx` hosts providers/navigation. App-specific Expo config specifies Android package `com.vyaparsetu.customer`, iOS bundle identifier same reverse-DNS identity, location permissions, maps key placeholder, notifications and Firebase plugins.
- Customer/admin/delivery navigators and screens coexist. Redux Toolkit and persistence use AsyncStorage/redux-persist. API is implemented locally under `src/api` with Axios/RTK Query; API base URL is read from `EXPO_PUBLIC_API_URL`. Socket clients connect to the backend; `expo-location`, background tasks, push notifications/Firebase, Google sign-in/maps, secure storage and `react-native-razorpay` are native integration dependencies.
- `eas.json` defines development/preview/production profiles and embeds API URLs. Mobile `.env.example` identifies app-facing values. Public `EXPO_PUBLIC_*` values are bundled; they cannot be treated as secrets. Google, payment public key and Sentry DSN need platform-restricted/public-key handling; backend secrets stay backend-only.
- `tsconfig.json` directly maps `@vyaparsetu/types`, `shared-utils`, and `i18n` to `../../packages/...`. `package.json` uses `*` versions for all three. Tests include Jest and numerous integration/manual scripts; some tests assume monorepo root by resolving four parent levels and reading app `.env`.
- `apps/customer-app/android/` and `ios/` contain native project artifacts. EAS can generate native projects from app config when native dirs are absent/ignored; current app tree has them present, so determine whether the team maintains native diffs or regenerates. `ios/.xcode.env.local` is machine-specific and should not be treated as portable configuration.
- Root `android/` is a separate Gradle project and is also tracked. Root `app.json` has an Expo project/entry pointing into `apps/customer-app`, while app-specific `app.json` sets distinct native package identity. This indicates conflicting config lineage; exact active build cannot be determined from static config alone. Compare Gradle `applicationId`, Expo prebuild output/config plugin state, EAS build history and installed package identity before deciding which tree is canonical.

**Isolation requirement:** move app source, app-specific config/assets/native directories (after canonicality decision), tests and EAS setup; replace TS aliases with installed package imports; generate its own lockfile; separate test helpers from root assumptions; verify clean checkout install, Expo config resolution and native builds.

## 5. Backend dependency boundary

`backend/src/createApp.ts` configures CORS, JSON/security middleware, health and OpenAPI endpoints, then mounts API routes. `backend/src/index.ts` creates HTTP server and Socket.IO server. Clients depend on the backend through REST `/api`, Socket.IO, auth/session/token formats, payment flows, upload/media routes, and CORS; neither should import backend implementation files.

The backend owns MongoDB and PostgreSQL migration support, Redis/queues, Cloudinary, Razorpay, notification providers, maps and other server integrations. Its `.env.example` includes server secrets and runtime configuration; client repositories should not receive backend `.env*`, migration data, signing credentials, or service credentials. Health endpoints include `/health` and `/api/health`; `/openapi.json` is exposed. Backend compatibility should be preserved through contract tests and a documented API/event version policy.

**Recommendation:** keep backend in the existing repository during the first client extraction, but treat it as a separate deployable boundary. Later, either make this a backend/platform repo or extract backend plus its migrations/deployment/tests coherently. Do not pull business logic into clients to avoid the shared dependency problem.

## 6. Shared package analysis

| Package | Entry/exports and dependencies | Consumers evidenced | Platform traits | Recommendation |
|---|---|---|---|---|
| `@vyaparsetu/types` (`packages/types`) | `src/index.ts` via `main` and `types`; no dependencies listed | Mobile `authSlice.ts`, `src/types/index.ts`; no direct web import found | TypeScript-only API contracts | Publish/version as a private package or place schemas in a dedicated contracts repo and generate client types. Avoid maintaining independent copies. Validate that declaration/runtime resolution works outside workspace. |
| `@vyaparsetu/shared-utils` (`packages/shared-utils`) | `dist/index.js`, `dist/index.mjs`, declarations; subpath exports `./delivery`, `./pincode`, `./timeline`, `./payment`; build uses tsup. Source `deliveryFeeCalculator.ts` imports `@vyaparsetu/types` | Web and mobile import root package functions/types; package source itself imports `@vyaparsetu/types` | Mostly business logic; runtime compatibility and TS dependency need inspection per export | Separate versioned private package; build/publish artifacts and declare the `@vyaparsetu/types` dependency. Do not rely on `dist` committed in a workspace or TS alias to source. |
| `@vyaparsetu/i18n` (`packages/i18n`) | `src/index.ts`; dependencies `i18next`, `react-i18next`, peer `react` | Mobile `src/i18n/index.ts`; web uses local `frontend/src/locales` (no package import found) | React integration; platform neutrality of resource data not established | Either make package platform-neutral resource data consumed by both, or keep mobile-owned if only mobile needs it. If shared long-term, version it and test React Native compatibility. |
| `@vyaparsetu/api-client` | Not found under `packages/`; no package manifest/import evidence | None | Clients instead implement local API layers | Do not include in extraction map as existing. Consider future generated/typed SDK only after API contract is formalized. |

### Consumer matrix

| Package | Web | Mobile | Backend | Current state |
|---|---|---|---|---|
| `@vyaparsetu/types` | No direct source import located | Yes | No direct package import located | workspace alias/requirement in mobile manifest; transitive dependency of shared-utils |
| `@vyaparsetu/shared-utils` | Yes | Yes | No direct source import located | required by both clients |
| `@vyaparsetu/i18n` | No direct package import located | Yes | No | mobile-only consumer found |
| `@vyaparsetu/api-client` | No | No | No | package absent |

## 7. Cross-directory import report and dependency graph

### Source imports / build dependencies

| Importer | Dependency | Kind | Extraction resolution |
|---|---|---|---|
| `frontend/src/pages/{CartPage,CheckoutPage,OrderDetailsPage,OrderTrackingPage,AddressesPage}.tsx`, `frontend/src/hooks/usePincodeValidation.ts`, various shared UI components | `@vyaparsetu/shared-utils` | Runtime/type package import | Publish package or replace with local independently maintained code after API parity tests. |
| `apps/customer-app/src/store/slices/authSlice.ts`, `src/types/index.ts`, `src/screens/products/ProductsListScreen.tsx` | `@vyaparsetu/types` | Type imports/re-export | Versioned contract package / generated types. |
| Mobile orders/pricing flows | `@vyaparsetu/shared-utils` | Runtime/type package import | Same shared package release as web. |
| `apps/customer-app/src/i18n/index.ts` | `@vyaparsetu/i18n` | Runtime package import | Publish or intentionally make mobile-owned. |
| `packages/shared-utils/src/delivery/deliveryFeeCalculator.ts` | `@vyaparsetu/types` | Internal package import | Declare dependency and build types in publishable package. |
| Mobile `tsconfig.json` | `../../packages/{types,shared-utils,i18n}/src` | Build-time alias | Remove monorepo-relative paths; resolve installed package exports. |
| Root `package.json` | `packages/*`, `apps/*`, `backend`, `frontend` | Workspace package resolution and shared scripts | Each target needs independently resolvable package manifests/lockfile. |
| `docker-compose.yml` frontend service | `./packages:/app/packages:ro` | Build/runtime dev mount | Remove package mount only after shared package install/build flow works. |
| `frontend/Dockerfile*`, compose, `.github/workflows/*` | Root build context/workspace installs | Deployment/CI dependency | Rebase workflows and Docker context per repo. |
| Mobile physical-device tests | Resolve repository root four levels up and read `.env`/workspace files | Test-only cross-tree assumption | Replace with app-local fixtures/config. |
| Clients to backend | HTTP APIs and Socket.IO, no source imports | Network/service dependency | Document/version contracts; keep URL/auth/CORS/socket compatibility. |

**Dependency graph:**

```text
Web (frontend) ── REST + Socket.IO ──> Backend (backend) ──> DB/Redis/payment/media/notifications
       │                                  ▲
       └── @vyaparsetu/shared-utils        │
                                          │
Mobile (apps/customer-app) ─ REST + Socket.IO
       ├── @vyaparsetu/shared-utils
       ├── @vyaparsetu/types
       └── @vyaparsetu/i18n

Root npm workspaces / root scripts / Compose / CI currently resolve and orchestrate these pieces.
```

## 8. Environment ownership matrix

The tracked `.env` files are ignored by root `.gitignore`; names and sample values are taken from source/templates only. Actual local values were not inspected or reproduced. Audit of environment references is broad but not exhaustive for every backend provider variable; see unresolved scope note.

| Variable(s) | Consumer / purpose | Sensitivity | Template/config source | Destination |
|---|---|---|---|---|
| `VITE_API_URL` | Web REST origin; required by `frontend/src/config/runtime.ts` in production | Public URL | `frontend/.env.example`, source | Web repo deployment env |
| `VITE_API_PROXY_TARGET` | Vite dev `/api` and socket proxy | Non-secret internal URL | `frontend/vite.config.ts`, Compose | Web local/dev config |
| `VITE_CDN_URL` | Vite base path | Public config | Vite config/template | Web |
| `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_MAP_ID` | Web map display | Public but restrict by referrer/API | `frontend/.env.example`, `vite-env.d.ts` | Web; restrict key |
| `VITE_RAZORPAY_KEY_ID` | Web checkout public key (check exact usage) | Public key | typed env/deploy compose | Web; backend owns secret counterpart |
| `VITE_SENTRY_DSN`, `VITE_DEV_LOW_POWER`, `VITE_REFUNDS_UI_ENABLED` | Web telemetry/development/feature flag | Public config | source references | Web |
| `EXPO_PUBLIC_API_URL` | Mobile REST/socket URL | Public URL | mobile `.env.example`, `eas.json` | Mobile EAS/local env |
| `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Mobile Maps/login | Client-visible restricted identifiers/keys | mobile `.env.example` and `app.json` | Mobile/EAS; platform restrictions |
| `EXPO_PUBLIC_RAZORPAY_KEY_ID`, `EXPO_PUBLIC_MERCHANT_NAME`, `EXPO_PUBLIC_MERCHANT_UPI_VPA` | Mobile checkout/merchant UI | Client-visible; validate business/security handling | mobile template/source | Mobile (public config only); server validates payments |
| `EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_DEV_MODE` | Mobile telemetry/dev behavior | Public config | source/template | Mobile |
| `TEST_*`, `CRAWL_*`, `PLAYWRIGHT_BASE_URL`, `BACKEND_URL` | Client test scripts and e2e | Test credentials can be sensitive | source references/workflow | CI secret store, client test env; remove defaults that are real credentials |
| `MONGODB_URI`, `POSTGRES_URL`, `REDIS_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `CLOUDINARY_API_SECRET`, email/SMS/provider credentials, `EXPO_ACCESS_TOKEN` | Backend persistence, auth, payment, media, providers, push | Secret | `backend/.env.example` / backend source | Backend deployment only; never client repos |
| `PORT`, `NODE_ENV`, `CORS_ORIGIN`, `FRONTEND_URL`, feature/queue/logging settings | Backend runtime | Usually non-secret; may reveal topology | backend template/source | Backend deployment |
| `VITE_API_URL`, Maps, payment public key, Sentry values in compose deploy files | Web build-time injection | Public config; verify no secret injection | root compose files | Replace with web repo deployment config |

A complete backend environment inventory should be generated from backend validation/source before backend repository extraction. Environment samples contain placeholder secrets and should be reviewed to ensure they remain placeholders.

## 9. Git and repository analysis

- Current Git root is this workspace; remote `origin` points to `https://github.com/Gcscharan/cs-store.git`. Current branch is `main`, tracking `origin/feat/driver-queue-polish-and-ux-overhaul`, reported 50 commits ahead. Latest visible commit is `721a8e2ee` dated 2026-07-04.
- Working tree has 40 modified/deleted/untracked entries. This report must not overwrite these user changes. No Git history operation was performed.
- `git submodule status` reports `playwright-mcp` has no matching `.gitmodules` mapping; nested `.git` files are present under `playwright-mcp`. Resolve whether it is an accidental embedded clone, intended submodule or ordinary files before extraction.
- `git lfs` is unavailable in this environment; LFS usage could not be verified. No usable `.gitattributes` LFS evidence was found in the inspected tracked paths. Mark LFS state **not fully inspected**.
- Root Android debug keystore is tracked (`android/app/debug.keystore`); treat as a security/release hygiene issue and do not blindly carry into a client repo. `apps/customer-app/android` is also tracked, but `apps/customer-app/ios` files are present locally and not shown as tracked in the queried index; determine why (ignored/untracked status and EAS policy) before extraction.
- Generated/tracked material exists: `frontend/dist/`, `frontend/test-results/`, root/app build caches and reports; `packages/shared-utils/dist/` is tracked and is required by the package's declared exports. Distinguish build artifacts from the package's intentional published output.
- Root lockfile is large and covers workspaces. Backend has a separate `backend/package-lock.json`; frontend and mobile have no app-local lockfiles visible. Each client must produce and commit an independent lockfile.
- Git strategies: (A) filtered history extraction (`git filter-repo` or equivalent, after package decisions) preserves useful per-app history but requires careful path filtering and rewritten hashes; (B) clean snapshot repositories are simplest but lose blame/history; (C) separate shared package repo/registry reduces duplicate source and version drift but adds release/auth/compatibility management. Recommended staged path: first create reproducible isolated builds in branches/snapshots, resolve packages and native ownership, then filtered history extraction for each target; retain the original repo read-only as rollback/source history until cutover succeeds.

## 10. Proposed target repository structures

### Repository 1: VyaparSetu Web

```text
vyaparsetu-web/
├── src/ (from frontend/src)
├── public/ (from frontend/public; exclude generated dist)
├── tests/ (from frontend/tests and relevant src tests)
├── scripts/ (translation/polling checks used by build)
├── package.json + package-lock.json
├── index.html, vite.config.ts, tsconfig*.json, eslint/postcss/tailwind config
├── .env.example, .gitignore
├── Dockerfile, nginx.conf, hosting config, CI workflow
└── README.md
```

Move/adapt web-owned source/assets/config/tests. Copy only required deployment pieces (`frontend/Dockerfile`, `nginx.conf`, `railway.toml`) and make build context repository-local. Exclude `dist/`, crawl reports, screenshots, local `.env`, `node_modules`, test output and monorepo scripts unrelated to web. Install/version shared-utils or port only stable helpers with review.

### Repository 2: VyaparSetu Mobile

```text
vyaparsetu-mobile/
├── index.ts, App.tsx
├── src/ (screens, navigation, API, store, services, hooks, assets)
├── assets/ (Expo icon/splash/native assets)
├── android/ + ios/ (only canonical project strategy; otherwise regenerate with Expo)
├── app.json/app.config.*, eas.json, tsconfig.json, babel/metro config
├── package.json + package-lock.json
├── .env.example, .gitignore
├── tests/ and app-local test fixtures/scripts
└── README.md
```

Move app-local config/assets/tests. Decide whether to retain `apps/customer-app/android` and `ios` as maintained native projects or regenerate; do not bring root `android/` absent proof. Exclude machine-local `.xcode.env.local`, build caches, real Firebase/service-account/signing secrets, `.env`, root workspace assumptions and redundant `app.json`/EAS identity. Install versioned shared packages.

### Backend/platform repository (if/when split)

```text
vyaparsetu-backend/
├── src/ + tests/ + migrations/ + scripts/
├── package.json + package-lock.json + tsconfig/jest/eslint config
├── Dockerfile(s), deployment manifests, .env.example, CI
├── services/embedding-service (if backend runtime requires it)
└── ops/runbooks/API contract and socket event docs
```

For now, retain `backend/` in the current repo while clients are extracted; separately assess root platform files, compose, shared packages and service dependencies. Do not move backend code into either client repo.

## 11. Files disposition summary

| Action | Candidate paths | Condition |
|---|---|---|
| Move | `frontend/src`, `frontend/public`, selected frontend tests/config | Rebase package/build/test commands; exclude generated output. |
| Move | `apps/customer-app/{src,assets,index.ts,App.tsx,app.json,eas.json}` | Mobile isolated config and lockfile; preserve route/assets. |
| Decide/move | `apps/customer-app/android`, `apps/customer-app/ios` | First establish canonical generated/native ownership and which paths are tracked. |
| Retain | `backend/`, databases/queues/deployment integration and API contracts | Remains network boundary during client transition. |
| Extract | `packages/types`, used `shared-utils`, potentially `i18n` | Publish/version in shared private package or generated contracts repo; do not extract unused API-client concept. |
| Regenerate | Client lockfiles, generated native projects if chosen, web `dist`, build outputs | Reproducibility and credentials/config reviewed first. |
| Exclude | `.env*` local files, debug/signing keystores, service account/Firebase secrets, `node_modules`, build/cache/test artifacts, nested `.git` unless formally retained | Verify secrets and artifact status before any copy. |
| Retain in platform/backend repo or split | root `docker-compose*.yml`, root scripts, `qa/`, `.github` workflows | Assign workflow to correct repo; no root assumption in client repositories. |

## 12. Migration risks

| Severity | Affected | Evidence / impact | Mitigation and verification |
|---|---|---|---|
| Critical | Both clients | `*` workspace package versions; root workspace and root lockfile provide package resolution. Independent install fails or resolves wrong versions. | Publish packages with explicit versions/dependencies; run clean install from each isolated checkout and verify imports/build. |
| High | Mobile | TS paths point to `../../packages`; tests resolve monorepo root and read root/app files. | Replace aliases and test fixtures; clean-checkout typecheck/Jest/Expo bundle. |
| High | Mobile/native | Root `android/` and app `android/` both exist; distinct config identities; iOS app native tree exists but no app native paths appeared in git index check. | Compare `applicationId`, bundle ID, Expo prebuild and EAS history; choose maintained native or regenerated; build Android/iOS. |
| High | Web | Root Docker Compose mounts `./packages`; Dockerfile/CI use root workspace context. | Localize Docker build context and dependency install, validate image build and deployment. |
| High | Both clients/backend | API URLs and socket origins vary by env; backend CORS and auth/socket protocols must remain compatible. | Environment matrix, API/event contract tests, staging smoke for auth/catalog/cart/order/notifications/socket. |
| High | Both clients | Shared types/helpers can drift; shared-utils includes delivery fee/payment/timeline business behavior. | Single versioned package and compatibility policy; parity contract tests against backend. |
| High | Mobile | Native Firebase, Maps, location/background modes, Razorpay and push notification plugins require platform config/signing. | EAS credential/project ownership review; native build verification in clean environment; test real-device critical flows. |
| High | Client security | Tracked root `android/app/debug.keystore`; env/config files exist locally; public env mechanisms are bundled. | Secret scan and artifact review; rotate if any exposed private credential; exclude local and signing files. |
| Medium | Web | Service worker/PWA, CDN base path and env build-time substitution affect routing/assets. | Test deployed path/CDN and service worker after independent production build. |
| Medium | CI | `.github/workflows` mix backend/web/mobile, some workflows assume root or contain stale package commands. | Split CI per repo, correct cache lock paths and runtime versions; run workflows after split. |
| Medium | Git | `playwright-mcp` nested `.git` and invalid submodule mapping; LFS unavailable; generated artifacts tracked. | Resolve nested repo, inspect attributes/LFS on suitable environment, define filter allow/deny lists and compare file inventories. |
| Medium | Package release | shared-utils declares dist exports, source aliases bypass build; package types has source entry. | Establish package build/exports and consumer compatibility; test npm-packed artifact in both clients. |
| Low | Documentation | Large number of historical reports may be stale, duplicate or environment-specific. | Curate README/runbooks and exclude unrelated reports from client snapshots. |

## 13. Recommended migration sequence

1. Freeze and preserve this checkout state; resolve current uncommitted work separately before extraction. Confirm Git remote/branch intended as source.
2. Audit ownership of Android/iOS trees, Firebase config, signing credentials, root app config, and tracked/untracked status. Decide native projects will be committed or regenerated.
3. Define shared package strategy. Add explicit semver/dependency/export/build contracts; package and test with `npm pack` or private registry. Confirm whether i18n stays mobile-only and whether shared-utils should depend on shared types.
4. Create isolated staging copies/branches (without changing this repo history) and give each app its own package.json identity, lockfile, env template, scripts, docs and CI.
5. Remove root-relative paths and test root assumptions. Build and test each from clean independent checkout using backend staging/local service.
6. Validate client-to-backend compatibility: auth, refresh, CORS, catalog, cart, checkout/payment verification, uploads, delivery tracking, Socket.IO event reconnect, notification/push and admin/delivery role flows.
7. Rebase Docker/EAS/CD workflows, secret ownership and monitoring/deploy variables; confirm rollback target and repository ownership.
8. Once accepted, extract filtered history for web/mobile and shared packages where practical; retain original repository as rollback archive until production cutover is proven.

## 14. Independent verification commands

These are **not executed — inferred from package scripts/configuration**. Exact successful behavior is unverified; clean independent installs are specifically not established today.

| Target | Candidate command | Notes |
|---|---|---|
| Web install | `npm ci` | Requires new repo lockfile; currently none under `frontend/`. |
| Web dev | `npm run dev` | Vite. |
| Web types | `npm run typecheck` | Script is present. |
| Web lint | No `lint` script found in `frontend/package.json`; inspect ESLint config/CI and add/define command during extraction. | Unresolved. |
| Web unit | `npm run test:unit:run` | Vitest. |
| Web e2e | `npx playwright install --with-deps chromium && npm run test:e2e` | Backend URL/test data/secrets may be needed. |
| Web production | `npm run build` | Includes translation/polling checks, `tsc`, Vite; shared package must be available. |
| Mobile install | `npm ci` | Requires isolated lockfile and shared package registry/Git access. |
| Mobile Expo | `npx expo start` | Native dev client may be needed for native modules. |
| Mobile Android | `npx expo run:android` or `eas build --platform android --profile development` | Build commands exist; native project canonicality unresolved. |
| Mobile iOS | `npx expo run:ios` or `eas build --platform ios --profile development` | Requires macOS/Xcode locally or EAS; signing/credentials. |
| Mobile types | `npx tsc --noEmit` | Current `tsconfig` resolves monorepo packages via relative paths, so not independent yet. |
| Mobile lint | No lint script found in `apps/customer-app/package.json`. | Unresolved. |
| Mobile unit | `npm test -- --runInBand` | Jest config/Expo support must be checked in isolation. |
| Mobile native verification | `npx expo prebuild --clean` in a disposable checkout, then native builds | Do not run in this audit checkout; it mutates native dirs. |
| Backend install/build | `cd backend && npm ci && npm run build` | Backend has lockfile and scripts; not executed. |
| Backend tests | `cd backend && npm run test:unit` / `npm run test:integration` | Requires test service dependencies for integration. |
| API/socket integration | Start backend with required DB/cache env, then client e2e/contract smoke against `BACKEND_URL` | No single client-agnostic contract command verified. |

## 15. Unresolved questions / not fully inspected

- Which remote/branch is the authoritative extraction source? This checkout has 50 commits ahead of its tracking branch and a dirty working tree.
- Is root `android/` intentionally an active alternate app, a legacy project, or an abandoned native experiment? Which Android package ID is in production/EAS history?
- Why are `apps/customer-app/ios` files present but absent from the queried tracked path list? Is iOS intended to be regenerated or committed? Are local `.xcode.env*` files excluded as desired?
- Is `google-services.json` real project configuration, ignored/untracked, or a placeholder? Firebase project ownership and signing credential lifecycle need confirmation.
- Is shared-utils `dist/` committed intentionally as package output? Does its `package.json` declare all runtime/type dependencies? Full source/export and bundler compatibility were not executed.
- Is `@vyaparsetu/i18n` intended to become web/mobile shared, or should it remain mobile-only while web uses local translations?
- `@vyaparsetu/api-client` is documented in the user prompt but absent from the current `packages/` inventory; confirm it was planned rather than deleted/renamed.
- Full exhaustive enumeration of all backend environment references, socket event names, every API endpoint, CI secrets, repo object/LFS state and complete file ownership was not performed; these need a focused follow-up before actual extraction.
- `git lfs` is not installed here; LFS verification is incomplete.
- No build/test commands were executed, so none are claimed to pass.

## 16. Migration readiness assessment

**Status: Conditional / not ready for file separation.** Application boundaries are sufficiently clear to plan target repos. The clients have no detected source-level imports of backend code, but current workspace package resolution, mobile TS aliases, root-driven Docker/CI, missing app-local lockfiles, unresolved native-project lineage and test path assumptions prevent safe extraction today. First resolve shared package publishing/ownership and Android/iOS canonicality, then prove independent clean-checkout builds and client/backend contract flows. Proceed to history-preserving extraction only after those gates pass.

## Post-audit implementation update

The following changes were made after this audit snapshot; they do not change the audit's original findings:

- Web and mobile shared-package requirements now use explicit `^1.0.0` ranges instead of `"*"`.
- Mobile TypeScript no longer aliases shared packages to `../../packages`; imports resolve through package entry points.
- The shared packages now have a nested workspace root, its own lockfile, package build metadata, registry configuration example, and release notes.
- `@vyaparsetu/shared-utils` now declares its `@vyaparsetu/types` dependency and marks the type-only import accordingly. `@vyaparsetu/types` has a type-only package export.
- `@vyaparsetu/i18n` now has distributable build metadata and generated `dist` artifacts.
- All three packages were packed and installed together in a temporary consumer outside the monorepo; shared-utils/i18n runtime exports and shared type declarations resolved. No publish was performed.
- The backend contract boundary is documented in `backend/API_CONTRACT_BOUNDARY.md`. A draft 269-path/301-operation OpenAPI snapshot and route-definition checker now live under `backend/contracts/` and `backend/scripts/contracts/`.
- Three read-only response-shape checks (health, product list, categories) passed against the local backend on 2026-12-02. A generated inventory and reviewed baseline for 43 Socket.IO events are in `backend/contracts/socket-events.md` and `backend/contracts/socket-event-contract-v1.json`; its static drift check is part of the backend CI script. It flags client/emitter mismatches and does not assert released-client support.
- Evidence supports treating `apps/customer-app/app.json` as the mobile Expo configuration and excluding root `android/` (`com.vyaparsetu`) from the mobile target (`com.vyaparsetu.customer`). Confirm the latter identity against EAS/release history before shipping.

The shared package workspace completed `npm ci --ignore-scripts` and `npm run build`. Contract checks cover route definitions and only the three listed response shapes; the runtime OpenAPI still uses generic response placeholders. This does not verify independent web/mobile installation or publishing. Registry credentials and package releases are not configured; client-specific lockfiles, independent CI/CD, and clean-checkout app builds remain outstanding. No app source was moved and no repository history was changed.
