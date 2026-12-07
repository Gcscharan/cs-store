# Remaining blockers and scoped limitations

## Software verification

- Final safe full backend regression: **2,754 passed, 0 failed, 35 skipped, 2 todo** (273 passed suites, 4 skipped). The signup-mode OTP test-data issue and all order/payment fixture failures were corrected. Twenty PostgreSQL-dependent address API checks remain skipped and runtime-unverified; see `13_FINAL_BACKEND_RESULTS.md`.
- PostgreSQL-dependent address lifecycle and GPS API suites are explicitly skipped while `RUN_POSTGRES_INTEGRATION=false`. The user deferred PostgreSQL runtime verification; these flows remain unverified and are not reported as passed.
- Full end-to-end customer/admin/delivery journeys remain unverified.
- Notification orchestration marks a processed event before all per-recipient work and can swallow delivery failures. A safe per-recipient idempotency/retry contract is not yet implemented; notification delivery can be lost in this failure window.
- Customer refund-request endpoint/workflow remains unsupported; client references to the nonexistent endpoint and unsupported SLA were removed.
- Referral attribution and rewards are unconfigured. UI communicates this; no reward amounts, balances, or ledger behavior are fabricated.
- No dedicated returns workflow or approved customer-facing return/refund timeline exists.
- Feature flags remain process-local; durable storage and audit retention policy remain product/architecture decisions.
- Outbox lease fencing prevents stale workers from overwriting state, but long-running subscribers may exceed leases and duplicate side effects without universal consumer idempotency.
- Address add retry after an ambiguous cross-store failure can duplicate because no established idempotency key contract exists. Partner/profile duplicate legacy records also require a read-only duplicate audit before enforcing uniqueness.

## Deferred runtime verification

PostgreSQL runtime and identity reconciliation, physical Android emulator/device, real Cloudinary upload, deployment, real payment/push/provider behavior, semantic search provider behavior, and complete E2E remain deferred. The previously authorized one Google Routes request is the only live provider check. These are not counted as passed.

## Confirmed checks

Backend build passed after integration. Frontend typecheck, 429 frontend tests and production build passed. Customer app TypeScript and Android Expo export passed; device runtime remains deferred. Targeted feature tests are listed in `06_CONTINUOUS_INTEGRATION_LEDGER.md`. No production-readiness claim is made.
