# Phase 5 backend failure baseline

Source: Phase 4 full backend run, performed before Phase 5 changes. See the full [failure ledger](../batch-01-phase-04/backend-failures.md) for exact failed suite and test names.

| Result | Count |
|---|---:|
| Suites passed | 174 |
| Suites failed | 74 |
| Suites skipped | 1 |
| Tests passed | 2,144 |
| Tests failed | 430 |
| Tests skipped | 5 |
| Tests todo | 2 |
| Duration | 706.38 seconds |

The run used `backend/tests/run-full-suite-safe.sh`, two workers with worker recycling, isolated per-suite in-memory Mongo replica sets, mocked Redis/providers, and a preloaded non-loopback network guard. PostgreSQL runtime was opted out and both PostgreSQL URL variables were removed. The complete captured diagnostic JSON and log were kept at `/tmp/vyaparasetu-phase4/backend-full.json` and `.log` in the originating environment.

The first serial attempt exhausted the V8 heap before writing a final aggregate. The bounded-worker rerun completed all default discovered suites. `dist`, `coverage`, and `tests/stress` remain excluded by the inherited Jest configuration; the PostgreSQL integration test is explicitly skipped by its runtime opt-in. No other suites were filtered.

The failure count is not a count of independent defects. Root-cause grouping is tracked separately in [02_ROOT_CAUSE_CLASSIFICATION.md](02_ROOT_CAUSE_CLASSIFICATION.md) and must distinguish confirmed evidence from hypotheses.
