# Mobile voice search, voice cart, learning and suggestions audit

**Audit mode:** static source inspection only; no speech-recognition hardware/API, backend server, database or network calls were executed. This is a bounded feature audit, not repository-wide completeness.

## Entry points and main execution path

`apps/customer-app/src/screens/search/SearchScreen.tsx` owns voice state and uses `useVoiceSearch(handleVoiceResult)`. The microphone action opens `VoiceListeningModal`, asks `expo-speech-recognition` for permission, configures `en-IN`, partial results and continuous recognition, and calls the native speech module. Background/inactive app state aborts active recognition. Permission denial presents an alert; network and native recognition failures map to UI messages. `no-speech` and `aborted` are silently ignored.

The speech hook (`apps/customer-app/src/hooks/useVoiceSearch.ts`) processes *each* native result event, including interim results, by POSTing `/voice/correct` with raw text, optional Redux user ID and a request ID formed as `${userId||'anon'}:${raw}:${Date.now()}`. If backend correction fails, it falls back to a local Levenshtein/phonetic/substr correction against the mobile SearchScreen catalog dictionary. Then it passes corrected text through `buildSearchQuery` and updates partial/final transcript state. Finalized text is sent to the SearchScreen handler. There is an apparent timer contradiction: the module comment says the silence stop is disabled for debugging, while a 5-second timeout remains armed and calls `stop()` plus schedules a nested 300ms auto-submit from `finalTextRef`; partial and final events rearm it. Since each interim text correction is async, slower out-of-order responses may also race with newer transcripts; no cancellation/version guard was found in this path.

Backend correction path: `createApp.ts` mounts `/api/voice/correct` only inside `if (enableQueues)` alongside the other voice routers. `backend/src/index.ts` builds and refreshes a full active-product dictionary at startup/every five minutes in that queue-enabled initialization block. The controller validates a string query, obtains an A/B threshold (`0.6` default) when a user ID is supplied, invokes backend correction, and optionally caches by supplied request ID for five minutes in Redis. Cache failure logs and continues. Mobile's generated request ID includes current time, so identical interim transcripts normally have distinct cache keys and do not coalesce.

The local fallback uses the mobile catalog's first 40 products (`SearchScreen.tsx`); the hook still fetches limit 100 but its dynamic dictionary effect is commented out. `SearchScreen` rebuilds its dictionary from the 40-product result only if empty or older than five minutes. The backend builds from all active products, creating potential differences in local fallback coverage and ranking.

## Intent parser and voice-to-cart

`apps/customer-app/src/utils/voiceToCartEngine.ts` splits utterances by whitespace-delimited `and` or commas, extracts a leading digit or a word quantity from one through ten (also `a`/`an`), and canonicalizes each product name through the hardcoded dictionary in `voiceIntentParser.ts`. Intent detection is narrower than quantity extraction: it flags ADD_TO_CART for a leading digit, `and`, comma, or `add|get|buy|order|take`; filter phrases have limited signals (`under|below|less than|cheaper|budget`); other single-item phrases become SEARCH.

Consequences observed from the implementation:

- “one milk” parses quantity 1 but is classified SEARCH (no add signal). “add one milk” classifies ADD_TO_CART.
- A single “2 milk” utterance is ADD_TO_CART and confidence high, but `needsConfirmation` is false unless it has more than three items or any quantity over 10. The top product result is used without a confidence threshold or ambiguity choice.
- The quantity regex accepts zero and has no upper bound; a number such as “0 milk” or an extremely large count can be dispatched to cart state. Confirmation threshold is only `>10`.
- “and” splitting can split natural utterances without validating each fragment; quantity words and product dictionary coverage are English-centric.
- A FILTER intent result is set by `detectIntent` for “under 50”, but `processVoiceInput` only supplies `searchQuery` for SEARCH. `SearchScreen` applies filter hints from the original text and sets search query to `result.searchQuery || text`; the amount/price phrase may remain in the query.
- `extractVoiceFilters` handles numeric and a finite set of spoken number words; it has no validation for negative or currency decimals. It maps price/sort hints, but does not validate them against available product range.

For ADD_TO_CART, SearchScreen calls lazy search sequentially for each parsed item with `{q:item.name, limit:1}`, takes `response.products[0]`, and builds a `ResolvedItem`. If all or some products resolve, it adds each resolved item to Redux cart via `addToCart`; unresolved entries are silently omitted if another item resolved. No stock/availability revalidation is evident in this local voice path, and product matching is not presented for user selection. It falls back to standard search only if *zero* items resolve.

The confirmation modal path is triggered by `needsConfirmation` (over three items or quantity >10, or low confidence); it displays resolved items and can confirm/edit. The “smart suggestions” helper `generateSuggestions()` exists but no caller was found in SearchScreen. `resolveItems` selects the first API result and does not use that helper.

`VoiceContextMemory` stores last parsed items/action in process memory for two minutes and is not persisted per user. SearchScreen updates it for every intent, not just cart-add. `handleFollowUp` recognizes `add one|two|three|N more`, `more`, and `same`, then returns prior items with quantity set to the additional quantity. SearchScreen resolves and adds these directly without checking that previous intent was ADD_TO_CART, so a recent ordinary search may become a cart add after “same” or “more”. It replaces quantities rather than incrementing; context is not cleared after use.

## Local learning and correction modules

`voiceCorrection.ts` implements a mobile dynamic dictionary with product names, tokens and categories; matching uses Levenshtein (0.5), substring (0.3), Soundex bonus (0.2), and product-type bonus (0.1), accepting score ≥ threshold. This weighted sum can exceed 1. A/B variables in the local function are placeholders; experiment config is commented/TODO. SearchScreen builds dictionary from only the first 40 fetched products. The Search hook's own limit-100 dictionary wiring is commented as deprecated.

