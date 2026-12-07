# Catalog, Search, Reviews and Media Audit

Static source inspection; no app/test/runtime calls. This is a bounded sub-audit, not a completeness claim. Coverage ledger: `catalog-search-coverage.json`.

## Product catalog flow

Web product listing uses `frontend/src/pages/ProductsPage.tsx` and RTK Query `getProducts` in `frontend/src/store/api.ts`; mobile uses `ProductsListScreen.tsx` and `apps/customer-app/src/api/productsApi.ts`. The API clients request `/api/products` with pagination, category, price and search/sort parameters. Backend mounting is `backend/src/createApp.ts` → `/api/products` → `backend/src/domains/catalog/routes/products.ts` → `getProducts` in `productController.ts`.

`getProducts` defaults to limit 10/page 1, clamps limit to 50 and page to at least 1. It filters `deletedAt:null` and `isSellable != false`, then optional category, numeric min/max price, case-insensitive name regex, comma-separated tags and rating. Default order is `createdAt:-1`; supplied sort field is directly used and order is asc only when requested `asc`, else desc. It caches only when no search and lifecycle filter is intact. Cache key includes paging/filter/sort inputs; TTL 30 sec. Products are read from Mongo, normalized for image shape, and response includes `id` alias and total/page/pages. Potential gaps: query numeric/category/sort validation is weak; regex is raw in listing search (search endpoint escapes it); rating is filtered although Product schema's rating presence was not confirmed; sort field is caller-provided; no API-level maximum page bound.

Product detail uses `GET /api/products/:id`, validates ObjectId, applies sellable/deleted filter, normalizes images and caches 120 sec. Invalid IDs return 404. Similar products selects same-category sellable products excluding current, with arbitrary `limit` converted to Number; if none, selects any sellable products. It has no explicit upper-bound validation on limit. Admin CRUD endpoints use admin auth. Create requires name/price/category/stock and at least one valid nonempty image MIME (jpeg/png/webp/avif), parses numeric fields, checks pricePerUnit <= price, uploads variants through Cloudinary outside tests, saves Product, attempts translation non-blockingly, invalidates cache. DB schema provides further validation. Update converts some numeric fields only when truthy (zero-valued fields can skip conversion, though numeric zero is already numeric); validates via `runValidators:true`; it searches only currently sellable products, so a deleted product cannot be restored via this endpoint. Delete is soft delete (`isSellable:false`, `isActive:false`, `deletedAt:now`), but does not show restoration path. Search indexing is explicitly disabled in update/delete comments.

Categories are not managed entities: `getCategories` aggregates product count by category and returns a fixed list from `VALID_CATEGORIES` (18 enum values) with zero counts as needed. It caches 60 sec. No category/subcategory CRUD or brand model/path was found in inspected catalog scope.

## Search and suggestions

Search UI: web `SearchResultsPage.tsx` and mobile `SearchScreen.tsx`; clients call `GET /api/products/search` with q/page/limit/sort/price/category/rating. Route stack is `/api/products` mount then `products` router `/search` subrouter then `searchProducts` → domain `SearchService` → Mongo `SearchFallbackService`. An older `backend/src/services/searchService.ts` explicitly returns no hits because Algolia is disabled; it is not the active service imported by the catalog route.

The active fallback escapes query regex, filters lifecycle (`deletedAt:null`, sellable), text index `$text` match plus optional category/price, computes Mongo aggregation score: textScore×10 + prefix×100 + word-prefix×50 + substring×10 + popularity; popularity=(sales×2)+(views×0.2). Sort supports relevance, price, newest, sales; default score desc then newest. Facet returns count and page. Inputs are converted in controller with defaults but page/limit are not clamped or validated before skip/limit. `rating` and `sortOrder` flow into options but fallback implementation does not apply rating and sort order affects only selected sorts; rating sort has no dedicated branch. Search service catches errors and returns an empty result with message rather than propagating a 500, so caller can see “successful” empty results after backend failure. Text index existence was not verified in this sub-audit.

Suggestions call `/api/products/search/suggestions` (also legacy nested path) and query up to 200 sellable docs matching escaped regex over name/description/category/tags. In-memory scoring: prefix +200, word boundary +120, substring +60, category substring +40, each matching tag +30, sales×3, views×0.2; sort score desc then name, limit default 12. Product images normalized and result contains name/category/images/snippet/score. No debounce implementation detail asserted without full UI trace; search screen does use a debounce and recent-search AsyncStorage, per source inspected by the mobile customer reviewer.

