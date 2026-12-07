# Media, uploads, and KYC storage audit

**Scope:** source inspection of mounted PostgreSQL media API, Cloudinary image/video services, legacy upload routes, product image create path, delivery KYC upload path, and media migration. Static only; no provider calls or database access.

## Storage paths and mount status

`backend/src/createApp.ts:214,292-293` mounts two upload interfaces below `/api`: `/uploads` (legacy Cloudinary routes) and `/media` (PostgreSQL media routes). The PostgreSQL API is reachable but I found no first-party web/mobile caller of `/api/media/upload`, `X-Media-Purpose`, or returned `mediaId` across `frontend/src` and `apps/customer-app/src`. Current inspected product, review, profile and KYC upload callers still use `/uploads/...`, product create, `/admin/upload/video`, or `/delivery/kyc/upload`. Treat PostgreSQL media as an implemented but unconnected storage path until a consumer is traced.

| Flow | Entry / role | Validation and processing | Storage / persistence | Result and gaps |
|---|---|---|---|---|
| PostgreSQL media upload | `POST /api/media/upload`; JWT; product image/video require exact role `admin`; delivery KYC allows `delivery` or `admin`; profile/review purpose accepts any authenticated role (`postgresMediaRoutes.ts:12-95`) | One file, no multipart fields, allowlisted MIME, purpose-specific raw cap (image/KYC 10 MiB, video 50 MiB); service confirms file signatures, MIME, purpose, nonzero size, owner ID and idempotency key (`PostgresMediaStorageService.ts:12-75,91-124`) | PostgreSQL `media_objects.content BYTEA`, SHA-256, UUID, metadata and soft-delete fields; transaction and uniqueness constraints (`PostgresMediaRepository.ts:72-142`, migration `001_create_media_objects.sql`) | Returns `/api/media/{uuid}`, content type/size/checksum/visibility; duplicate content returns 200, new upload 201; validation mapped to 400/413, conflict 409, storage failures 503. No active client consumer found. |
| PostgreSQL media read | `GET /api/media/:id`; public route with optional JWT; UUID required (`postgresMediaRoutes.ts:103-115`) | Public objects downloadable without auth; private object is owner or admin only (`PostgresMediaController.ts:12-17,73-108`) | Reads full row/content from PostgreSQL; excludes soft-deleted rows | Sets content type/length, `nosniff`, sanitized inline filename; private is `private,no-store`, public `public,max-age=3600,immutable`. |
| PostgreSQL media delete | `DELETE /api/media/:id`; JWT | Product image/video admin only; otherwise admin or owner; soft delete (`PostgresMediaController.ts:110-129`) | Sets `deleted_at` | No hard delete/retention purge path found in this scope. |
| Product images | Product create in `POST /api/products` with admin role and Multer array (`domains/catalog/routes/products.ts:22-48`) | Controller checks claimed image MIME/size>0; `MediaImageService` uploads each buffer sequentially to Cloudinary and creates variant URLs (`catalog/controllers/productController.ts:~310-410`, `MediaImageService.ts:8-55`) | Mongo Product stores `publicId`, variants, formats and dimensions | PostgreSQL media API not used. Upload occurs before product save; failure after provider upload can leave orphaned assets. |
| Legacy generic image upload | `POST /api/uploads/cloudinary`; any JWT (`domains/uploads/routes/uploads.ts:19-25`) | Multer memory limit 10 MiB; `validateAndProcessProductImage` requires square JPEG/WebP product standards (max processed 500 KiB per response), then Cloudinary upload (`uploadController.ts:10-70`) | Cloudinary product folder | Returns `{full,thumb}` (same secure URL). Client can then store URL separately. Route has no admin-role middleware. |
| Mobile product image upload | `POST /api/uploads/images`; any JWT (`uploads/routes/uploads.ts:27-108`) | Up to 10 files × 10 MiB raw, product image standards applied per file; all-or-nothing if any fail; uploads with Promise.all to Cloudinary | Cloudinary `products` folder | Returns URL/publicId/dimensions, but this route is not admin-role protected. Product save is a separate request, so uploads can be orphaned. |
| Legacy video upload | `POST /api/uploads/video`; any JWT (`uploads/routes/uploads.ts:110-147`) | Shared Multer memory parser caps each file at 10 MiB. Controller checks MIME and 50 MiB, but the 50 MiB branch cannot be reached for >10 MiB due to Multer. No content-signature validation in route. | Cloudinary `products/videos` | Returns URL/publicId/thumbnail/duration. Route lacks admin-role authorization despite writing to shared product folder. |
| Admin video alias | `POST /api/admin/upload/video`; JWT + admin role (`routes/admin.ts:125-153`) | `multer({memoryStorage()})` has no explicit file-size limit; route checks only file presence before provider call | Cloudinary `products/videos` | Unlike `/uploads/video`, this path has no MIME or explicit size validation and has an unbounded in-memory multipart file limit in this route. |
| Delivery KYC | `POST /api/delivery/kyc/upload`; JWT + delivery-role middleware + 10 MiB Multer (`routes/deliveryAuth.ts:31-37,96-106`) | Controller accepts four fixed document types: Aadhaar front/back, PAN, selfie; file required. Multer has no MIME/size-by-purpose check other than 10 MiB cap (`deliveryKycController.ts:10-20,82-129`) | Cloudinary folder `delivery/kyc/{deliveryBoyId}`, `resource_type:image`, `type:authenticated`, overwrite stable `public_id=docType`; Mongo DeliveryBoy stores returned secure URL/publicId + upload timestamp (`deliveryKycController.ts:112-163`) | KYC is not stored through PostgreSQL media route. KYC submit requires all four document types, sets PENDING; reupload after REJECTED resets to NOT_STARTED. Admin review marks VERIFIED/REJECTED with reason (`:167-256`). |

