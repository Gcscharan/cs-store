# Infrastructure fixes

Updated 2026-12-07.

## Confirmed corrections

| Issue | Evidence | Correction | Verification |
|---|---|---|---|
| `createTestApp` named imports fail at module load | Phase 4 ledger records missing named export in test helper imports. | Agent 02 added named factory while retaining the legacy default singleton. | Targeted manual-entry tests 11/11 and final backend run pass. |
| Test auth fixtures seed Mongo while authentication reads PostgreSQL | Valid Mongo user fixtures returned 503 when PostgreSQL runtime was explicitly disabled. The first adapter mapping failed to intercept auth. | Corrected the safe Jest module mapping and made the test adapter resolve only registered isolated Mongo fixture IDs; unknown IDs return not-found. Production middleware and fail-closed behavior unchanged. | Four representative suites / 104 tests pass; final backend suite passes with PostgreSQL runtime disabled. |
| Full backend run exhausted heap in first attempt | Serial run terminated before aggregate output at ~146 suites. | Persistent safe Jest config recycles workers (2 workers, 512 MB idle limit); safe runner removes PG URLs and preloads non-loopback network guard. | Phase 4 baseline completed at 2,581 tests. Final Phase 5 aggregate completed at 2,640 tests; results are in report 07. |
| `createTestApp` import and address helper tests | Named factory missing; address tests failed before controller assertions. | Added named factory while preserving the legacy default singleton. | Factory loads; `tests/address/manual-entry.test.ts` 11/11 passed. |
| Legacy test suite routes and auth fixtures | Helper loads, but version-control tests use stale endpoints and one directly created user bypasses fixture registration. | Split out of infrastructure issue; no route or auth weakening accepted. | `tests/integration/versionControl.test.ts`: 4/21 pass; 17 remain for route-contract and fixture disposition. `tests/payment/backend-polling.test.ts`: 8/11 pass; 3 UPI status/idempotency failures remain. |

Do not report infrastructure fixes complete until impacted suites pass. Preserve assertions and keep network/database guards active.
