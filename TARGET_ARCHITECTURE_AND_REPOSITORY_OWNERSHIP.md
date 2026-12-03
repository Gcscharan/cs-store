# VyaparSetu Target Architecture and Repository Ownership

**Status:** Target architecture decision for planning; repository extraction has not started.  
**Basis:** [Repository isolation audit](REPOSITORY_ISOLATION_AUDIT.md). This document converts its findings into an ownership and boundary plan. It does not authorize or perform file moves.

## Decision

Keep the existing product architecture and runtimes. Treat this work as repository separation, not a rewrite, database migration, or backend decomposition.

- **Web:** React + Vite, independently installable, testable, buildable, and deployable.
- **Mobile:** Expo + React Native, independently installable, testable, buildable, and releasable.
- **Backend:** Express + Node.js + Socket.IO as a modular monolith. It owns business rules, persistence, payments, integrations, and REST/socket contracts.
- **Communication:** Web and mobile call the backend over HTTPS REST and Socket.IO. Clients do not import backend implementation code.
- **Data and integrations:** Continue to be owned by the backend. Preserve the current database and service setup during repository separation.
- **Shared source:** Put the versioned `@vyaparsetu/types`, `@vyaparsetu/shared-utils`, and `@vyaparsetu/i18n` packages in a shared packages repository/private registry. Do not copy mutable shared source into each client.
- **Native project handling:** Use `apps/customer-app/app.json` and `apps/customer-app/eas.json` as the mobile app's configuration source. The app-specific `android/` and `ios/` directories are ignored by Git as generated native projects; root `android/` belongs to a different package identity and is excluded from the mobile target. Preserve this distinction when making native build decisions.

Microservices are out of scope. Backend domains can have clear internal ownership without becoming separate servers or repositories.

## Target system boundary

```mermaid
flowchart TB
  subgraph Clients
    WEB[VyaparSetu Web\nReact + Vite\nWeb Git repository]
    MOBILE[VyaparSetu Mobile\nExpo + React Native\nMobile Git repository]
  end
  SHARED[VyaparSetu Shared Packages\nVersioned types + cross-client utilities]
  CONTRACT[Backend-owned API contract\nREST + auth/errors + Socket.IO events]
  BACKEND[VyaparSetu Backend\nExpress modular monolith\nBackend repository]
  DATA[(Database)]
  REDIS[(Redis / queues / cache)]
  INTEGRATIONS[Payments · media · notifications · maps]

  WEB -->|HTTPS REST + Socket.IO| CONTRACT
  MOBILE -->|HTTPS REST + Socket.IO| CONTRACT
  WEB -. consumes versions .-> SHARED
  MOBILE -. consumes versions .-> SHARED
  CONTRACT --> BACKEND
  BACKEND --> DATA
  BACKEND --> REDIS
  BACKEND --> INTEGRATIONS
```

Shared packages are a build-time dependency, not a runtime service. The clients and shared packages do not own backend business rules or credentials.

## Repository ownership

| Target repository | Owns | Excludes / does not own |
|---|---|---|
| **VyaparSetu Web** | `frontend/src`, browser public assets, web tests, Vite/TypeScript/ESLint/PostCSS/Tailwind config, web environment template, web-specific Docker/hosting config, web CI and README | Backend code/secrets/data; mobile code/native projects; shared package source; generated `dist/`, local env and test artifacts |
| **VyaparSetu Mobile** | `apps/customer-app` source, Expo config, app assets, app tests, EAS config, mobile environment template, mobile CI/release workflow, README, and only the confirmed canonical native projects | Web/backend code; backend secrets; shared package source; machine-local Xcode config; unconfirmed root `android/`; build output and local env |
| **VyaparSetu Backend** | `backend/` source, routes/domains, database migrations and models, backend tests/scripts, backend environment template, backend CI/deployment and API contract artifacts | Client source and public client configuration; client build outputs; shared packages unless the backend is proven to consume them |
| **VyaparSetu Shared Packages** | Versioned `@vyaparsetu/types`, `@vyaparsetu/shared-utils`, and `@vyaparsetu/i18n`; package build/export metadata, compatibility policy and release automation | App screens/UI, API secrets, backend persistence/business rule implementations |
| **Platform/operations ownership** | Cross-repository deployment orchestration, environment provisioning, observability and end-to-end release coordination; may initially remain with the backend repository | Client source ownership; secrets committed to Git |

### Shared package scope

1. **`@vyaparsetu/types`: include.** Mobile currently imports it directly and shared-utils imports it. Web does not show direct imports in the audit. Declare dependencies and publish usable type entry points instead of pointing TypeScript at monorepo paths.
2. **`@vyaparsetu/shared-utils`: include.** Both clients consume it. Build and publish its declared exports, pin compatible versions, and declare its type dependency. Keep only deterministic, platform-compatible helper logic here; backend remains the authority for business decisions.
3. **`@vyaparsetu/i18n`: include in Shared Packages.** Mobile currently consumes it and web can adopt its resource data later. Its inclusion avoids another monorepo-only dependency for mobile; web adoption is optional and should not block the split.
4. **`@vyaparsetu/api-client`: do not plan as an existing package.** The audit found no such package. Consider a generated client later only if the backend contract is made machine-readable and both apps can consume it without creating another source of truth.