## PostgreSQL storage rules and access behavior

- Purpose enum is `product_image`, `product_video`, `profile_image`, `review_image`, `delivery_kyc`. KYC is private; all other purposes are public (`PostgresMediaStorageService.ts:60`). Migration enforces MIME allowlist, file-size ≤50 MiB, checksum shape, content-size equality, KYC-private, and owner/purpose content uniqueness (`001_create_media_objects.sql:1-41`).
- Image/KYC caps are 10 MiB, video 50 MiB. Concurrent upload/download slots are each 2, held until response `finish` or `close` (`postgresMediaRoutes.ts:8-49`). These counters are process-local, so they do not cap total concurrent work across multiple backend replicas.
- Filenames are basename-only, Unicode-normalized, restricted to `[A-Za-z0-9._-]`, leading dots removed and length ≤180. Original filename is separately retained up to 255 characters; response `Content-Disposition` uses sanitized filename.
- Signature detection supports JPEG, PNG, WebP, AVIF, MP4/QuickTime, AVI, WebM/Matroska. Service requires detected MIME exactly match claimed multipart MIME, but the detector is signature-based rather than full decoder validation; it does not inspect image dimensions or decode/re-encode bytes.
- Repeated upload key or same owner/purpose/content checksum can return existing metadata. Repository wraps insert in PostgreSQL transaction and uses partial unique indexes; content is held directly in BYTEA. No media retention/cleanup scheduler was identified here.
- **Potential idempotency purpose mismatch:** uniqueness is `(owner_type, owner_id, idempotency_key)` without purpose. On conflict, lookup matches owner+key regardless of purpose; `idempotencyConflict` only compares checksum, not purpose. Reusing a key with identical bytes under another purpose can return the prior-purpose row as a duplicate (including prior visibility/purpose). This deserves a targeted code review and invariant decision.

## Cloudinary image and video transformations

