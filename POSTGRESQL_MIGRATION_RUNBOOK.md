# PostgreSQL migration runbook (development only)

## Start local PostgreSQL

From the repository root, ensure Docker Desktop/daemon is running, then:

```sh
POSTGRES_PORT=55432 docker compose up -d postgres
```

The Compose service uses the persistent `postgres_data` volume. Use local development credentials only; set `LOCAL_POSTGRES_PASSWORD` outside source control for a non-disposable environment. Do not reuse the placeholder in production.

From `backend/`, configure `POSTGRES_URL` for localhost port 55432 and run:

```sh
npm run migrate:postgres -- --dry-run
npm run migrate:postgres
curl -fsS http://localhost:5001/api/media/health
```

The last endpoint requires a backend listening on port 5001 and reports PostgreSQL connectivity. Existing app startup still requires MongoDB and its other configured integrations.

## Stage and import the first normalized domain

Run extraction in dry-run mode first. After reviewing counts, use `--apply` to stage the named collection; then validate and explicitly apply the Pincode mapping:

```sh
npm run migrate:postgres:stage-mongo -- --collections=pincodes
npm run migrate:postgres:stage-mongo -- --collections=pincodes --apply
npm run migrate:postgres:stage-mongo -- --collections=users,products --apply --refresh
npm run migrate:postgres:reconcile-staging -- --collections=users,products
npm run migrate:postgres:pincodes
npm run migrate:postgres:pincodes -- --apply
npm run migrate:postgres:reconcile-pincodes
npm run migrate:postgres:export-errors -- --collection=pincodes
```

The reconciliation command is read-only. These commands do not change application reads. Run first against synthetic data or a restored local copy, and compare Pincode source/target counts before any code path is redirected.

The error export omits source documents by default. Add `--include-source-records` only when the export destination is appropriately protected; documents may contain personal data for collections other than Pincode.

Only after that comparison, set `PINCODE_STORAGE_PROVIDER=postgres` for a local app instance to exercise the three Pincode lookup flows. The default is `mongodb`; do not set PostgreSQL until the table is populated and reconciled.

## Current state and rollback

The local schema currently contains the media table, legacy staging/checkpoint tables, normalized Pincode reference-data table, and durable migration-error ledger. Migration scripts are additive and run transactionally. For a disposable local setup, stop the service and remove its named volume only if the operator intentionally wants to destroy local test data. Do not drop production databases or collections. For environments with data, restore a verified backup to a separate database and validate before any rollback operation. Backups must be encrypted and copied off-host; a local DB volume is not a backup.

## Before production use

Set up tested `pg_dump`/restore procedures, off-host encrypted retention, disk/WAL/connection monitoring, RPO/RTO, restore drills, TLS/authentication, least-privilege DB roles, and independent capacity sizing. Production write switching and legacy-system removal are out of scope and require explicit separate approval.
