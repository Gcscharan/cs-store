# Additional web search and discovery audit

Static source inspection only; no runtime API/database call was made. This is a scoped review of the browser search surfaces and their direct backend handlers, not a claim that every search-related file or feature flag was inspected.

## Active web search entry points

- The active global search UI is rendered by `frontend/src/components/Layout.tsx`. It updates Redux UI `searchQuery`, debounces the suggestion query by 300ms, requests suggestions while the trimmed debounced value is nonempty, and submits to `/search?q=<encoded query>` on Enter or button click. Empty submission emits a toast. The suggestion menu appears for any nonempty input, and selecting a suggestion navigates to `/product/:id`.
- `frontend/src/pages/SearchResultsPage.tsx` reads `?q=` (or route param), queries page 1/12 initially, displays loading/error/empty states, and includes sort and page controls.
- `frontend/src/components/TopNav.tsx` has a separate search handler that only logs the query; no import/use of `TopNav` was found under `frontend/src`. Treat as unused/legacy UI, not the active search path.

## Critical client/server response contract mismatch

`backend/src/domains/catalog/controllers/searchController.ts` responds with `{ data: result.products, total, page, limit, message, query }`. `frontend/src/store/api.ts` returns `res.data` unchanged from its custom RTK Query `queryFn`. `SearchResultsPage.tsx` then reads `data?.products`, so the active response's product array is under `data`, not `products`; on that contract, the page reports the total but renders zero products. No `publicApi` response interceptor unwraps this response. This is a concrete source-level integration defect; it needs runtime confirmation against the deployed route, but the reviewed route is mounted directly.

The empty-query backend branch likewise returns `data: []`, consistent with that server-side schema but not the page's declared `products` shape.

## Sort, filters and pagination

- The search results sort controls change local `sortBy` and `sortOrder` and reset page, but the hook arguments include only `{q,page,limit}`. Therefore the selected order is never transmitted; sorting appears cosmetic in this page.
- Backend supports query keys `sortBy`, `sortOrder`, `minPrice`, `maxPrice`, `category`, and `rating`. SearchResultsPage exposes no category, price, or rating controls in the reviewed component.
- SearchService forwards q/page/limit/category/minPrice/maxPrice/sortBy/sortOrder into SearchFallbackService but drops `rating`; the controller accepts and passes `rating`, yet it has no effect in the active search pipeline.
- SearchResultsPage computes `totalPages` and Previous/Next controls are implemented. Numbered buttons always show pages 1–5, so users beyond page 5 rely on Next/Previous rather than direct nearby page numbers. No maximum page bound is enforced in the search controller/fallback. `limit` is not clamped here.
- Fallback aggregation escapes query text and limits results by page/limit. If aggregation errors, regex fallback matches product name only and its total count query does not repeat the sellable/deleted lifecycle predicate, so count can disagree with visible products. The fallback also ignores category, price, rating, and requested sort semantics.

## Suggestions and ranking

`SearchService.suggestions` trims/escapes the query, searches up to 200 sellable products across name/description/category/tags, then scores and returns at most 12 results. Score: name prefix +200, word boundary +120, substring +60, category match +40, each matching tag +30, sales×3, views×0.2. Image normalization is applied; snippet is the first 120 description characters. There is no per-request limit from the web client. The active Layout's 300ms debounce reduces request frequency, but there is no explicit minimum query length beyond nonempty.

Search results fallback ranking differs: text score×10 + prefix×100 + word-prefix×50 + substring×10 + popularity `(sales×2)+(views×0.2)`. On caught errors it returns an empty product list as a normal service result, which controller reports as HTTP success; the UI cannot distinguish no matches from this caught failure.

## Semantic and voice search boundary

Backend `/api/search/semantic` and `/api/search/hybrid` routes, plus `/api/voice/*` correction/popular/click/sync routes, are conditionally mounted only when `enableQueues` is true in `createApp.ts`. The web client code search found no consumers of these routes from frontend source. The standard web SearchResultsPage uses `/api/products/search`, i.e. Mongo text/fallback search, not semantic/hybrid search. Qdrant/semantic endpoint availability and fallback behavior remain deployment/config verification items.

## Route wiring

`createApp.ts` mounts product routes at `/api/products`. The products router mounts `/search` before product ID routes and its nested router serves `/` and `/suggestions`, yielding `/api/products/search` and `/api/products/search/suggestions`. It then declares another `router.get('/search/suggestions', getSearchSuggestions)` after the nested router; based on Express mount ordering, the nested `/suggestions` handler responds first, making the duplicate direct route likely unreachable. Verify route behavior if the nested handler calls next or errors.

## Source ledger

Manually inspected direct paths are listed in `extra-web-search-coverage.json`. Not included: full feature-flag audit, every backend semantic/vector worker, every product discovery surface, runtime query execution, and source files already covered by adjacent catalog/admin reports unless needed for this connection trace.

## Findings for architecture explorer

- Map the active browser search bar → 300ms debounce → suggestions endpoint → product detail navigation separately from submit → search results route → search API.
- Mark active result rendering as a confirmed schema mismatch (`data` vs `products`) and sort controls as disconnected from query args.
- Record `rating` as accepted by controller but dropped by service, and fallback search semantics as weaker than primary aggregation.
- Mark semantic/hybrid/voice routes as backend-only in the audited web client and conditionally mounted on queue enablement.
- Treat `TopNav` search logger and duplicate suggestion route as likely legacy/unreachable pending full call-site/runtime verification.
