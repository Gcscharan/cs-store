# Legacy identity reconciliation audit

`src/postgres/reconcileIdentity.ts` compares staged Mongo `users` documents with PostgreSQL `app_users` inside a read-only repeatable-read transaction. It retains the existing field-difference counts and adds aggregate identity-link classifications:

- exact ID matches, with exact stored-phone mismatches counted separately;
- a unique exact-phone candidate with a different ID, marked **manual review only**;
- ambiguous phone candidates, missing target identities, duplicate source/target phone groups, duplicate IDs, and target-only identities.

The JSON report contains counts and field names only; it does not return IDs, phone numbers, emails, or candidate records. A phone candidate is never auto-linked, merged, re-keyed, or written. No uniqueness policy or migration is inferred.

## CLI safety

The command refuses to run without all of the following:

- `--read-only-audit` argument;
- `NODE_ENV=test`;
- `IDENTITY_RECONCILIATION_READ_ONLY=true`;
- `POSTGRES_URL` on a loopback host, targeting a database named `vyaparasetu_test_*`.

Use an isolated disposable test database after staging representative fixtures. The command is not an authorization to point at a development or production database. No database was contacted while adding this audit.

## Verification

`npx jest --config jest.identity-audit.config.js --runInBand` passed **10/10** pure/mocked tests. A targeted TypeScript check for the audit module passed. Tests include exact ID links, phone-only candidate classification, ambiguous duplicates, PII-free output, and refusal of unsafe CLI targets.
