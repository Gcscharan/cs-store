# Phase 4 verification matrix

Date: 2026-12-06. Verification completed with unresolved backend test failures; the results below define the verified scope.

| Check | Status | Evidence |
|---|---|---|
| Full mobile baseline | **FAIL** | 72/84 suites and 1,201/1,306 tests pass; 12 suites and 105 tests fail; 229.529 seconds. [Exact failure list](mobile-baseline-failures.md) and [full failure details](mobile-baseline-details.txt) captured before edits. JSON/log retained under `/tmp/vyaparasetu-phase4/`. |
| Frontend full test suite, typecheck and build | **PASS** | `cd frontend && npm run test:run && npm run typecheck && npm run build`: 31 files, 420 tests passed; typecheck and standard build exit 0. Logs under `/tmp/vyaparasetu-phase4/frontend-*.log`. Generated tracked `dist/index.html` restored to its clean pre-run state. |
| Full backend isolated suite | **FAIL, execution complete** — 249 suites: 174 passed / 74 failed / 1 skipped; 2,581 tests: 2,144 passed / 430 failed / 5 skipped / 2 todo; 706.38 seconds | Bounded recyclable workers, isolated Mongo, mocked Redis/providers, loopback-only network guard, PostgreSQL opt-out. JSON/log: `/tmp/vyaparasetu-phase4/backend-full.json`, `backend-full.log`. [Backend failure ledger](backend-failures.md) retains exact failures. |
| Final mobile full suite and final TypeScript | **PASS** — 84 suites, 1,315 tests; 213.538 seconds | `npx jest --runInBand --silent --json --outputFile=/tmp/vyaparasetu-phase4/mobile-final-rerun.json`, followed by `npx tsc --noEmit`; chained exit 0. JSON/log and `mobile-typecheck-final.log` retained under `/tmp/vyaparasetu-phase4/`. |
| Local API/socket contract integration | **PASS** — 1 suite, 4 tests | `MOBILE_JEST_LOCAL_INTEGRATION=1 MOBILE_JEST_LOCAL_MOCK_SERVER=1 EXPO_PUBLIC_API_URL=http://127.0.0.1:1/api npx jest -c jest.local-contract.config.js --runInBand --silent`; real loopback HTTP/Socket.IO and actual mobile socketClient with mocked app dependencies. [Scope](../../../apps/customer-app/tests/local-integration/README.md). |

## Focused repair evidence

| Scope | Result | Artifact |
|---|---|---|
| Realtime synchronization | PASS — 3 suites, 37 tests | `/tmp/vyaparasetu-phase4/realtime-final.log` |
| Concurrent actions and simple assignment sync | PASS — 2 suites, 40 tests | Delivery owner focused result |
| Cluster flow preservation and bug conditions | PASS — 2 suites, 14 tests | Delivery owner focused result |
| Location stress | PASS — 1 suite, 51 tests | `/tmp/vyaparasetu-phase4/location-fixed.log` |
| Connectivity hooks/banner | PASS — 3 suites, 42 tests | `/tmp/vyaparasetu-phase4/connectivity-final.log` |
| Mobile typecheck and Android Expo export | PASS — command chain exited 0 | `/tmp/vyaparasetu-phase4/mobile-typecheck.log`, `mobile-export.log`; export `/tmp/vyaparasetu-phase4/android-export` |

Focused runs precede the final complete mobile regression. Native assignment suite became runnable after harness repairs but exposed seven further assertions; delivery owner is resolving them.

The former 11-case `mobileAssignWebSync.test.tsx` suite described an obsolete list assignment UI and was replaced with five checks of the current AdminOrdersScreen event/render, deduplication, invalid event, and cleanup contracts (5/5 pass). A changed final denominator is disclosed rather than treated as an automatic improvement.

## First aggregate repair rerun

Full mobile rerun: **83/84 suites and 1,309/1,313 tests pass**, four failures in `orderStateUtils.test.ts` after canonical allowed-action updates. All twelve original failing suites pass. Exact result retained in `/tmp/vyaparasetu-phase4/mobile-final.json` and log. Realtime owner is correcting the newly exposed expectation mismatch before another complete regression.

The count rose from 1,306 to 1,313 because the baseline native-transform failure collected zero assignment assertions; the repaired current-screen suite collects five, and concurrent-action coverage gained two assertions. The historical obsolete assignment source contained eleven cases, but those were not counted by the failed baseline transform.

Local contract coverage checks API/socket authentication rejection, real Socket.IO event delivery after HTTP changes, reconnect/snapshot recovery and actual mobile socketClient cache invalidation dispatch. Storage, analytics, Redux action creation and API modules are mocked; no backend service, database, provider or device is exercised. Missing opt-in fails before tests (0 run). Historical `jest.integration.config.js` suites are separate and are not claimed passing by this four-test fixture.

## Final mobile result

**84/84 suites and 1,315/1,315 tests pass** in 213.538 seconds. Final TypeScript compilation also passes after all source changes. Two explicit-empty/omitted action-list regressions added after the first aggregate rerun explain the 1,313 to 1,315 increase. Final evidence: `/tmp/vyaparasetu-phase4/mobile-final-rerun.json`, `mobile-final-rerun.log`, `mobile-typecheck-final.log`.

## Backend execution history (superseded by final result below)

Standard backend `npm run build` passes (all invariant scripts and TypeScript, exit 0); log `/tmp/vyaparasetu-phase4/backend-build.log`. Initial standard serial full-suite execution exhausted process memory after approximately 150 suites; its log remains retained. The owner is executing the complete discovered suite through bounded recyclable workers with the same isolated database/network restrictions, and will retain the final aggregate JSON. This is not yet a passing full-suite claim.

## Final backend result

The bounded-worker full run completed with exit 1: **174 passed / 74 failed / 1 skipped suites (249 total)**; **2,144 passed / 430 failed / 5 skipped / 2 todo tests (2,581 total)**, 706.38 seconds. PostgreSQL runtime and default stress exclusions remain outside this run. Standard backend build passes. Backend failures are unresolved; no blanket regression-free or complete E2E claim is justified. The initial serial process memory exhaustion is retained as execution history; the final bounded run completed all discovered configured suites.