`CloudinaryProvider` initializes from environment variables and exposes upload buffer, remote URL, and URL methods. Image upload produces micro 16×16, thumb 150×150, small 300×300, medium 600×600, large 1200×1200, original auto-format/quality, plus AVIF/WebP/JPG transformation URLs. Batch image upload in `MediaImageService.uploadBuffersWithVariants` is sequential. Metadata holds width, height and aspect ratio if the provider returns dimensions.

Image normalization supports modern structured variants, legacy `{full,thumb}`, and plain URL forms. It only inspects/rewrites the first image entry in `normalizeProductImages`; malformed first entry containing only `_id` is replaced with the Cloudinary `sample` asset. For remote URLs it imports into Cloudinary; failures preserve legacy data. This can cause incomplete migration on later images and sample imagery for corrupted records.

`MediaVideoService.uploadBuffer` asks `CloudinaryProvider.uploadBuffer` for a video resource, but `CloudinaryProvider.uploadBuffer` hardcodes `resource_type: "image"` (`CloudinaryProvider.ts:21-39`). That service's video upload can therefore be sent as an image resource. The legacy upload route and admin alias bypass `MediaVideoService` and call Cloudinary directly with `resource_type:"video"`.

## Gaps and follow-up

1. Confirm and wire the intended PostgreSQL media clients or explicitly classify that API as staging/unused. Current product, review, profile and delivery KYC client flows still route through Cloudinary.
2. Resolve the cross-purpose idempotency key behavior described above and add a direct repository-level case if this path is intended for production.
3. Add role authorization to `/api/uploads/images`, `/api/uploads/video`, and `/api/uploads/cloudinary` if they are admin/product-only; currently all accept any authenticated role. This is a source finding, not a production behavior probe.
4. Cap raw file size for `/api/admin/upload/video` and align the `/uploads/video` advertised 50 MiB limit with its actual 10 MiB Multer cap.
5. Validate delivery KYC MIME/signature/content and image decode; current route accepts arbitrary uploaded bytes through Multer before sending them to Cloudinary as `resource_type:image`.
6. Fix CloudinaryProvider's hardcoded image resource type or route video upload through a dedicated provider method.
7. Verify deletion/retention of unreferenced Cloudinary objects after product save failures, edits, product deletion and KYC replacement; no corresponding cleanup was traced here.
8. Review PostgreSQL BYTEA size/streaming and process-local concurrency caps under production replica count.

## Reviewed-file ledger

Reviewed source paths (static):

- `backend/src/createApp.ts` (upload/media mounting)
- `backend/src/domains/media/routes/postgresMediaRoutes.ts`
- `backend/src/domains/media/services/PostgresMediaStorageService.ts`
- `backend/src/domains/media/controllers/PostgresMediaController.ts`
- `backend/src/domains/media/repositories/PostgresMediaRepository.ts`
- `backend/src/domains/media/providers/CloudinaryProvider.ts`
- `backend/src/domains/media/services/MediaImageService.ts`
- `backend/src/domains/media/services/MediaVideoService.ts`
- `backend/src/domains/uploads/routes/uploads.ts`
- `backend/src/domains/uploads/controllers/uploadController.ts`
- `backend/src/domains/uploads/controllers/imageUploadController.ts`
- `backend/src/domains/uploads/controllers/videoUploadController.ts`
- `backend/src/controllers/deliveryKycController.ts`
- `backend/src/routes/deliveryAuth.ts`
- `backend/src/routes/admin.ts` (video alias)
- `backend/src/domains/catalog/routes/products.ts`
- `backend/src/domains/catalog/controllers/productController.ts` (create image path)
- `backend/src/postgres/migrations/001_create_media_objects.sql`
- `backend/src/domains/media/routes/__tests__/postgresMediaAuthorization.test.ts` (read only)
- `backend/src/domains/media/services/__tests__/PostgresMediaStorageService.test.ts` (read only)

No test files were executed. The static review is limited to the paths listed; it does not establish the live Cloudinary/PostgreSQL configuration or migration activation.
