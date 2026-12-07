# Product write, catalog read, and search dataflow audit

**Type:** static source inspection; no database, media provider, queue, or search runtime was executed.  
**Scope:** first-party product create/update/delete/publish/bulk paths, Product schema, cache keys, public catalog/search readers, vector indexing helpers/jobs, and web/mobile API clients. Reviewed paths are listed in `extra-product-search-dataflow-coverage.json`.

## Active route assembly

`backend/src/createApp.ts` mounts the catalog router at `/api/products` and the legacy admin router at `/api/admin`. The catalog router (`domains/catalog/routes/products.ts`) exposes public GET list/detail/category/similar/search/suggestions; admin-authenticated multipart POST `/api/products`; admin-authenticated PUT/DELETE `/api/products/:id`. Reviews mount separately before `/api/products`. Semantic `/api/search/*` mounts only in the `enableQueues` conditional block. This creates multiple product management/search pathways, not one canonical lifecycle.

The principal client paths observed are:

| Actor/client action | Client request | Backend path | Notes |
|---|---|---|---|
| Web catalog/list/detail | `GET /api/products`, `/:id`, `/:id/similar` | `domains/catalog/routes/products.ts` → `productController` | Public Mongo readers |
| Web search | `GET /api/products/search` | catalog search router → `searchController` → `SearchService` → `SearchFallbackService` | Mongo-based search fallback |
| Web admin create/edit | RTK endpoints use `/api/products` and `/api/products/:id` | multipart catalog POST / PUT | Product cache invalidation differs by operation |
| Web shared delete endpoint | `/api/admin/products/:id` | legacy admin DELETE delegates to imported domain delete handler | Invalidation runs, but no delete event is emitted by the handler |
| Mobile admin create/edit/publish | `/api/admin/products` POST, `/:id` PATCH, `/:id/publish` POST | inline handlers in `routes/admin.ts` | JSON/pre-uploaded image URLs; emits best-effort admin-room events on selected operations |
| Mobile admin delete | `/api/admin/products/:id` DELETE | legacy admin route → domain soft-delete handler | Handler does not emit product-deleted socket event |

`/api/admin/products/bulk` is another direct `Product.create` path. It is sequential and partial: each row commits independently, sets `isActive:true`, `images:[]`, but does not set `status` or `isSellable`; Product schema defaults therefore leave it `published` and sellable. No list/search invalidation or socket event occurs in that handler.

## Product persistence and lifecycle fields

`backend/src/models/Product.ts` stores `name`, `description`, translations, category, base/unit price, MRP, GST rate, stock/reserved stock, `isActive`, `isSellable`, `status` (`draft|published`), `deletedAt`, images/video metadata, SKU, tags, and an optional hidden embedding. Schema defaults include `isActive:true`, `isSellable:true`, `status:'published'`, `deletedAt:null`; category is an 18-value enum; images contain Cloudinary-style public ID/variants/formats/metadata. Text/search indexes cover name, description, category, tags plus category/price and sellability/category/price indexes.

Public catalog and ordinary search lifecycle gates use `deletedAt:null` and `isSellable != false`; they do not require `isActive === true` or `status === 'published'`. Other code such as vector/hybrid/voice paths may use `isActive`, so these flags can disagree. Admin JSON create explicitly sets draft/false booleans unless `status==='published'`; the domain multipart create omits lifecycle values and inherits published/true defaults. Bulk creation omits the flags as well, also inheriting sellable/published defaults. These paths create materially different visibility behavior.

### Create

The multipart `/api/products` handler requires name, truthy price, category, stock, and at least one nonempty JPEG/PNG/WebP/AVIF MIME file. Numeric values are converted; unit price cannot exceed base price. It uploads through `MediaImageService`/Cloudinary, saves the Product, then attempts translations non-blockingly, invalidates product/search cache namespaces, normalizes image URLs and returns the saved object. It logs request headers/body, which may contain sensitive request values; no secrets are reproduced here.

The JSON `/api/admin/products` path maps preuploaded URL strings into all image variants, accepts optional fields, sets draft unless explicitly published, and emits `product:created` best-effort to `admin_room`. It does not visibly invalidate product caches. Bulk is separate as above. Admin client creation therefore does not share the multipart handler's validation, media upload, translation, and invalidation steps.

### Update and publish

Catalog PUT validates ObjectId, updates only currently sellable/nondeleted products, requests Mongoose `runValidators:true`, then conditionally retranslates name/description and invalidates the specific detail/list/similar cache. Numeric conversion is guarded by truthiness, so zero inputs are not converted (though already-numeric JSON zero remains numeric); update cannot target a soft-deleted record. It logs that indexing is disabled.

The legacy `/api/admin/products/:id` PATCH maps image URLs into variant objects and accepts status changes, but calls `findByIdAndUpdate(...,{new:true})` without `runValidators`; it emits an update socket event and does not call cache invalidation in the handler. Legacy publish sets `status`, `isActive`, `isSellable`, emits an update event, and likewise does not call cache invalidation. Admin PUT through the imported `adminController.updateProduct` instead requires all core fields and calls validators/cache invalidation. The route families thus differ in partial update semantics, validation, media shape, lifecycle, event emission, and cache behavior.

