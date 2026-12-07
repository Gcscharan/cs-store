# Phase 4 architecture evidence

Architecture IDs are preserved. Backend aggregate completed with failures; local tests do not promote nodes to deployed runtime verified.

| Existing ID | Phase 4 evidence | Status treatment |
|---|---|---|
| `WEB-APP-001` | Standard frontend typecheck/build pass; 420/420 tests pass. | Build/test verified; deployed workflows unverified. |
| `MOBILE-APP-001` | Typecheck and Android Expo export pass. Exact baseline 12 failed suites/105 failed tests captured; final aggregate passes 84/84 suites and 1,315/1,315 tests; final TypeScript passes. | Software test/build verified; native device runtime unverified. |
| `CUSTOMER-ADDRESS-001` | LocationStress focused 51/51 pass after deterministic timer/native Alert harness fixes. | Test evidence strengthened; native GPS/provider checks remain deferred. |
| `BACKEND-APP-001` | Full isolated backend suite completed: 174 passed / 74 failed / 1 skipped suites; 2,144 passed / 430 failed / 5 skipped / 2 todo tests. Standard build passes. Loopback network guard, Redis/provider mocks and isolated Mongo active; PostgreSQL opts out. | Build verified; test failures unresolved, stress/PG runtime excluded. |
| `IDENTITY-AUTH-001`, `DATA-POSTGRES-001` | No PostgreSQL runtime connection permitted this phase. | Retain prior partial/unverified status. |
| `MEDIA-STORAGE-001`, `PRICING-DISTANCE-001` | No live provider call this phase. | Retain prior status; one Phase 3 route sample is limited evidence. |

[Deferred runtime tracker](deferred-runtime.md) records the remaining PostgreSQL, device, provider and deployment checks.
