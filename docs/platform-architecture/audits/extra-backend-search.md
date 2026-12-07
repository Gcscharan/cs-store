# Backend Search, Semantic Ranking, and Personalization Audit

Static source inspection only. No backend, MongoDB, PostgreSQL, Redis, embedding service, or Qdrant instance was run. This report extends `catalog-search.md` and `platform.md`; it focuses on route activation, fallback semantics, ranking, vector synchronization, session memory, and failure behavior. The companion ledger is `extra-backend-search-coverage.json`.

## Active route map

| HTTP route | Mount and handler | Evidence / behavior |
|---|---|---|
| `GET /api/products/search` | `createApp.ts` mounts `/products` → `domains/catalog/routes/products.ts` mounts `/search` → `domains/catalog/routes/search.ts` → `searchProducts` → `domains/search/services/SearchService.search` → `SearchFallbackService` | Public query path. Uses Mongo aggregation `$text` plus substring/prefix/popularity ranking; if aggregate fails, fallback regex query runs. If that fails, `SearchService.search` catches and returns empty results with an error message. |
| `GET /api/products/search/suggestions` | Same product mount → nested search router `/suggestions`; `products.ts` also declares a second suggestions handler after `router.use('/search', searchRoutes)` | Nested route handles the path first for matching GET requests; duplicate route declaration is redundant/unreachable on successful response. `getSearchSuggestions` → `SearchService.suggestions` → `ProductSearchRepository.find`, fetch max 200 then in-memory scoring. |
| `POST /api/search/semantic` | `createApp.ts` dynamically mounts `semanticSearchRoutes` at `/search` only inside `if (enableQueues)` | Rewrites query, invokes hybrid search with exploration/Qdrant enabled and personalization when body has `userId`; session write is fire-and-forget. No route-local auth or body limit validation is visible. |
| `POST /api/search/hybrid` | Same conditional mount | Validates query string only, accepts `limit` from body without an observed cap, invokes default hybrid search, returns latency and results. No route-local auth. |
| `POST /api/search/personalized` | `routes/personalizedSearchRoutes.ts` → `personalizedSearchController` exists, but `rg` found no import/mount in `createApp.ts` or `index.ts` | Not reachable through the observed application router. It requires body `userId`; contextual query code reads last session context. Do not describe as active API without a mount. |

Queue enablement is therefore a search availability switch for `/api/search/semantic` and `/api/search/hybrid`, even though their core ranking does not itself enqueue work. The ordinary product search path is mounted separately and remains independent of this queue condition. The current `createApp.ts` catch logs a broad “Voice AI routes skipped” message if any dynamic import in the group throws, potentially skipping the semantic and experiment mounts together.

## Query search and fallback path

`searchProducts` converts `page` and `limit` using `Number(...) || default`, accepts numeric price/rating values without bounds checks, and passes a `rating` option. `SearchService.search` does not forward `rating` to the fallback service. The fallback service also has no rating filter or rating-specific sort branch. Page and limit are not clamped at this controller/service boundary.

`SearchFallbackService.searchProducts`:

1. Filters `deletedAt:null` and `isSellable != false`.
2. Applies Mongo `$text` search, optional exact category and min/max price.
3. Computes text score, name prefix/word-prefix/substring flags and popularity `(sales×2)+(views×0.2)`.
4. Computes total relevance `textScore×10 + prefix×100 + wordPrefix×50 + substring×10 + popularity`.
5. Sorts relevance/price/newest/sales; rating and `sortOrder` are not fully honored for every sort.
6. Uses `$facet` for total and page data, then normalizes product images.
7. On aggregate error, uses escaped name-regex fallback sorted by sales, views, createdAt.

The regex fallback `countDocuments` query omits the sellable/deleted lifecycle filter used for the result list. Thus fallback `total` can count deleted or unsellable products the list does not return. If the regex fallback itself errors, the caller returns empty products/zero total rather than surfacing an error. A missing Mongo text index appears recoverable through this catch path but would degrade to name-only search; no index deployment/runtime was verified.

Suggestions escape regex input and query name, description, category, or tags for sellable products. They fetch at most 200 rows, score prefix +200, word boundary +120, substring +60, category +40, each matching tag +30, sales×3, views×0.2, and return a caller limit (default 12). The HTTP controller does not parse a limit, so the normal route uses default 12. Empty suggestions return `[]`; errors are converted to HTTP 500 with empty suggestions. The separate catalog-controller helper identified in earlier audits is not the same implementation as this active service path.

## Semantic and hybrid search

`semanticSearchController` applies a first-match deterministic rewrite (e.g. `cold`, `snack`, `rice`, `soap`) and calls `hybridSearch` with `useExploration:true`, `useQdrant:true`, and `usePersonalization:!!userId`. The rewritten query is used for retrieval, but original text is returned. If body has both `userId` and `sessionId`, it stores the original query and result product IDs asynchronously; failure logs but does not fail the request.

`hybridSearch` default weights are semantic 0.35, fuzzy 0.25, popularity 0.20, personalization 0.20. For each request it:

1. Gets an embedding through a process-local cache, otherwise POSTs text to `EMBEDDING_SERVICE_URL` (default `http://localhost:8001`) with a 5-second timeout. Batch embedding timeout is 10 seconds.
2. Searches Qdrant collection `products` for `2×limit` candidates, or scans every active/sellable Mongo product with an embedding and computes cosine similarity if Qdrant errors or the caller disables Qdrant.
3. Reads a cached popularity map (5-minute process-local cache) derived from all ProductClick rows.
4. Optionally loads PostgreSQL product/category preferences, decays score by `exp(-0.02×days)`, normalizes to each user's maximum, and blends product 70% + category 30%.
5. Computes final weighted score, adds randomness for exploration, sorts and slices to limit.

