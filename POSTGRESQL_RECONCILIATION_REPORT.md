# PostgreSQL reconciliation report

## Production reconciliation status: not run

No production MongoDB data was read, no live Cloudinary account was accessed, and no production migration was run. The local development MongoDB database was inspected read-only; there are no production source/target counts or media checksums to report. Local PostgreSQL is running and all four SQL migrations are applied.

## Local development staging reconciliation

All 48 collections present in the local `cps-store` database were staged to PostgreSQL JSONB. At the final comparison, 5 collections contained 57 documents. Source and staged counts were both 57; all 57 documents matched field-for-field after relaxed Extended JSON serialization. Missing, mismatched and target-only counts were all zero. The remaining 43 collections were empty in this local snapshot. The Pincode collection was empty, so this did not provide a populated Pincode import or application parity check. MongoDB source records were not modified.

The initial comparison caught a local `users` record updated after its checkpoint. A full `--apply --refresh` upsert captured the update and the subsequent all-collection reconciliation passed. This is a local development snapshot check only; the application was running during staging, so it is not evidence of a consistent production snapshot or change capture.

## Synthetic local validation

After Docker became available, all four SQL migrations were applied to the local Compose PostgreSQL. A dedicated synthetic Mongo database with two ObjectId documents was staged using one-record batches: dry-run reported 2; apply staged 2; a second apply resumed at the checkpoint and staged 0; PostgreSQL retained 2 distinct Extended JSON IDs and scanned count 2. The isolated synthetic Mongo database and its temporary staging rows were then removed. The normalized Pincode importer was tested with two synthetic staged records: dry-run validated both, apply imported both, repeat apply remained idempotent, and the synthetic rows were removed. Counts and required field values matched the two-record synthetic input. These checks validate local mechanics only; production reconciliation has not been performed.

The opt-in Pincode storage selector was also run inside the backend container against one temporary SQL row and returned the expected state/district through `PostgresPincodeRepository`; that row was removed after the check. No live app-wide provider flag was changed.

A dedicated read-only Pincode reconciliation command was run against two synthetic staged/imported records and reported `sourceCount=2`, `targetCount=2`, `matched=2`, with every discrepancy counter at zero. The synthetic rows were removed afterward. No live app-wide provider flag was changed.

Migration error handling was exercised locally: one malformed synthetic Pincode was recorded as `INVALID_SOURCE_RECORD` and caused the importer to return its discrepancy exit code; after correcting the staged row, retry imported it and set the prior error's `resolved_at`. The synthetic record and error were removed afterward.

The generic staging reconciler validates source-to-JSONB transport fidelity only. Domain-level reconciliation must still report normalized source/target counts, missing/extra IDs, required-field failures, duplicate/unique conflicts, unresolved relationships, exact monetary totals, order snapshot comparisons, inventory quantities/reservations, payment references, media checksum/retrieval results, and per-record exceptions. Store sanitized reports without PII or credentials.
