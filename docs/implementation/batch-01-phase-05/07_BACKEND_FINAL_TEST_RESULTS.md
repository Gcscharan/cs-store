# Backend final test results

The Phase 4 baseline was **2,144 passed, 430 failed, 5 skipped, 2 todo tests** across **174 passed, 74 failed, 1 skipped suites**.

## Focused Phase 5 results (2026-12-07)

Focused groups passed: database fixtures 28/28; representative auth/identity bridge 4 suites / 104 tests; OTP 15/15; payment recovery 8/8; backend polling 12/12; audit log 2/2; Cloudinary 19/19; notification/token repository and integration 27/27, 6/6, and 7/7; DeliveryTracker 23/23; Product video schema 22/22; delivery socket version 13/13; order event broadcaster 6/6; refund completion/idempotency/rollback 3/3; stuck payment scanner 3/3; delivery reassignment/lifecycle/CVRP 5/5; stock monitoring 15/15; VideoRegistry property 9/9; and admin order compatibility 6/6. These focused totals overlap the full suite and must not be summed as an aggregate delta.

## Final Phase 5 safe run — 2026-12-07

Command: `bash tests/run-full-suite-safe.sh --silent --json --outputFile=/tmp/vyaparasetu-phase5-backend-final-r7.json` from `backend/` (output redirected to `/tmp/vyaparasetu-phase5-backend-final-r7.log`). Exit code: **0**. Duration: **751.485 s**.

| Result | Phase 4 baseline | Phase 5 final run |
|---|---:|---:|
| Suites total | 249 | 249 |
| Suites passed | 174 | 248 |
| Suites failed | 74 | 0 |
| Suites skipped | 1 | 1 |
| Tests total | 2,581 | 2,640 |
| Tests passed | 2,144 | 2,633 |
| Tests failed | 430 | 0 |
| Tests skipped | 5 | 5 |
| Tests todo | 2 | 2 |

The test denominator increased by 59 from added regression coverage; skipped and todo counts did not increase. Jest reports 248 passing suites and one skipped suite, across 249 discovered suites. Compared with the immediately prior aggregate (one failure), the refund atomicity and VideoRegistry generator corrections now pass. The final backend suite is green; all original skipped and todo tests remain unchanged. Safety guard suites were included in the full run. See the [final failure status](11_REMAINING_FAILURES.md).

Safety: the safe runner used two workers and 512 MB worker recycling; it isolates Mongo per suite, removes PostgreSQL URLs, sets PostgreSQL runtime opt-out, and preloads a guard that blocks non-loopback network calls. The suite includes `isolatedMongoSafety.test.ts` (3/3) and `postgresSafetyGuard.test.ts` (6/6). No live database or provider was used. Final backend build command: `npm run build` from `backend/`; log `/tmp/vyaparasetu-phase5-backend-build-r7.log` (exit 0). Frontend/mobile regressions and builds are recorded separately in 08, 09, and 10.