### Delete

Catalog DELETE and shared admin DELETE delegate to the domain handler. It soft-deletes by setting `isSellable:false`, `isActive:false`, `deletedAt:now`, invalidates detail/list/similar entries, and explicitly states search indexing is disabled. It filters to currently sellable records, so repeat deletion returns not found. No restore path was found in this reviewed lifecycle. The handler does not emit the available `product:deleted` event. Legacy admin PATCH/delete variants have different event and validation behavior.

## Cache and customer reads

`productReadCache.ts` uses `products:list:v1:<hash>`, `product:v1:<id>`, and `products:categories:v1`. Public list cache TTL is 30 seconds; detail TTL is 120 seconds; categories TTL is 60 seconds. List keys include page/limit/category/price/sort/tags/rating; free-text searches skip this cache. `invalidateCache.products()` deletes `products:*`, `product:*`, `search:*`, and `similar:*`. `invalidateCache.product(id)` deletes specific detail versions, similar-for-product keys, and `products:*`, but not `search:*` or all category cache. Catalog create calls broad invalidation. Catalog PUT/DELETE call the narrower helper. Legacy JSON create/PATCH/publish and bulk direct writes do not show equivalent invalidation. Redis helper failures are logged and swallowed, so writes can succeed while cached reads remain stale until TTL.

Public list/detail/search readers filter sellability/deletion, normalize product media and read Mongo Product records. Listing defaults to 10 per page and caps limit at 50; search route has separate Mongo search behavior and limit handling. Product details and suggestions also query sellable records. Product model text index exists, so Mongo text search does not need Algolia.

## Search indexing and semantic data paths

The active `/api/products/search` path calls `SearchService`, which delegates to Mongo `SearchFallbackService`; the repository wrapper is used for suggestions. An older `backend/src/services/searchService.ts` is an explicit disabled Algolia stub. Catalog update/delete handlers contain explicit “Search indexing disabled (Algolia not configured)” comments. No active Algolia write or consumer was found.

Separate semantic/hybrid endpoints are mounted under `/api/search` only when `enableQueues` is true. `generateEmbeddings.ts` provides a batch job for active products lacking embeddings and an individual-product helper; `uploadToQdrant.ts` bulk loads existing Mongo embeddings. `vectorSearchService.ts` exports Qdrant `vectorSearch`, `upsertProductVector`, and `deleteProductVector`, but repository search found no first-party callers of the upsert/delete exports outside the service module. Therefore the APIs exist but per-product create/update/delete synchronization was not established; source documentation also describes integration as future work. Product text edits/pricing/category/media changes can leave stored embeddings/Qdrant payload stale until a batch is explicitly run. Activation of batch jobs depends on deployment/CLI configuration and is unresolved here.

`hybridRankingService` can retrieve Mongo semantic candidates and vector candidates and falls back among semantic/fuzzy search paths. This is a separate search stack with different gates and ranking inputs, not the default catalog search endpoint. The vector job selects `isActive:true` rather than the public catalog lifecycle expression, creating another potential visibility mismatch.

## Realtime product updates

`ProductSocketEmitter` publishes `product:created|updated|deleted` into `admin_room`. The legacy mobile-admin JSON create, PATCH and publish handlers invoke create/update events best-effort; domain catalog multipart create/PUT/DELETE do not call the emitter in reviewed code. Legacy admin delete delegates to domain delete, so it does not emit a delete event. Mobile admin screen mounts `useProductSocket`; it listens to these events to update admin product query cache. The web admin socket hook also listens. The emitter targets only the admin room; it is not evidence of customer catalog/search fanout.

## Confirmed integration gaps and questions

1. There are at least three distinct create paths (multipart catalog, JSON admin, bulk) and multiple update/delete/publish paths with different defaults and side effects.
2. `status`, `isActive`, and `isSellable` are not a single normalized publication state; public catalog/search and semantic paths gate different fields.
3. Bulk-created products inherit `published`/sellable defaults, use empty images and do not invalidate caches or emit events.
4. Legacy JSON create/PATCH/publish/bulk do not show catalog cache invalidation; Redis failures in cache deletion are swallowed.
5. Available socket events are emitted by some legacy writes only; domain write path and delete do not provide a consistent event lifecycle.
6. No incremental Qdrant product vector upsert/delete caller was found; semantic data freshness relies on explicit batch/job execution.
7. Product image persistence is Cloudinary-variant data in the product document; PostgreSQL media storage exists separately, but the audited product create path does not call it. Unified media ownership is unresolved.
8. The admin version-history endpoint returns an empty stub in the legacy router while the mobile API also declares version read/diff/rollback endpoints; confirm which are implemented/mounted elsewhere before relying on versioning.
9. Confirm intended behavior for restore, search-result cache invalidation, zero-price/zero-stock updates, image replacement ownership/cleanup, and publication precedence.

## Reviewed source paths

See the machine-readable coverage ledger for exact paths. Important paths include route assembly, catalog CRUD controllers/router, Product schema, read-cache helpers, admin router/controller, SearchService/fallback, Qdrant helpers/jobs, socket emitter, and web/mobile API clients.
