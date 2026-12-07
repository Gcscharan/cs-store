# Remaining Blockers

## Decisions needed

1. Canonical quote and delivery distance origin.
2. Serviceability radius and whether estimated fallback distance affects eligibility.
3. Free-delivery threshold amount basis.

## Verification and repository blockers

- Default backend Jest global setup targets mongodb://127.0.0.1:27017/test-db and drops it. Four new auth integration tests remain unexecuted until a safe isolated harness is available.
- Full Mongo transaction/concurrency tests require a safe replica-set fixture. No DB tests ran.
- Frontend typecheck cannot resolve @vyaparsetu-platform/shared-utils in nine imports.
- Mobile typecheck sees missing exports from local ../types and missing @vyaparsetu-platform/types, @vyaparsetu-platform/i18n and @vyaparsetu-platform/shared-utils declarations, plus existing AuthResponse mismatch diagnostics.
- No E2E run covered real address ownership, serviceability/quote through checkout, order reserve/commit/release, or auth provider flows.

## Product scope still incomplete

- Catalog admin create/edit/publish/delete/bulk paths, media authorization and orphan cleanup, and category taxonomy are not unified.
- Mobile address screen has no rendered map pin-selection UI.
- Admin inventory screens and active cart formatters do not consistently show physical/reserved/available quantities.
- Distance origin/cache/provider/fallback/serviceability and fee boundary behavior lack direct provider and runtime tests.
- Legacy pricing helper conflicts remain; UI quote retry states lack isolated screen coverage.
- Broader mobile credential storage, auth revocation behavior, OTP rate limits and PostgreSQL/Mongo identity consistency remain.

No item above caused a failed focused test. These constraints keep Batch 01 from being described as fully verified.
