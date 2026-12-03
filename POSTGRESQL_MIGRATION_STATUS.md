# PostgreSQL migration status

Updated 2 December 2026. This is an in-progress implementation, not a completed migration.

## Completed

- Read existing storage and migration documents and the migration audit.
- Added Node `pg` pool/configuration, SQL migration runner with advisory lock/checksum validation, and local Compose PostgreSQL service/volume.
- Added BYTEA media schema/repository/service/API vertical slice with bounded multipart caps, authorization, private KYC policy, checksum, idempotency, retrieval and soft deletion.
- Added JSONB legacy staging/checkpoint schema, a durable migration error ledger, metadata-first error export, and a dry-run-first resumable Mongo extraction utility.
- Added a read-only, bounded-batch Mongo-to-JSONB staging reconciler and a full-refresh staging mode that re-upserts records changed before a prior `_id` checkpoint.
- Added the first normalized reference-data slice for Pincode: SQL schema, repository, validated/idempotent importer, read-only reconciliation command, and opt-in provider selector for signup/address/delivery-estimate lookups. MongoDB remains the default and no app environment has switched.
- Added tests for media storage/repository/authorization, Mongo staging migration runner, Pincode import/validation/reconciliation, and provider selection.
- Added schema, media, data migration, runbook and reconciliation documents.

## Validation

- TypeScript compile passed (`npx tsc -p tsconfig.json --noEmit`).
- Relevant Jest suites passed: 9 suites, 28 tests, including media, Mongo staging/Pincode migration and reconciliation, provider selection, and migration-error export.
- `docker compose config --quiet` passed; `git diff --check` passed.
- Applied all four SQL migrations locally, verified media retrieval and private KYC denial with synthetic bytes, and verified Mongo staging with two synthetic ObjectId records, batch size 1, dry-run, apply, and resume without duplicates. Synthetic rows/database were removed afterward.
- Verified the normalized Pincode importer against two synthetic staged records with dry-run, apply and repeat apply; confirmed normalized SQL rows, then removed the synthetic rows.
- Added provider-selector tests for Mongo default/legacy numeric values, explicit PostgreSQL selection, and invalid provider configuration.
- Ran the PostgreSQL-selected Pincode repository from the backend container against one temporary synthetic SQL row; state/district matched and the row was removed.
- Ran Pincode reconciliation over two synthetic staged/imported rows; exact source/target fields matched, all discrepancy counters were zero, and the rows were removed.
- Verified durable Pincode error handling against local PostgreSQL: an invalid source was recorded, then after correcting the staged document a retry imported it and resolved the error. Export command ran with zero remaining Pincode error rows. Synthetic data was removed.
- Staged the 48 collections present in the local `cps-store` development MongoDB. At the final comparison, 5 collections held 57 records; all 57 staged JSONB documents matched their source documents, with zero missing, mismatched, or target-only records. MongoDB data was left unchanged. The Pincode collection was empty.
- A changed local user record exposed the limitation of resuming only after the last `_id`; `--apply --refresh` re-upserted that document, after which the full 48-collection staging reconciliation passed.
- Added opt-in provider routing for signup, address lookup and delivery estimate; `PINCODE_STORAGE_PROVIDER` remains defaulted to MongoDB in the environment template. The repository itself has a local synthetic runtime read check.
- Backend and frontend Docker images rebuilt; `docker compose up -d backend frontend` recreated both app containers. All five persistent services are healthy. Frontend (`5173`), backend (`5002`), PostgreSQL migrations (4 applied), and the media health endpoint responded successfully. Frontend typecheck and direct Vite production build passed.
- The rebuild initially failed because the root npm lockfile omitted packages required by the current workspace manifests. Regenerated the lockfile with `npm install --package-lock-only`; the Docker rebuild then passed. The frontend image was moved to Node 20 to meet the workspace engine requirements; the final frontend rebuild emitted no engine warnings. npm still reports dependency audit findings; no automatic audit fixes were applied.
- The regular frontend build guard fails on the existing `setInterval` usage in `frontend/src/pages/AdminNotificationAnalyticsPage.tsx`; frontend typecheck and direct Vite production build pass.
- npm install reported existing dependency audit findings and a Node engine warning; no automated audit fix was applied.

