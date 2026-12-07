# Integration Test Report

## Executed focused suites

| Command / scope | Result |
|---|---|
| backend: npx jest --config jest.batch01-unit.config.js --runInBand | 3 suites, 26 tests passed (reservation service, quote controller, product stock handlers) |
| frontend: npx vitest run src/test/logic/authSlice.test.ts src/test/logic/addressCoordinates.test.ts src/test/logic/searchResponse.test.ts | 3 files, 6 tests passed |
| mobile: npx jest --runInBand --silent for useAuthBootstrap, AddAddressScreen coordinates, and search response | 3 suites, 10 tests passed |
| backend: npx tsc --noEmit -p tsconfig.json | Passed |
| frontend: npm run typecheck -- --pretty false | Failed on unresolved @vyaparsetu-platform/shared-utils imports in 9 source files |
| mobile: npx tsc --noEmit -p tsconfig.json --pretty false | Failed on existing missing exports from ../types and missing workspace packages/types, plus AuthResponse token property errors |

## Deliberately not run

- Backend auth.integration.test.ts: added 4 cases, but default global setup connects to mongodb://127.0.0.1:27017/test-db and drops the database after suites. This can destroy a shared local DB. No separate safe fixture was available.
- Default backend Jest suites: same destructive global setup risk.
- End-to-end flows requiring Mongo replica set, Redis, Google Routes/geocoding, device location/map, OAuth provider, payment gateway, or notification delivery.

No database connection, migration, real payment, provider call, or production service test was performed. Typecheck errors are pre-existing repository workspace/type export issues; the new code’s isolated test suites compile and pass where exercised.
