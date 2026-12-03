# PostgreSQL media storage design

## Implemented vertical slice

Media bytes and metadata are stored together in `media_objects` as BYTEA. Backend files:

- `backend/src/domains/media/repositories/PostgresMediaRepository.ts`
- `backend/src/domains/media/services/PostgresMediaStorageService.ts`
- `backend/src/domains/media/controllers/PostgresMediaController.ts`
- `backend/src/domains/media/routes/postgresMediaRoutes.ts`

The API is mounted under `/api/media`. Uploads use multipart field `file`, `X-Media-Purpose`, authentication and optional `Idempotency-Key`; product media is admin-only and KYC upload is delivery/admin-only. KYC content is private and retrieval checks owner/admin. Content signatures are checked against MIME, filenames are sanitized, SHA-256 is recorded, repeat uploads deduplicate, and deletion is soft. Current implementation caps image/KYC at 10 MiB and video at 50 MiB, allows at most two concurrent upload/download requests per process, and uses bounded Multer memory buffers. BYTEA still means each allowed file is buffered in memory and returned as a buffer; this is capped but not streaming. Measure memory/WAL/backup costs before raising caps or production use.

## Compatibility boundary

Existing Cloudinary endpoints and consumers remain active to preserve compatibility. The new API is not yet wired into product/profile/review/KYC/video business workflows, and existing client components still contain provider-specific assumptions. The current video path also relies on Cloudinary-generated thumbnails; the new media API does not yet generate a poster. Do not switch KYC admin display to the media endpoint until the authenticated proxy/URL lifecycle works in that UI. No existing external file was copied or deleted.

## Media migration

The next media tool must enumerate actual DB references, fetch original bytes using provider credentials from runtime environment, verify HTTP status and detected MIME, checksum and byte size, insert idempotently, retrieve and checksum the new object, and update the referencing business row only after verification. Maintain per-reference status/error/retry records and report invalid, missing, duplicate and orphaned references. Keep Cloudinary/S3 originals until post-cutover rollback is approved. Never log file bytes, private URLs, or credentials.