The Shared Packages repository should be independently buildable and publish immutable versions to a private registry (preferred) or be consumed via a tagged Git dependency if registry operations are unavailable. Avoid `"*"` versions. Each client commits its own lockfile and pins compatible package versions. The current monorepo now has a nested workspace scaffold under `packages/`; registry setup and publication remain outstanding.

## Backend API contract ownership

The backend repository is the source of truth for:

- REST paths, methods, request/response schemas and status/error formats.
- Authentication, refresh-token, authorization and CORS behavior.
- Socket.IO event names, payloads, acknowledgement/error behavior and reconnect expectations.
- Payment/order lifecycle and server-side verification behavior.
- Upload, notification and delivery tracking contracts.

Keep a versioned OpenAPI document for REST where possible. Document Socket.IO events in a versioned contract adjacent to backend code and add contract checks for both clients. The initial boundary is documented in [backend/API_CONTRACT_BOUNDARY.md](backend/API_CONTRACT_BOUNDARY.md); it records the current runtime OpenAPI entry point and the event-inventory work still needed. API contract material can be published as an artifact or copied into client docs during release, but backend source remains authoritative. Clients may keep their own transport/adaptation code; they must not duplicate server business rules.

## What stays unchanged during the split

| Area | Decision |
|---|---|
| Web framework | Keep React + Vite. |
| Mobile framework | Keep Expo + React Native. Do not convert to separately authored Kotlin/iOS applications. |
| Backend shape | Keep Express + Socket.IO as one modular monolith. |
| Data stores | Keep current database and supporting Redis/queue configuration during this effort. |
| Client/backend protocol | Keep REST and Socket.IO, while documenting and validating contracts. |
| Product behavior | Keep business rules on the backend and preserve current client behavior through extraction. |

## Migration order and go/no-go gates

### Phase 1 — Stabilize boundaries

- Confirm source remote/branch and preserve the current dirty checkout without overwriting user work.
- Inventory exact shared package exports and consumers; make packages independently buildable and publishable.
- Record backend REST and Socket.IO contracts and identify compatibility tests.
- Confirm app-specific Expo native generation and release identity from EAS history; root `android/` is excluded from the Mobile target based on its separate `com.vyaparsetu` identity.
- Decide where cross-repository deployment orchestration and environment provisioning will live.

**Gate:** no package depends on workspace-only resolution; native project ownership is recorded; secret/config ownership is clear.

### Phase 2 — Isolate Web

- Create the Web repository with its own manifest, lockfile, environment template, README, scripts and CI.
- Remove root workspace and Docker Compose assumptions; consume versioned shared packages.
- Validate a clean checkout install, typecheck, unit tests, production build and backend-connected smoke flows.

**Gate:** web is independently buildable and its critical API/socket flows pass against the intended backend environment.

### Phase 3 — Isolate Mobile

- Create the Mobile repository with its own manifest, lockfile, environment template, README, scripts and CI/EAS workflow.
- Replace `../../packages` aliases and root-reading test assumptions with installed packages and app-local fixtures.
- Include only the agreed canonical native project strategy.
- Validate Expo config, clean install, tests, Android build and iOS build (or EAS builds where local platform tooling is unavailable).

**Gate:** mobile builds independently and critical auth, payment, location, notification, delivery and socket flows are validated.

### Phase 4 — Independent CI/CD and cutover

- Separate client CI/CD and release credentials from backend secrets.
- Keep backend deployment independent and verify both clients against its stable contract.
- Preserve history with filtered extraction if useful; retain the monorepo as a rollback/reference source until production cutover is proven.

**Gate:** deploy/rollback instructions, monitoring, environment ownership and release responsibility are documented for all three systems.

## Explicitly unresolved implementation choices

These are evidence gates, not reasons to redesign the architecture:

- Whether EAS release history matches the app-specific `com.vyaparsetu.customer` identity; confirm this before shipping from a new repository.
- Whether Shared Packages is a standalone Git repository or a private npm package source. Prefer private registry distribution if access and release automation are available.
- Whether any backend code actually consumes shared packages; confirm before assigning package repository ownership.
- Final names, Git remotes, maintainers and deployment owners for the new repositories.

## Exit criteria before moving files

- [ ] Shared package versions and release path are defined; no client uses wildcard workspace dependencies.
- [ ] Web and mobile each have a working independent lockfile/install plan.
- [ ] No client build/test path points outside its own checkout or installed packages.
- [ ] Android/iOS project strategy and credentials ownership are documented.
- [ ] Backend REST/socket contract and compatibility verification are identified.
- [ ] Each client has independent CI and documented environment variables.
- [ ] Clean-checkout verification and rollback plans are ready.

**Current state:** the shared package workspace builds, its tarballs were installed in a temporary consumer outside the monorepo, and `npm run check:artifacts` checks packed entry points and internal dependency ranges. A draft route snapshot, route-definition checker, three read-only response-shape checks, and a source-derived Socket.IO inventory/drift check are in place. Client repository extraction and package publishing remain pending; confirm EAS release identity and configure the private package registry before independent app installs.