`voiceLearningEngine.ts` implements AsyncStorage persistence for corrections, click histories and rankings; two-observation correction promotion; confidence/quality scoring; popularity decay; local ranking; backend sync methods; and context helpers. Its API calls use raw `fetch` with `BASE_URL`. However, repository search found no app call to `learningEngine.initialize`, `saveCorrection`, `trackProductClick`, or its sync methods. The local voice correction path can read a learned correction dynamically if one has been loaded, but the reviewed mobile flow does not initialize/load this engine. `voiceApi.ts` exposes RTK Query endpoints for `saveCorrection`, `getCorrection`, click tracking, popular products and sync, but no mobile screen/hook caller was found for these endpoints; only `/voice/correct` is actively called by the voice hook.

Backend voice learning routes are also queue-gated with `enableQueues`; writes use rate limiters and enqueue corrections/clicks/sync work, with fallback buffer behavior. `/voice/correction` GET prioritizes user then global learned corrections, and `/voice/popular` retrieves popular product data. Because the mobile UI does not call those read/write endpoints in the traced path, backend learning data is not shown to feed actual SearchScreen correction/ranking. Confirm direct callers in any non-app package before treating these paths as active mobile learning.

`voiceSearchOptimizer.ts` provides an in-memory index, candidate ranking and popularity boost, but no call site in app source was found; current search display uses API results plus simple local substring filtering while fetching. It should be labeled unused/unconnected until an active caller is identified.

## Recent searches and recommendations

SearchScreen persists recent search strings via shared `storage` under `recent_searches`, max 10, newest first, case-sensitive duplicate removal, and adds on debounced search trigger. It loads them once on mount and supports clear/tap-to-search. A separate `utils/recentSearches.ts` uses AsyncStorage under the same key and caps at 5 with case-insensitive dedupe; no caller was found in app code. Both may not share the same underlying storage backend; this is duplicated behavior requiring reconciliation.

`OrderSuccessScreen.tsx` labels a generic `useGetProductsQuery` result as “People also bought”; the reviewed source does not filter recommendations by purchased products/order or customer preference. This is a generic product list, not evidence of a recommendation algorithm.

## Relevant API/route map

| Behavior | Mobile caller | Backend route / server path | Finding |
|---|---|---|---|
| Correct transcript | `useVoiceSearch` → `useCorrectVoiceQueryMutation` | `POST /api/voice/correct` → `voiceCorrectionController` → backend correction engine | Active; route only mounted with `enableQueues` |
| Persist learned correction | `voiceLearningEngine` raw fetch / `voiceApi.saveCorrection` | `POST /api/voice/correction` → queue | No call from audited UI flow |
| Read learned correction | `voiceApi.getCorrection` | `GET /api/voice/correction` | No audited UI caller |
| Track product click | learning engine raw fetch / `voiceApi.trackClick` | `POST /api/voice/click` → queue | Product press only navigates; no click tracking caller found |
| Popular products | `voiceApi.getPopularProducts` | `GET /api/voice/popular` | No audited UI caller |
| Sync user learning | learning engine raw fetch / `voiceApi.syncUserData` | `POST /api/voice/sync` → queue | No engine initialization/caller found |
| Semantic/hybrid search | No mobile call found | `POST /api/search/semantic`, `/hybrid` | Routes queue-gated; standard product search is used by voice-to-cart resolution |
| Product text search | `useLazySearchProductsQuery` | catalog `/api/products/search` route | Active for result listing and product resolution |

## Reviewed source paths

`apps/customer-app/src/hooks/useVoiceSearch.ts`; `apps/customer-app/src/screens/search/SearchScreen.tsx`; `apps/customer-app/src/components/VoiceListeningModal.tsx`; `apps/customer-app/src/components/VoiceCartConfirmation.tsx`; `apps/customer-app/src/utils/voiceIntentParser.ts`; `voiceToCartEngine.ts`; `voiceCorrection.ts`; `voiceLearningEngine.ts`; `voiceSearchOptimizer.ts`; `recentSearches.ts`; `apps/customer-app/src/api/voiceApi.ts`; `productsApi.ts`; `storage.ts`; `store/slices/cartSlice.ts`; `backend/src/createApp.ts`; `backend/src/index.ts`; `backend/src/routes/voiceRoutes.ts`; `voiceCorrectionRoutes.ts`; `semanticSearchRoutes.ts`; `voiceMetricsLog.ts`; `backend/src/controllers/voiceController.ts`; `voiceCorrectionController.ts`; `backend/src/services/voiceCorrectionService.ts`; `backend/src/utils/voiceCorrectionBackend.ts`.

## Status and follow-up

- Native speech capture and transcript correction: **Source connected, not runtime verified**.
- Voice cart parser/resolver: **Partially implemented**; quantities, ambiguity, unavailable products and partial resolution need product decisions and server validation.
- Local correction dictionary: **Partially implemented**; catalog subset and server/client algorithms differ.
- User learning, click popularity and optimizer: **Present but no active mobile caller found; Requires verification / likely unconnected**.
- Search history: **Implemented twice with differing limits/storage behavior**.
- Recommendations: **Generic product list in audited success screen; personalized/“also bought” behavior unverified**.

No product/app source was changed. This report is an additional focused audit and does not claim every backend voice/experiment/queue implementation or non-mobile caller was exhaustively reconciled.