## In progress / pending

- A full-source scan found 58 active Mongoose model registrations. Pincode is a partial normalized domain; the local Mongo source contains no Pincode rows, so it has not been reconciled against an approved populated source snapshot. The other 57 model registrations remain unimplemented, and the provider flag remains on MongoDB. Application business reads/writes still use MongoDB/Mongoose.
- Existing upload and rendering workflows still use Cloudinary. No client compatibility migration, Cloudinary media copier, video poster solution, or delivery proof integration is complete.
- The Mongo stager is transport-only. Local development transport is reconciled, but a consistent production snapshot/change-capture process, per-domain mappings and transformations for the other 57 model registrations, and durable generic extraction-error records remain pending before broader use.
- No transactional outbox/domain transaction parity implementation; payment, inventory, wallet, settlement and queue workflows remain on existing paths.
- Backup/restore automation and tested recovery are pending.

## Blockers and readiness

- Production source collection inventory, credentials, permissions, volume, media access and backup state have not been inspected. The current prompt authorizes safe implementation but explicitly prohibits production cutover/deletion.
- Production data migration: none. Production media migration: none. Cutover readiness: not ready. Rollback readiness: not established for any migrated production data.

## Next implementation step

Obtain a populated, approved Pincode source snapshot and exercise API parity with `PINCODE_STORAGE_PROVIDER=postgres`; keep MongoDB default until every discrepancy is resolved. Continue implementing relational schemas and call-site replacements domain by domain, starting with a low-risk domain represented in the staged development snapshot. The generic staging comparison checks transport fidelity only and does not count as domain migration.

## Continuation: notification health history

Applied migration 005 locally. Added a relational notification health snapshot repository and replaced both runtime snapshot write/history read call sites. Imported 34 staged local history records with stable legacy IDs; insert was idempotent. New snapshots use UUIDs. Seven-day retention cleanup runs after snapshot writes. Backend TypeScript compile passed. Full domain reconciliation and API tests remain pending; this domain is not yet marked complete. Existing Mongo source history is retained.

## Image archive execution — 2 December 2026

Applied migration 006 and ran `npx ts-node src/postgres/archiveLegacyImages.ts` inside the backend container. Enumerated Cloudinary image resources for upload/private/authenticated types; archived 114 resources plus 2 server-side selfie files. PostgreSQL `legacy_image_archive` contains 116 verified originals, totaling 61,786,964 bytes, with no pending/failed rows at completion. Each download is bounded to 50 MiB, decoded with Sharp, hashed with SHA-256, inserted as BYTEA, read back and checksum verified. All archive records are private. Source metadata and filenames are retained. Source assets were not deleted. Backend TypeScript compile passed.

No AWS bucket or AWS credentials were configured in the inspected checkout. This archives discovered Cloudinary image resources and server selfie files, not all possible remote server disks or undiscovered AWS buckets. Runtime media reference replacement and access-policy mapping remain pending. The archive is not publicly served and does not itself remove Cloudinary runtime dependencies. Re-running retries failed records and verifies existing stored bytes; it does not yet refresh a previously verified asset replaced at the same source key.

## Preference runtime migration — 2 December 2026

Applied 007_user_preferences.sql. Product/category preference reads and writes in preferenceService now use relational PostgreSQL tables via postgres/preferences.ts. Atomic conflict updates preserve documented first-click scores and subsequent increments; the paired update runs in one transaction. Ninety-day retention is enforced on reads and cleaned on writes. A synthetic ten-concurrent-click database check passed: clickCount=10, product score=5.5, category score approximately 3.2. Synthetic rows were removed. Both local Mongo source preference collections contain zero records. Backend TypeScript compile and git diff --check passed. Existing destructive maintenance script deleteAllUsers.ts still imports the legacy models and needs migration before these domains are counted complete. Foreign keys to future normalized user/product tables, populated-source importer/reconciliation, and API coverage remain pending. No production cutover performed.