Embedding service `getEmbedding` absorbs network/response errors and returns `null`; hybrid path then falls back to fuzzy-only. Qdrant errors fall back to Mongo semantic scan. Empty semantic candidate lists also fall back to fuzzy-only. Personalization DB errors are swallowed to empty maps; popularity refresh errors preserve stale map. Outer hybrid errors also fall back to fuzzy-only; if fuzzy fallback errors, endpoint returns an empty list. Qdrant fallback Mongo scan loads all embeddings without a limit before in-memory scoring (O(N)).

The fuzzy-only fallback fetches the first `2×limit` active/sellable products without a query match or explicit sort. For each candidate it calls `findBestMatch(normalizedQuery)` over the global correction dictionary and assigns a fuzzy score only if that one returned product ID equals the current candidate; the final set is therefore largely popularity-ranked and can omit the true fuzzy result if it was not in the initial Mongo slice. This is a retrieval quality and availability limitation, not a proven outage.

Potential untrusted input concerns for the unauthenticated semantic/hybrid handlers: `limit` is not bounded, `userId` can be supplied by the caller to request personalization as another identity, and semantic query text is logged. Confirm upstream global rate/body limit and privacy policy for these endpoints; no direct user ownership check was found in the route/controller examined.

## Personalization and session memory reachability

- `personalizedSearchRoutes.ts` is present but appears unmounted. Its contextual-query handler only adds prior query text when a last-clicked product exists; it logs that product as context but does not pass a product identifier into `hybridSearch`.
- The active semantic endpoint writes session search context only when clients provide both IDs; `sessionId` is not validated or tied to authenticated principal in the controller.
- PostgreSQL `search_sessions` has primary key `(user_id,session_id)` and `updated_at` index. Reads require updated within 24h. Upserts clear stale click/query/product context after 24h, and every write runs a global delete of rows older than 24h. This is a write-amplification/serialization concern at scale; no scheduled retention job is needed for rows to be pruned because writes call `prune()`.
- `updateSessionClick` is called from voice controller, not from the standard catalog click route found in this audit; contextual search memory may only receive click state through that voice flow unless other consumers exist.
- Preferences are updated through voice click behavior and persisted in PostgreSQL. Product increment is +0.5 after first score 1; category increment is +0.3 after first 0.5; old rows are deleted at 90 days in each update transaction. Search-session writes themselves do not authenticate identity in their helper; trust is inherited from callers, and the semantic controller shown is unguarded.

## Vector and embedding maintenance

- Query embedding cache: in-memory Map, normalized lowercase/trim key, TTL 24 hours, nominal max 10,000 entries; when full, evicts oldest 10% by timestamp. Cache is process-local, not shared across instances. A cache warmer is called twice consecutively from `index.ts`, with separate non-blocking error handlers, causing duplicated sequential embedding requests during startup.
- Product embedding batch job selects active products without embeddings, creates text from name/description/category, gets batches of 50, writes vectors to Mongo Product. Per-batch failure increments failed count and continues. It is described as manually run/for queue integration; no scheduler/import call found in reviewed source.
- Qdrant collection setup is CLI-only, size 384 (`all-MiniLM-L6-v2`), cosine, `products`, category payload index. It is not called by server startup in the inspected code.
- Qdrant upload job is CLI-only, loads active products with embeddings and upserts batches of 100, reporting failures. No incremental Product create/update/delete consumer was found for `upsertProductVector` / `deleteProductVector`; product controller comments say indexing is disabled. Qdrant may therefore become stale after initial upload.
- Qdrant vector result payload is used directly by hybrid ranking; active/sellable state is not revalidated against Mongo on result retrieval. Stale/deleted points can remain eligible.
- `rankingJob.ts` starts when queue system is enabled and runs immediately + every 10 minutes, aggregating click events from the prior 90 days. Formula: `(ln(clickCount+1) + 0.2×voiceClickCount) × exp(-daysSinceClick/30) + 0.2 if last click <7 days`. It writes a ProductRanking collection. The hybrid search path shown computes its own popularity from raw ProductClick aggregation instead; no consumer of ProductRanking appears in search service. This is likely duplicate/unused ranking output pending full repository caller reconciliation.

## Concrete implementation gaps and verification items

1. Mount or explicitly retire `personalizedSearchRoutes`; do not count it as active merely because the file exists.
2. Confirm semantic/hybrid route authentication, authorization and per-user ownership of `userId`; add a bounded `limit` and request validation if these routes are production reachable.
3. Make the feature gate and startup dependency explicit: queue disabled means semantic routes absent, despite embedding/vector services otherwise configured.
4. Remove duplicate cache warm call and assess its provider cost/startup pressure.
5. Add incremental vector upsert/delete or schedule a documented full reindex; recheck Mongo lifecycle for vector hits.
6. Bound/partition Mongo O(N) semantic fallback and fuzzy fallback candidates; verify fallback does not silently convert infrastructure errors into zero results.
7. Align rating filtering/sorting, fallback lifecycle count, page/limit bounds, and sort behavior in ordinary search.
8. Resolve personalized session write/read identity. Search-session helpers globally prune expired data per write; verify scale, indexes and retention needs.
9. Determine whether the 10-minute ProductRanking collection is consumed at all and which popularity formula is canonical.
10. Query rewrite ordering has generic `drink` before `cold drink`, so `cold drink` matches the generic rule first and never reaches its specific rewrite; reorder rules or add specificity tests if intended.

## Reviewed file inventory

The companion ledger records all reviewed files (including route assembly, catalog search controller/service, semantic/personalized route/controller, fallback/ranking/embedding/vector/session services, queue click processor, data models/migration, and CLI index/upload jobs) and records that runtime activation, production feature values, DB indexes and external service behavior were not verified.
