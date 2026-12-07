# Additional backend catalog, product, media, and indexing audit

Static source inspection at `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`; no API, database, Cloudinary, or search runtime invoked. This is a bounded independent pass over catalog routes, controller handlers, Product schema, media storage and product-related consumers. Coverage ledger: `extra-backend-catalog-coverage.json`.

## Product schema and lifecycle fields

`backend/src/models/Product.ts:3-60,65-245` defines Mongo `Product`. Required fields include name (trimmed, max 200), description (trimmed, max 1000), category (fixed 18-value enum), price (min 0), `pricePerUnit` (required, min .01, default base price, and validator <= price), stock (min 0, default 0), weight (min 0, default 0), plus tags, image variants, videos, optional SKU and hidden embedding vector. GST defaults to 18 and is range-limited to 0..100. `isSellable` and `isActive` default true independently; status is `draft|published`, default published; soft deletion uses nullable `deletedAt`. No schema invariant ties status, isActive and isSellable together.

Indexes include sparse unique SKU, text over name/description/category/tags, category, price, and `(isSellable,category,price)`. Search embeddings are `select:false`, requiring explicit selection. Product has no dedicated brand/subcategory field in this schema.

## Active catalog route chain

`backend/src/createApp.ts` mounts domain product router under `/api/products`; `backend/src/domains/catalog/routes/products.ts:29-47` installs `/search` before `/:id`, public GET category/list/detail/similar, admin-authenticated PUT/DELETE by id, and admin-authenticated multipart POST create. Search subrouter exposes GET `/` and `/suggestions`. Admin auth is `authenticateToken` then `requireRole(['admin'])` on writes.

- Category endpoint aggregates sellable/non-deleted product counts, then maps to fixed `VALID_CATEGORIES` (18 entries) and caches 60s. It is not taxonomy CRUD.
- List defaults page 1/limit 10; limit is capped 50 and page is floored at 1. It accepts category, min/max, case-insensitive name regex, comma-separated tags, rating filter and arbitrary sort field; default sort createdAt descending. Cache is skipped for search; eligible results cached 30s. Product images are normalized serially before returning.
- Detail checks ObjectId and same sellable/non-deleted filter; cache TTL 120s; image normalization occurs before caching.
- Similar-products route is present; its filter/limit details are in the primary catalog report.

Observed list validation gaps: page has no upper bound; invalid numeric min/max/rating can produce NaN query values; raw search regex is unescaped here (the separate search controller uses another service); sort field is caller-controlled. `rating` is queried despite rating not being part of the inspected Product schema. These are source observations, not runtime exploit claims.

## Create/update/delete behavior

Domain `createProduct` (`productController.ts:280-456`) requires truthy name, price, category and stock, then accepts only nonempty files whose declared MIME is JPEG/PNG/WebP/AVIF. It parses finite numbers; validates price-per-unit <= price; model validation supplies nonnegative values, category enum, description, weight, etc. It uploads every accepted buffer sequentially through `MediaImageService` to Cloudinary (`folder:'products'`); upload failure returns 500. Test environment substitutes one synthetic image record. After Mongo save it calls auto translation and saves translations again; translation failure is nonblocking. It invalidates product caches and normalizes output. It does not set draft status; schema defaults status=published and sellable/active true. Client supplied fields such as `gstRate` are not accepted in the explicit create destructure.

`updateProduct` (`:458-542`) validates ID and updates only records matching sellable/nondeleted filter, runs validators, but numeric conversion uses truthy checks (zero skips conversion). Name/description changes trigger nonblocking translation. It invalidates product cache. It explicitly logs that search indexing is disabled. Because query excludes deleted/non-sellable rows, this endpoint does not restore a soft-deleted product.

`deleteProduct` (`:544-589`) soft-deletes via `isSellable:false`, `isActive:false`, `deletedAt:now`; it also logs that indexing is disabled and invalidates only the product cache. No restore endpoint was found in the reviewed routes.

## Duplicate admin product APIs and inconsistent lifecycle

A second product API family is mounted under `/api/admin/products` in `backend/src/routes/admin.ts` and is not the same implementation as `/api/products`:

- JSON POST accepts pre-uploaded image URLs and sets status default `draft`, `isActive`/`isSellable` only when published; the domain `/api/products` multipart POST creates published/sellable products by default. Same business action therefore has distinct upload, publish and initial-visibility semantics.
- JSON PATCH `/products/:id` constructs `$set` and calls `findByIdAndUpdate` without `runValidators:true`; it updates status flags, images from URL strings and a singular `video` field although Product schema stores `videos` array. Realtime event emission is best-effort.
- POST `/products/:id/publish` updates status/isActive/isSellable but does not show cache invalidation in that handler.
- GET `/products/:id/versions` is an explicit empty stub `{versions:[],total:0}` despite ProductVersion model/version UI existing.
- Bulk POST allows up to 200 inputs, loops one-by-one (partial success), validates only name/price/category presence, sets stock default zero, empty images, and isActive true; it does not set `isSellable` or `status` explicitly, so schema defaults make bulk-created products sellable/published even though no image was supplied. Errors are accumulated for first 10 details.

These parallel routes need consumer mapping and a canonical lifecycle decision. Admin product API legacy findings are cross-referenced in the admin audit; this report focuses on product persistence semantics.

## Media ownership and validation

Product create uses Cloudinary `MediaImageService`, which derives size/format transform URLs from publicId and records dimensions/aspect ratio. Batch upload is sequential. Normalization supports structured records and legacy `{full,thumb}` or URL strings; it may import remote images into Cloudinary. If an image record contains only `_id`, normalizer substitutes a hardcoded `sample` image. On remote import failure it preserves the original value.

A second first-party storage path exists: `/api/media` is mounted in `createApp.ts:293` and `postgresMediaRoutes.ts` handles upload/read/soft-delete through PostgreSQL `media_objects`. Upload accepts purposes `product_image`, `product_video`, `profile_image`, `review_image`, `delivery_kyc`; admin required for product media and rider/admin for KYC. One in-memory upload/download slot counter (max 2 each) limits each process. Image max is 10MB; video max 50MB; KYC max 10MB; one file only. Claimed MIME is checked by Multer and then matched against magic bytes in `MediaStorageService`; checksum SHA-256, sanitized name, UUID, visibility (KYC private, others public), owner and optional idempotency key are persisted. Duplicate content/idempotency behavior is repository-backed. Private read checks owner/admin; delete is soft and owner/admin guarded, with admin-only product media. Public media response is cached 1h immutable, private is no-store. Upload failure maps validation to 400/413, uniqueness/idempotency to 409, infrastructure failure to 503.

The PostgreSQL media route is active, but the audited product create route still stores Cloudinary variant records and does not call this PostgreSQL media service. No source evidence here establishes a product media migration or unified media ID reference.

## Search indexing and realtime connections

The Product text index exists, and Product has an optional hidden embedding. Separate embedding jobs generate vectors and upload to Qdrant; active activation and product update event wiring is unresolved. Domain `updateProduct`/`deleteProduct` explicitly say Algolia search indexing is disabled; no indexing call is seen there.

A `ProductSocketEmitter` can emit `product:created`, `product:updated`, and `product:deleted` to `admin_room`. The legacy admin POST/PATCH/publish handlers use it best-effort; the domain catalog POST/PUT/DELETE handlers inspected do not call it. This gives a source-level discrepancy in realtime product updates between API families. Socket auth/room authorization is outside this bounded pass.

## Prioritized gaps and verification needs

1. Select one product write lifecycle or document and test distinctions: `/api/products`, `/api/admin/products`, PATCH/publish/bulk.
2. Align status, isActive, isSellable, soft deletion and list filters; especially test bulk products with no image.
3. Add/verify validation for list numeric/search/sort input and consistent regex escaping.
4. Clarify how deleted/draft products can be restored and published through the domain route.
5. Decide whether product media authority is Cloudinary or PostgreSQL, then trace consumer ownership and deletion/cleanup.
6. Connect product mutations to search/vector index refresh or explicitly accept eventual/manual indexing.
7. Reconcile product version-history UI/model with the empty endpoint stub.
8. Trace image/video upload endpoints end-to-end from each web/mobile admin form; validate content type and size on all legacy endpoints.

## Reviewed files

`backend/src/domains/catalog/routes/products.ts`, `routes/search.ts`, `controllers/productController.ts`, `controllers/searchController.ts`, `controllers/debugController.ts` (route present), `models/Product.ts`, `models/ProductVersion.ts`, `routes/admin.ts` product section, `domains/media/routes/postgresMediaRoutes.ts`, `controllers/PostgresMediaController.ts`, `services/PostgresMediaStorageService.ts`, `repositories/PostgresMediaRepository.ts`, `services/MediaImageService.ts`, `providers/CloudinaryProvider.ts`, `domains/products/services/productSocketEmitter.ts`, `createApp.ts` relevant mounts, and search/embedding job call sites listed in coverage JSON. Backup `.bak` files were not treated as active routes; they remain excluded from call graph pending any explicit imports.