## Device token registry runtime migration — 2 December 2026

Applied 008_user_device_tokens.sql. Added postgres/userDeviceTokens.ts and replaced registry access in UserProfileService, pushGateway and pushReceiptWorker. Registration atomically transfers globally unique token ownership and refreshes activity. User-scoped logout removal, invalid-token removal, and ninety-day expiry filtering/cleanup use PostgreSQL. A synthetic real-database check passed for ownership transfer, prevention of removal by the prior owner, and current-owner removal; synthetic token was removed. Backend TypeScript compile and git diff --check passed. Local userdevicetokens source count was zero. The legacy User single-token fallback still uses Mongo, and backfillUserDeviceTokens.ts remains a legacy Mongo script. Full model migration is not complete; populated-source import and notification API tests remain pending.

## Search context runtime migration — 2 December 2026

Applied 009_search_sessions.sql. sessionService search context reads, search updates and click updates now use relational PostgreSQL search_sessions. Twenty-four-hour expiry is enforced on reads, cleaned on writes, and expired context is cleared when a session is reused. Backend TypeScript compile passed. A synthetic PostgreSQL context/expiry check passed and its rows were removed. Legacy deleteAllUsers maintenance remains Mongo-based; source import and full API coverage remain pending. Overall migration goal remains active and incomplete.

## Identity foundation — 2 December 2026

Applied 010_identity.sql: relational users, addresses, OAuth identities, delivery profiles and delivery documents. Retains phone uniqueness, role/status enums, referral relationships, monetary NUMERIC fields and stable source IDs. Added importIdentity.ts with bounded keyset source reads and one transaction for users/children/deferred relationships. Local one-user dry run passed and rolled back; apply imported one staged local user. Runtime identity access remains Mongo until repository, authentication, authorization, address mutation and cross-domain deletion transaction replacement are complete. No identity completion claim. Backend TypeScript compile and git diff --check passed after the final mapper changes.

## Identity repository — 2 December 2026

Added postgres/identityRepository.ts with parameterized account lookups by ID/phone/email, explicit opt-in password projection, normalized email create/update, constrained field mapping, account CRUD and ordered relational address/OAuth hydration. Accepts a PostgreSQL transaction client for future cross-domain transaction integration. Backend TypeScript compile passed. Synthetic real-PostgreSQL CRUD, email normalization and password projection check passed inside a rolled-back transaction. Runtime controllers/middleware are not switched; delivery-profile hydration, address mutations, aggregate transaction migration, API tests and importer reconciliation remain pending.

## Identity aggregate operations — 2 December 2026

IdentityRepository now hydrates delivery profiles/documents and provides transactional address mutations that lock the parent user before reading the latest address list. Address identity and ordering are preserved; failures roll back when the repository owns the transaction. Caller-supplied clients must be inside a transaction (enforced through PostgreSQL SAVEPOINT). A rolled-back real-database check passed for adding, editing with stable address ID, and removing an address. Runtime account/address services still require conversion from mutable Mongoose document saves; this repository work does not establish API parity or complete identity migration.

## Identity reconciliation — 2 December 2026

Added reconcileIdentity.ts: bounded staged-source reads, repeatable-read target transaction, source/target and target-only counts, per-source-field aggregate comparisons including password hashes without logging values. The one staged local user and its ordered address records matched: source=1,target=1,matched=1,missing=0,mismatched=0,targetOnly=0. Fixed repository optional gpsAccuracy omission to preserve source shape. Two verifier tests passed for legacy ID/numeric representation, address ordering, changed password hashes and missing fields. Backend TypeScript compile passed. This compares the staged development snapshot; it does not prove live-source consistency or authentication API parity.

## Identity challenges — 2 December 2026

