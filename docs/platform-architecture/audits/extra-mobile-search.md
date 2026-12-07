# Mobile search, suggestions, filters, and voice audit

Static source inspection only; no app or backend runtime was started. This report covers mobile search surface behavior and its direct API/backend search paths. It does not claim every voice-learning helper or search feature has been activated.

## Screen entry and search inputs

`apps/customer-app/src/screens/search/SearchScreen.tsx` initializes `searchQuery` from route param `initialQuery`, initially empty `debouncedQuery`, filter defaults (price 0–50,000; no category/rating; relevance descending), and local `previousProducts`. On mount it loads local recent searches. If `initialQuery` is set, an effect copies it into both query states and `lastQueryRef` so voice/search navigation starts immediately.

Normal text entry waits **300ms** after the trimmed query changes, unless it matches `lastQueryRef`. Empty trimmed input clears debounced query and last query. Each debounced query/filter state change calls the lazy search RTK Query endpoint and adds that query to recent history. There is no explicit page increment or infinite-scroll callback in this screen; it requests the endpoint defaults (page 1, limit 12).

## Instant results, full results, and failure behavior

The screen separately requests `GET /products?limit=40` for local filtering and categories for the filter sheet. Before a debounced server response, it filters only those first 40 products by case-insensitive **name substring**, sorts prefix matches first, and shows at most 12. It does not locally apply category/price/rating filters. While `isFetching` and prior products exist, it keeps showing `previousProducts`; otherwise, when API results do not correspond to the current query, local results fill the gap. Thus stale prior-query results can remain visible during fetch/filter changes, with a loader label.

Backend `GET /api/products/search` parses `q`, page, limit, sort, min/max price, category, and rating, then calls `SearchService`. The active service uses `SearchFallbackService` (Mongo aggregation and regex fallback), not Algolia. It filters deleted/unsellable items, then optional category and price. Relevance scoring is textScore×10 + prefix×100 + word-prefix×50 + substring×10 + popularity; popularity is sales×2 + views×0.2. Supported active sort branches are relevance, price, newest, and sales; `rating` falls through to score/createdAt default. Search aggregation failure invokes simple regex-by-name fallback, which ignores category/price/sort and has a `countDocuments` query that omits the sellable/deleted filter used for product fetch. If even that fails, `SearchService` catches and returns empty products/total with an internal-error message; the HTTP response remains successful, so RTK Query `error` is not necessarily set and the UI can show “No products found” instead of “Search failed.”

The backend controller returns `{data,total,page,limit,...}`. `axiosBaseQuery` returns `result.data` unchanged, and the mobile search endpoint has no `transformResponse`. The shared type allows optional `data` or `products`, but `SearchScreen` reads only `searchResults.products`; therefore the current backend response shape is not consumed as results. The screen falls back to the local first 40 products instead. Voice-to-cart lookup also reads only `response.products`, so server results may resolve as empty. This is a confirmed client/server response-shape defect in the inspected source.

## Filters, categories, sorting, and pagination

The filter sheet exposes five price ranges, category pills supplied by product categories endpoint, minimum rating values 1–4, and sort choices relevance, price ascending/descending, newest, and rating. State updates trigger another search. `handleFilterChange` emits `filter_applied` or `sort_changed` analytics events. Active filter chips support removal and clearing. Sort activation and filter activation are handled in separate branches; selecting sort updates filter state and closes the sheet. No explicit pagination UI/handler is present in `SearchScreen.tsx`.

Confirmed gaps: the mobile API includes `rating` in query params, but `SearchService.search()` does not pass `options.rating` to `SearchFallbackService`; fallback service does not implement a rating filter. Rating sorting is offered in UI but falls through to default score sort. The backend response shape mismatch described above can prevent normal and voice searches from consuming server results. The component’s “suggestions” behavior is local only; no call to `/products/search/suggestions` is present in `SearchScreen.tsx` or `productsApi.ts`. Search endpoint inputs are numerically converted in controller but page/limit/sort values are not fully constrained in the reviewed code.

## Recent history

`SearchScreen.tsx` defines its own recent-search helpers using `utils/storage`: key `recent_searches`, exact-case dedupe, newest first, limit 10; each API search effect appends the debounced query, and Clear removes the key. A separate `apps/customer-app/src/utils/recentSearches.ts` exports AsyncStorage helpers with case-insensitive dedupe and limit 5 plus caught storage/JSON errors. The search screen does not import that utility. The inline JSON parse is uncaught, so malformed stored history can reject the mount-time promise. Both helpers use the same key but have different policies; `utils/storage` should be verified as the same underlying storage provider and redundant code reconciled.

