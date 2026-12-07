# Infrastructure Fixes

## Safe test isolation

- Replaced the hard-coded Mongo test URI/drop behavior with a unique per-suite in-memory one-node replica set, loopback-only Mongoose connection guard, unique `vyaparasetu_test_<uuid>` DB, bounded teardown, and startup-failure cleanup.
- Redis is mocked in the default test environment. Ambient PostgreSQL is denied by default; the opt-in PostgreSQL fixture requires a dedicated disposable loopback database.
- Safety fixture passed **3/3** with `--detectOpenHandles`; no development or production database was contacted.
- Real PostgreSQL verification remains unavailable because no disposable instance is configured.

## Workspace resolution

- Web TypeScript aliases and Vite alias now resolve local shared-utils/types sources consistently.
- Mobile TypeScript aliases point at public source entrypoints for shared types, shared-utils (including exported subpaths), and i18n.
- Frontend and mobile typechecks passed; shared-utils typecheck/build and i18n/types source checks passed.
- No dependency or lockfile changes were made. Offline workspace installation still reports the existing React/Sentry peer-range conflict.

## Build gate notes

- CI authority scanners were corrected to ignore test directories; guarded `reservedStock` decrements are accepted only when the same `Product.updateOne` filter enforces an atomic floor.
- The backend build wrapper then reaches a separate existing PaymentIntent transition invariant failure in reconciliation/scanner paths. Direct backend TypeScript passes.
- The frontend package build wrapper stops at the polling-discipline scanner in `AdminNotificationAnalyticsPage.tsx`; direct TypeScript and Vite production bundle pass.