Applied 011_identity_challenges.sql with relational OTP challenges and pending registrations/addresses, indexed lookup/expiry, type enums and bounded attempts. Added PostgresOtpRepository with creation, expiry cleanup, timing-safe comparison and atomic row-locked consumption/attempt accounting. Real database checks passed: five concurrent correct submissions yielded exactly one verified result; three incorrect attempts prevented later successful consumption. Synthetic challenges were removed. Backend TypeScript compile passed. Existing OTP/signup controllers remain Mongo until repository wiring, pending registration operations, migration/reconciliation and API behavior checks are complete. These domains are not yet complete.

## Pending registration repository — 2 December 2026

Added pendingRegistrationRepository.ts with transactional registration/address creation, normalized email, ordered child reads, expiry filtering, deletion/cascades and transaction-client access for eventual registration consumption. Synthetic PostgreSQL create/read, address roundtrip, expiry and cascade checks passed; rows were cleaned. Backend TypeScript compile and git diff --check passed. Inventory of OTP callers confirms signup, login, payment verification/resend and mobile verification share the Mongo collection, so controller switching must be coordinated across these paths. Runtime identity/OTP migration remains pending rather than switching a subset to divergent state.

## Transactional registration service — 2 December 2026

Added registrationService.completeRegistration to lock a pending registration, verify phone ownership, atomically consume a verification OTP, create an account/ordered addresses, and delete pending data in one PostgreSQL transaction. Failed OTP attempts commit attempt accounting; downstream failure rolls back OTP consumption/account changes. OTP repository now accepts a transaction client. Real database check passed for incorrect OTP rejection, successful verified account creation without exposing the hash, pending cleanup and duplicate completion rejection. Synthetic rows cleaned. TypeScript compile and git diff --check passed. Controller wiring and source migration for challenges/registrations remain pending; no runtime identity cutover claimed.

## Challenge/source migration tooling — 2 December 2026

Added importIdentityChallenges.ts for staged OTPs and pending registrations with ordered addresses. Bounded source batches, per-record transactions, stable IDs and upserts preserve dates/expiry, attempts, used flags, password hashes and relationships. Default dry-run rolls back target changes. Apply records invalid-record errors durably without logging secrets; corrected retry resolves errors. Empty local snapshot dry run passed. Synthetic PostgreSQL check passed for malformed OTP rejection, durable error resolution after source correction, and repeated import without duplicate rows; synthetic staging/target/error rows cleaned. Backend TypeScript compile and git diff --check passed. Runtime controller replacement and full per-domain reconciliation remain pending.

## Challenge reconciliation — 2 December 2026

Added reconcileIdentityChallenges.ts with repeatable-read comparisons of staged OTP/pending registration source fields, ordered pending addresses, target-only/missing counts and sanitized field-name discrepancy reports. Empty local source/target collections reconcile with zero discrepancies. A synthetic imported OTP matched; deliberate attempt-count corruption was detected, then synthetic records were removed. TypeScript compile and git diff --check passed. This provides data tooling, not runtime controller integration; overall migration remains incomplete.

## OAuth repository and identity read consistency — 2 December 2026

IdentityRepository standalone aggregate reads now use one repeatable-read transaction. Added OAuth lookup and transactional provider linking with parent row locking, provider-scoped advisory locking, idempotent same-account links, rejection of cross-account reassignment, and detection of ambiguous imported provider identities. Rolled-back PostgreSQL checks passed for provider lookup, duplicate-link prevention and cross-account rejection. TypeScript compile and git diff --check passed. OAuth controllers remain to be integrated with the identity aggregate alongside signup/login/update paths; runtime migration remains incomplete.

## Delivery identity profile writes — 2 December 2026

IdentityRepository.setDeliveryProfile now updates/removes relational delivery profiles and ordered document references under a user row lock and PostgreSQL transaction. Preserves supplied document IDs and approval references. Real PostgreSQL rolled-back tests passed for profile/document roundtrip, stable document IDs and cascading removal without orphan documents. Backend TypeScript compile and git diff --check passed. This is repository support; runtime delivery/account call sites still require integration and authorization/API validation before completion.