## Voice search and voice-to-cart path

Search screen uses `useVoiceSearch(handleVoiceResult)` and a microphone button. `useVoiceSearch` calls native Expo speech recognition, then POST `/voice/correct` with raw transcript, optional Redux user ID, and request ID. It sets a 1.5s request timeout header and asks RTK for zero retries; the custom Axios base query’s independent retry policy does not retry ordinary POST requests (it retries safe GETs, and only mutations carrying `Idempotency-Key`). On backend correction failure, the hook uses local `voiceCorrection` with threshold 0.6, then intent parser `buildSearchQuery`; if local correction also fails, it keeps raw transcript. User-provided transcript and ID are sent to the backend; controller can cache by request ID in Redis and optionally use experiment threshold when userId is provided. Voice endpoints are mounted only inside `if (enableQueues)` in `backend/src/createApp.ts`; if queues are disabled, mobile correction falls back locally.

Voice handler parses search/filter/add-to-cart/follow-up intent. For cart intents it calls the same product search endpoint for each item with limit 1; errors are caught as no match. High-confidence resolved items are immediately added to Redux cart; low-confidence or large orders show a confirmation sheet. Filter intent extracts price/sort hints and applies them. Search suggestions, per-product click tracking, popularity query, and learning-sync hooks are declared in `voiceApi.ts`, but no usage of `useTrackClickMutation`, `useGetPopularProductsQuery`, or `useSyncUserDataMutation` was found under mobile source. Therefore those endpoints/services should not be presented as active from the mobile search screen alone.

### Voice and search failure paths

- Microphone permission/native speech errors are represented in `VoiceListeningModal`; exact platform behavior depends on Expo/native services and was not runtime tested.
- Correction service timeout/network failure falls back to local dictionary correction; local exception falls back to original transcript.
- Voice cart search errors become empty matches; handler then either shows no exact matches and runs text search or makes no explicit follow-up error distinction.
- Backend correction and semantic search routes are conditionally mounted when queues are enabled.
- Search backend empty-error result can look like a legitimate empty catalog result.
- Search screen logs raw speech-related debug details and voice cart product details to console in development/source; production log policy should be checked.

## Source references reviewed

- `apps/customer-app/src/screens/search/SearchScreen.tsx` — query debounce, instant local list, history, filters, voice handlers and UI.
- `apps/customer-app/src/api/productsApi.ts` — listing and search API parameter mapping.
- `apps/customer-app/src/api/voiceApi.ts` — correction, tracking, popularity, sync endpoint declarations.
- `apps/customer-app/src/api/axiosBaseQuery.ts` — raw response passthrough, timeout handling and retry conditions.
- `apps/customer-app/src/utils/recentSearches.ts` — second unused history policy.
- `apps/customer-app/src/hooks/useVoiceSearch.ts` — speech lifecycle, correction fallback and timeout behavior.
- `apps/customer-app/src/utils/voiceCorrection.ts`, `voiceIntentParser.ts`, `voiceToCartEngine.ts` — local correction, intent and cart resolution.
- `backend/src/domains/catalog/controllers/searchController.ts` — query parsing/response mapping.
- `backend/src/domains/search/services/SearchService.ts` — active search orchestration and suggestion implementation.
- `backend/src/services/searchFallbackService.ts` — Mongo score/sorts and regex fallback.
- `backend/src/domains/catalog/routes/products.ts`, `backend/src/domains/catalog/routes/search.ts`, `backend/src/createApp.ts` — route mounts and conditional voice/search activation.
- `backend/src/routes/voiceCorrectionRoutes.ts`, `backend/src/controllers/voiceCorrectionController.ts` — voice correction endpoint.

## Remaining verification questions

1. Is `utils/storage` backed by AsyncStorage and can corrupt recent-history JSON be recovered safely?
2. Should search suggestions endpoint be called from mobile typing, or are local 40-product name matches intentionally the complete UX?
3. What is the intended semantics for rating filter and rating sort, and should `rating` be passed/applied server-side?
4. Which queue deployment flag controls voice correction and semantic routes in all environments?
5. Are click tracking, popularity ranking and user learning sync intentionally unused, or merely disconnected from mobile?
6. Does production error/log configuration suppress raw voice transcript and item payloads?