No active Algolia indexing is wired in the inspected create/update/delete paths. Semantic search and voice search routes are separate backend/mobile capabilities and require a dedicated trace; do not conflate them with this Mongo fallback.

## Reviews

Review endpoints are mounted at `/api/products/:productId/reviews` in `createApp.ts`. GET is public and validates productId/pagination; POST requires JWT, review auth, valid product ID/body and duplicate check; PUT/DELETE require auth, ownership/admin permission and validation. `Review` model enforces integer rating 1–5, comment max 1000, URL-formatted image strings, unique `(productId,userId)` index and query indexes. Service creates a review after duplicate query (unique index covers race), retrieves paginated newest first, computes count and rating aggregate, rounds average to two decimals, and resolves reviewer name from User. Update/delete check ownership unless admin.

Potential concerns: `ReviewService.getReviewWithUser` performs a user lookup per review (N+1); review productId/userId are strings while other domain refs use ObjectIds; admin status propagation through `requireReviewOwnership` is relied on for `isAdmin`, and this exact middleware was not fully traced here; create does not visibly verify that product exists or that customer purchased it. Web RTKQ has create but not update/delete in the inspected shared API section; mobile API includes create/update/delete, but mobile review screen actions must be checked for actual wiring. Product detail has a visible favorite handler that logs intent; no wishlist persistence/API located in searched paths. Product UI may show fallback rating/count if API data missing (source path reported by web customer audit); treat fallback as presentation placeholder, not review data.

## Media

`MediaImageService` wraps `CloudinaryProvider`, creates micro (16px), thumb (150px), small (300px), medium (600px), large (1200px) and original URLs, plus AVIF/WebP/JPG variants. Metadata records width/height/aspect ratio. Batch uploads are sequential. Normalizer recognizes structured modern data; migrates legacy `{full,thumb}` and URL strings by deriving Cloudinary public ID or remote-importing; on failure it leaves original shape. A suspicious single-`_id` image object is replaced with a sample image/public ID, which risks presenting placeholder media. Cloudinary configuration/secrets are not reported.

Separate PostgreSQL media storage domain exists (`backend/src/domains/media/routes/postgresMediaRoutes.ts`, repository/controller/storage service) and should be reconciled with product image flows before claiming media ownership/migration complete. Product JSON model still embeds image variants. Upload/storage authorization tests exist but were not run.

## API/UI connection index

| Function | Endpoint | Code path |
|---|---|---|
| List/products | `GET /api/products` | `productsApi.ts` / `store/api.ts` → `products.ts` → `getProducts` |
| Categories | `GET /api/products/categories` | clients → `getCategories` |
| Detail | `GET /api/products/:id` | clients → `getProductById` |
| Similar | `GET /api/products/:id/similar` | clients → `getSimilarProducts` |
| Search | `GET /api/products/search` | search UI → `searchProducts` → `SearchService` → `SearchFallbackService` |
| Suggestions | `GET /api/products/search/suggestions` | shared web API; mobile usage through search hooks to verify |
| Reviews | `GET/POST /api/products/:id/reviews`, `PUT/DELETE .../:reviewId` | RTKQ/reviewsApi → mounted reviews router → ReviewService/Review model |
| Admin create | `POST /api/products` multipart | Admin UI → protected router → media upload + Product save |
| Admin update/delete | `PUT/DELETE /api/products/:id` | protected router → controller → Product/cache |

## Findings for flow explorer

- Product catalog, categories and reviews are Mongo-backed; media images usually point to Cloudinary. A PostgreSQL media domain is present but not proven as active product upload authority.
- Search is Mongo fallback, while an older Algolia service is disabled. Search updates do not trigger an external index.
- Product category enum is fixed; no admin taxonomy or brand management discovered.
- Wishlist/favorites appears UI-only in ProductDetailPage.
- Review validation and uniqueness exist; purchase eligibility/product existence checks were not found in inspected handlers.
- Search rating filter, input bounds and sort semantics need verification; search errors can collapse to empty results.
- Image normalization can preserve malformed originals or substitute sample imagery.
- This report only covers listed paths in the companion ledger; further helper/consumer tracing remains required for exhaustive project audit.
