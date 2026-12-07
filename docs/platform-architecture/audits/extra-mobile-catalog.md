# Mobile customer discovery, product and review audit

Static source inspection; no app/backend runtime was exercised. Scope: mobile home, category/list, search/voice, product detail, reviews, navigation, API clients and limited backend endpoint cross-checks. Companion ledger: `extra-mobile-catalog-coverage.json`. This is a bounded audit; it does not imply all mobile source or all backend domain consumers were reviewed.

## Navigation and entry points

`RootNavigator.tsx` mounts home/category/search/product/review screens through customer navigation stacks; `HomeNavigator.tsx` contains Search, ProductDetail, AllReviews and WriteReview. `CategoriesNavigator.tsx` is a separate category stack. There is no wishlist screen file or wishlist navigator route in the inspected customer navigation. The `screens/wishlist` directory yielded no screen source.

## Home and category discovery

- `HomeScreen.tsx` provides curated home sections and routes to category/product/search surfaces. `CustomerDashboardScreen.tsx` fetches up to 100 products and filters/sorts locally. Dashboard sorting is client-side (price, name, createdAt); category selection uses exact category equality. “Discount” display is derived as `round((mrp-price)/mrp*100)` when `mrp>price`. Add-to-cart dispatches local Redux update/toast then posts to cart API; catch logs failure and displays toast but does not roll back optimistic local item. Duplicate taps are suppressed per product for 500ms.
- `CategoriesScreen.tsx` receives `preselect`, fetches category API but renders `CURATED_CATEGORIES` instead of the returned list. `MASTER_CATEGORIES` adds price-based/category filters. Price type produces `{price: targetPrice}`, but `productsApi.getProducts` only forwards minPrice/maxPrice/category/search/sort/featured, so this `price` value is dropped. Search text is only local-filtered after 2 chars against already returned results; API params include search but server-side behavior is not proven for this screen. Category query uses `limit:50` with no pagination UI. Rating filter is held in FilterState but is not sent in this getProducts request. Sorting inputs may be held by FilterBottomSheet but the shown list query only serializes `sort` if supplied in query object (and `queryParams` does not provide that); verify whether sort controls affect results.
- `ProductsListScreen.tsx` issues `getProducts` with category/min/max/sort but does not send the selected rating. It requests default page 1; no page increment/infinite pagination. Card displays price and a deterministic “N bought” number derived from product ID hash (5–24), not actual purchase data. Add-to-cart optimistically mutates Redux and shows success toast before API; catch is empty, leaving local item and toast intact on server rejection.

## Search and voice

`SearchScreen.tsx` loads 40 products and categories alongside lazy `GET /products/search`. Text input debounces 300ms; API request receives q and filters. Recent search history is stored under `recent_searches`, deduplicates by exact string, prepends and retains 10 entries. Storage read uses `JSON.parse` without corruption catch. While fetching it may display previous response results, then local fallback name-contains search over the first 40 products, sorted with prefix matches first and capped at 12. Local fallback only matches product name (not category/tags). Query parameter `initialQuery` supports voice search. Search API error is surfaced as `error` in component, but local fallback may mask an empty/failed backend result.

Voice intent parsing/correction/voice-to-cart utilities are wired in SearchScreen. High-confidence resolved product matches can be added to cart; uncertain matches open a confirmation panel. Search failures fall back to text results. Filtering/sorting voice intents set structured filter state. Voice audio/provider capability depends on hook/device permissions and is not runtime verified.

## Product detail

`ProductDetailScreen.tsx` fetches product by ID, reviews (default page 1, limit 10) and similar products (limit 6). Invalid/missing ID renders an error; product query failure offers refetch. Product image variants and optional video are normalized into a carousel. Discount is derived from MRP and price. Product-page rating is computed from the currently fetched review page (`reviewsData.reviews`) rather than the API aggregate/total, so it can disagree with actual overall rating. Quantity starts at 1; decrement floors at 1 and increment caps at product.stock; add-to-cart checks missing/out-of-stock before local optimistic update then API sync. On stock rejection, if `availableStock` exists it clamps quantity but does not undo the previously dispatched cart addition. “Notify Me” only shows a toast; it does not register a notification/subscription. Urgency “bought” count is deterministic hash, not a sales statistic.

## Reviews

Mobile `reviewsApi.ts` uses GET/POST/PUT/DELETE `/products/:productId/reviews`; mutations invalidate Reviews cache. Detail shows first five loaded reviews and routes “See all” to AllReviews. `AllReviewsScreen.tsx` requests 15 per page and appends pages; only loads more without a rating filter. Rating filtering is client-side across already fetched items, so filtered result does not retrieve all matching pages. Own-review edit/delete controls compare review `userId` to active user's `_id`; delete confirms, invokes API and removes local item. `WriteReviewScreen.tsx` requires rating>0 and trimmed comment length≥10 (backend model/route minimum must be compared), supports up to five images, requests media permission, sends base64 to hard-coded Cloudinary upload route using stored access token, and submits image URL(s) with review mutation. Failed upload/submission gets an alert. Add/update are separate API mutations. Backend review rules/ownership are separately documented in `catalog-search.md`; purchase eligibility was not found in that scoped backend trace.

## Wishlist/restock and unsupported UI claims

No mobile wishlist endpoint/client/screen was found in the inspected app. `offlineQueue.ts` comment lists wishlist as a “safe action”, but no corresponding enqueue caller/consumer was confirmed. Product detail’s out-of-stock “Notify Me” button only emits a toast. Backend `notificationService.ts` explicitly leaves wishlist/restock notification tracking as TODO. Treat wishlist and restock alert as missing, not implemented.

## API chain summary

| Surface | Mobile client | Backend evidence | Notes |
|---|---|---|---|
| Products | `productsApi.getProducts` → GET `/products` | Catalog products route/controller | Client forwards page/limit/category/search/sort/minPrice/maxPrice/featured; no `price` or `rating` in this API type. |
| Categories | `getCategories` → GET `/products/categories` | Catalog product controller | Screen uses curated category config instead of returned names. |
| Detail/similar | GET `/products/:id`, GET `/products/:id/similar` | Catalog controller | Similar query is lazy and bounded to six by client. |
| Search | GET `/products/search` | Search controller → active fallback service; older Algolia stub exists | Client’s local fallback may conceal remote error/empty state. |
| Reviews | GET/POST/PUT/DELETE `/products/:id/reviews` | Reviews routes/service/model | Backend ownership/duplicate checks; exact end-to-end purchase gate unresolved. |
| Add to cart | `cartApi` mutation | Cart API domain | Screen local optimistic update is not consistently rolled back. |
| Restock | Toast only | Notification TODO | No registration persists. |

## Evidence-based gaps and verification tasks

1. Wire/deliberately reject category price filter (`price` is dropped by `productsApi`) and rating filters in list/category screens.
2. Add pagination or state explicit first-page limits for product listing, category and local search.
3. Roll back optimistic cart mutations on API error or refetch authoritative cart; current ProductsList catch is empty.
4. Use review aggregate/total from server rather than average of the first 10 items on detail.
5. Confirm review text boundary and purchase eligibility across client and backend.
6. Implement restock subscription or remove the notify promise; wishlist is absent despite offlineQueue comment.
7. Guard recent-search JSON parse and define storage error behavior.
8. Confirm exact search FilterBottomSheet rating/sort parameters are applied in backend search route; the mobile list API does not propagate rating.

## Exclusions

Generated build output, node_modules, assets/media, tests and third-party sources were excluded. The ledger lists every scoped file read for this sub-audit; unlisted app paths remain pending and are not silently considered reviewed.
