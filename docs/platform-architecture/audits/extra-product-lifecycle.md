# Product lifecycle cross-platform trace

**Scope:** admin create/edit/publish/delete/bulk paths; Mongo Product lifecycle fields; customer listing/detail/search and image normalization; client cache/event invalidation. Static source inspection only. This is a focused lifecycle map, not complete UI/runtime coverage.

## Lifecycle as implemented

### 1. Admin create paths are not one contract

Two authenticated admin creation paths exist:

- `POST /api/products` (catalog domain router, multipart): requires name, price, category, stock and at least one nonempty JPEG/PNG/WebP/AVIF upload. Numeric fields are parsed; `pricePerUnit` may not exceed price. It uploads buffers with `MediaImageService`/Cloudinary variants, then saves a Mongo `Product`, attempts translation non-blockingly, invalidates the general product cache, normalizes image structure and returns `{success, product}`. Creation relies on schema defaults for status: `published`, `isActive:true`, `isSellable:true`.
- `POST /api/admin/products` (legacy/admin router, JSON with already-uploaded URLs): requires name, price, category, stock; converts image URL strings to the embedded variants shape and explicitly defaults `status` to `draft`, with sellability/activity only true when requested status is `published`. It emits `product:created` to `admin_room`, but does not visibly invalidate catalog caches or translate/index the product.

The React Native create form uses `/uploads/images` first and then the second JSON route; it sets `status:'published'` on publish. Existing drafts receive PATCH then a separate publish POST. The web bulk flow creates products without media via `/api/admin/products/bulk`. Therefore create path, required image/media policy, draft default, translation and side effects depend on which client/API is used.

### 2. Edit and publish paths also differ

- The catalog domain `PUT /api/products/:id` is admin guarded, validates ObjectId, filters to nondeleted/sellable products, applies `runValidators:true`, retranslates changed name/description best-effort and invalidates a single product cache. Numeric conversion only occurs for truthy values, so zero can bypass conversion; it does not emit the ProductSocket events used by the legacy admin endpoints. Source explicitly logs that Algolia indexing is disabled.
- The legacy `PATCH /api/admin/products/:id` is admin guarded but uses `findByIdAndUpdate` without `runValidators`, maps video to singular `video` although schema stores `videos`, toggles `status/isActive/isSellable` together only when status is provided, and emits `product:updated` to `admin_room`. It does not visibly invalidate catalog cache.
- The legacy `PUT /api/admin/products/:id` is another handler/contract and uses the older admin controller update implementation. It requires a full set of fields and performs separate validation/cache invalidation.
- `POST /api/admin/products/:id/publish` sets status/activity/sellability true and emits an admin-room update. It does not show schema validators, cache invalidation, version creation or search indexing.

The product version-history API currently returns an empty list; claimed rollback/version APIs should not be interpreted as a functioning audit trail without further checks.

### 3. Delete is soft-delete, with no mapped restore

The catalog controller and legacy admin endpoints set `isSellable:false`, `isActive:false`, and `deletedAt` to now. Customer catalog/list/detail/search queries filter out deleted and unsellable products. The catalog controller invalidates product cache but explicitly disables search indexing; legacy delete uses its own route behavior and emits no product-deleted socket event in the traced handler. No restore endpoint or flow was found in these paths.

### 4. Bulk creation has partial-commit and visibility hazards

Web CSV parsing drops rows missing name/price/category, converts the remaining values, and sends a JSON array. Server accepts at most 200 rows and loops `Product.create` sequentially, counting individual failures while retaining prior successful writes (no transaction). It supplies empty images and `isActive:true` but omits status/isSellable: schema defaults make such rows published and sellable. Client uses `data.created || products.length`, so a real zero count can be presented as all rows created. Previously audited UI limits/preview behavior and schema differences should be reconciled before bulk imports are trusted.

## Customer consumption

- `GET /api/products` returns Mongo products filtered by `deletedAt:null` and `isSellable != false`; it paginates and normalizes images, then may cache responses. `GET /api/products/:id` applies the same visibility filter. Category counts are derived from products and a fixed enum, not editable category entities.
- Search uses the catalog search route and Mongo fallback. It filters lifecycle state and scores database text/prefix/substrings/popularity. There is no active Algolia update consumer in the audited write handlers; the old Algolia service is a disabled stub. Separate semantic/vector paths exist but their reachability is conditional and not connected to every product write.
- Customer clients consume the normalized product documents. Admin upload flows may store legacy URL/`full`/`thumb` shapes while the Product model expects `publicId`, `variants`, formats and metadata; normalization performs compatibility work, but can preserve malformed legacy structures or substitute sample imagery in a suspicious shape.
- Product `stock` and `reservedStock` live on the Mongo Product. Cart availability checks are not equivalent to a reservation; authoritative stock reservation/commit belongs to the separate inventory reservation service. Product edits can set `stock` directly; the admin product write paths reviewed do not visibly prevent setting stock below `reservedStock`.

## Cache and real-time invalidation

- Domain create calls `invalidateCache.products()`; domain update/delete call `invalidateCache.product(id)`. Catalog listing/detail caching has its own keys/TTLs and path eligibility. Cache invalidation is therefore path-specific.
- Legacy admin JSON create/edit/publish emits Socket.IO `product:created`/`product:updated` to `admin_room`. These events are admin-scoped; they do not appear to notify customer catalog clients. The traced domain controller create/update/delete does not emit the corresponding product socket event.
- RTK Query clients invalidate different tags (`Product` versus `Products`). The web admin products table also uses direct fetch/local state and refetches itself. Cross-surface invalidation cannot be assumed from an admin mutation.
- No consistent product version snapshot, outbox event, atomic workflow, or incremental search/vector index update was found across all mutation paths.

## Main confirmed discrepancies and unresolved questions

1. Create defaults differ: domain multipart creation relies on published schema defaults; admin JSON route defaults to draft; bulk creation omits status and becomes published/sellable via schema defaults.
2. Media policy differs: domain route requires images and uploads Cloudinary variants; mobile/legacy path preuploads and bulk path permits none. PostgreSQL media upload is a separate path with no unified product ownership established.
3. Update has several contracts (domain PUT, legacy admin PUT/PATCH) with different validation, field shape, cache and socket effects.
4. Publish and delete don't show consistent product-cache invalidation, search/vector indexing, or customer-facing events across routes.
5. Deleted products cannot be edited through the domain update filter; no restore path was found.
6. Bulk writes are sequential partial commits, with no rollback; product visibility defaults and client count fallback can mask partial/zero results.
7. Stock edits do not visibly enforce `stock >= reservedStock` in admin controllers; inventory reservation is a separate concurrency boundary.
8. Confirm which admin router is canonical, whether draft products should be searchable/sellable, whether PostgreSQL media is intended for product assets, and which search indexes are active in deployed configuration.

## Reviewed source files

The companion `extra-product-lifecycle-coverage.json` lists the inspected path set and scope. All claims above are static observations; no API, database, Cloudinary, Qdrant or app runtime was exercised.