## Verified Google account resolution — 2 December 2026

Confirmed current password login/change handlers are disabled; deprecated password implementations must not be reactivated by migration. Added oauthAccountService.resolveVerifiedGoogleAccount for already provider-verified claims: requires verified email, resolves provider/email, locks provider/account, links idempotently, rejects deleted accounts, and returns onboarding without creating unknown users. PostgreSQL checks passed for onboarding behavior, concurrent same-account linking without duplicate providers, safe returned user and deleted-account handling. Synthetic account cleaned. TypeScript compile and git diff --check passed. Provider token verification/controller wiring remains required; this service alone is not runtime cutover.

## Phone account transactions — 2 December 2026

Added phoneAccountService with PostgreSQL account-phone verification and OTP login/signup resolution. Uses account/provider phone locks, atomic OTP consumption, retained invalid-attempt accounting, deleted-account rejection, safe user reads, and onboarding response for unknown phones. Real PostgreSQL tests passed for mobileVerified update, existing-account login resolution, hash exclusion and OTP replay rejection. Synthetic rows cleaned. Backend TypeScript compile and git diff --check passed. HTTP controllers, OTP issuance/resend and remaining account mutation paths still need coordinated integration; no complete runtime identity migration claimed.

## Payment challenge repository parity — 2 December 2026

PostgresOtpRepository now supports account-phone-scoped payment challenge lookup/consumption and row-locked resend reset of code/attempts/expiry. Synthetic PostgreSQL checks passed for payment ID scoping, rejecting resend for another phone, and reset-code consumption after a failed attempt. Synthetic rows cleaned. Backend TypeScript compile and git diff --check passed. Payment/user HTTP controllers still require integration and authorization checks; these repository operations are not a claim of payment-domain migration.

## Repeatable identity database integration suite — 2 December 2026

Added jest.postgres.config.js and identity.postgres.integration.test.ts. Opt-in RUN_POSTGRES_INTEGRATION=true uses POSTGRES_URL, creates a random disposable schema, applies every migration, verifies concurrent single-use/attempt-limited OTPs, transactional registration/duplicate rejection and concurrent OAuth linking/deleted-user handling, then drops only that test schema. Executed inside the local backend container: 1 suite, 3 tests passed. The config was copied into the existing container because only src is bind-mounted; a rebuilt backend includes it. This verifies service transactions, not HTTP controller integration. Overall migration remains incomplete.

## Mobile Google auth runtime integration — 2 December 2026

The active googleMobileAuth handler now uses PostgreSQL verified-provider account resolution and IdentityRepository updates instead of User.findOne/document.save. Google token signature/audience verification remains in place; unverified Google email is rejected with 401, deleted users with 403, unknown users retain onboarding response. Existing response/token shape is preserved. PostgreSQL identity integration suite rerun: 3 passed; backend TypeScript compile passed. Real Google-token HTTP parity remains unverified. Other identity routes and authentication middleware still use Mongo, so identity is in a transitional mixed state and is not ready for cutover; finish coordinated controller/middleware/onboarding conversion before treating this module as migrated.

## Protected identity runtime reads — 2 December 2026

authenticateToken, refresh-token account resolution and getMe now read PostgreSQL identity records. JWT signature/expiry and Redis blacklist checks retained; legacy 24-hex identifiers remain valid; req.user receives id and _id. Deleted accounts are rejected by middleware and deleted/suspended accounts cannot refresh. Backend TypeScript compile passed. Added middleware tests for active authentication, deleted/deletedAt/suspended rejection and missing users; 5 middleware tests passed using the repository Jest configuration (standalone config attempts failed on Watchman and missing Jest type configuration). Other signup/profile/account writes and business callers still use Mongo; runtime remains transitional and cutover is not ready.
