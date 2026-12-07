# Mobile catalog, product details, reviews and wishlist audit

Static source inspection of mobile implementation and relevant backend route contracts; no app runtime or API calls were executed. This report expands mobile catalog/product/review behavior and explicitly records absent wishlist behavior in inspected app source.

## Catalog and category entry

`ProductsListScreen` uses `useGetProductsQuery` with category/minPrice/maxPrice/sort, `useGetCategoriesQuery` for filter options, and `FilterBottomSheet`. It does not pass page or limit so mobile endpoint defaults to page 1/limit 12. The list has pull-to-refresh but no pagination/load-more. It declares `isError` but the rendered list path does not display a specific error or empty state in the reviewed return block. Each row links to `ProductDetail` by `_id`; the card displays a deterministic “N bought” badge derived from a hash of product ID (5–24), not an observed sales value. Add-to-cart optimistically dispatches local `addItem`, shows toast, then calls API; on API error it swallows the error and does not roll back local cart or toast.

The category screen uses curated local category data rather than API category results. `MASTER_CATEGORIES` can map a category to either a product category or a price bucket. For price buckets it returns `{price: targetPrice,...}`; however `productsApi.getProducts` only forwards page, limit, category, search, sort, minPrice, maxPrice and featured, so `price` is dropped. The category screen spreads `FilterState` fields into the endpoint, but `productsApi` does not forward `rating`, `sortBy` or `sortOrder` under those names (it forwards only `sort`). Thus some visible filter/sort state may not affect backend results. `matchesCategoryFilter` and local query transformations require separate caller verification; no ranking or client filtering should be inferred from these names alone. Category screen keeps prior product results during fetch, which avoids flicker but can leave stale products visible while new filter results load.

Sources: `apps/customer-app/src/screens/products/ProductsListScreen.tsx:58-149`, `CategoriesScreen.tsx:153-220`, `constants/categoriesConfig.ts`, `api/productsApi.ts:10-65`.

## Product detail

The route accepts `productId` or legacy `id`. `getProductById` loads the item; missing ID, loading, error-with-retry, and not-found have separate UI branches. It separately fetches reviews with default page/limit and lazily requests six similar items. Media array maps image variants/URLs and appends a video if present; carousel selection drives which video plays. Several `console.log` calls emit media arrays and scroll values in production source.

Displayed discount percentage is `round((mrp-price)/mrp*100)` only when `mrp>price`; savings is also computed. The “FREE Delivery” badge compares the *unit product price* to `BusinessRules.FREE_DELIVERY_THRESHOLD`, rather than the order/cart subtotal; source inspection cannot prove whether the badge intends product-level messaging. Low-stock message appears at stock 1–10. A “Only N bought” urgency count is deterministic hash output, not sales telemetry. “Visit the Store” navigates to Home and is not a brand storefront; the actual brand name is not shown in this button. Share uses a hard-coded general app URL.

Add-to-cart checks `product.stock === 0`, performs optimistic local Redux insert and toast, then posts `{productId, quantity}`. It does not guard negative/noninteger quantities locally in this handler (quantity UI constraints should be checked separately). On server stock error it may lower local quantity and shows alert, but local optimistic cart entry is not explicitly rolled back here. Similar product `ProductCard` callback only updates local Redux and toast; this path does not call the cart API, so it may not synchronize server state.

Source: `ProductDetailScreen.tsx:95-188,190-231,235-309,420-455,509-575`.

## Reviews

`reviewsApi` provides GET `/products/:id/reviews` (default page 1, limit 10), POST, PUT and DELETE endpoints; all mutations invalidate the shared `Reviews` RTK Query tag. Backend review routes exist at `backend/src/routes/reviews.ts` and were mounted in the catalog route family in prior source audit. Server validation/ownership/index rules belong to that backend audit; mobile's UI checks are not a substitute.

Product detail computes its displayed average from the returned `reviews` array (first page only), not the API `averageRating`; it shows no star/aggregate if that page is empty. It shows up to five comments and a See All link only if more than five were returned. Rating row navigation to AllReviews appears only when at least one review exists; “No reviews yet” branch has no write-review CTA in the detail section.

AllReviews requests 15 per page, accumulates page results, supports star filtering locally and paginates only when the rating filter is All. It labels own reviews by comparing `review.userId` to Redux `user._id`; role/account schema compatibility should be checked because auth shapes may expose a different ID property. Own reviews expose edit/delete; delete asks for confirmation, calls DELETE, then removes from local list. Edit navigates to WriteReview with `_id`, rating and comment but omits existing image URLs from the passed object, despite `WriteReviewScreen` accepting them.

WriteReview limits images to 5, requests media permission, selects square image at quality 0.7 with base64, and uploads directly to `${BASE_URL}/uploads/cloudinary` using accessToken stored under `accessToken`. It expects response `data.full`; upload API/provider behavior and file-size constraints must be reconciled with backend. Client requires a rating and comment length ≥10 before submit. It supports POST/PUT and shows server message on error. Server may enforce different maximum comment length/rating values; backend is authoritative.

Sources: `api/reviewsApi.ts:28-83`; `screens/reviews/AllReviewsScreen.tsx:109-180,190-244`; `WriteReviewScreen.tsx:39-144,161-200`; `ProductDetailScreen.tsx:179-188,238-241,425-436,509-575`.

## Wishlist and brand findings

No mobile wishlist screen, navigation registration, wishlist API module, wishlist query/mutation, or product-detail favorite action was found under `apps/customer-app/src/screens`, `navigation`, `api`, or `store` in the searched source. There is an offline queue comment naming “wishlist” among safe actions, but no corresponding implementation surfaced in the inspected mobile app. Mark wishlist as **not mapped/likely missing in this mobile app**, not as a confirmed global product gap until backend/web consumers and all source paths are reconciled. No brand listing/detail endpoint or brand navigation was found in these mobile API/screen paths. Product detail's “Visit the Store” link goes to Home, so it is not evidence of a brand feature.

## Confirmed or likely gaps

- Product cards and detail screens show fabricated deterministic purchase urgency rather than server sales values.
- Category price shortcut parameter is dropped by `productsApi`; visible filters include fields the API mapper does not send.
- Product-list and home/category add-to-cart handlers swallow API failures and preserve optimistic local changes.
- Similar-product add updates only local Redux in this detail screen path.
- Detail rating average is computed from first-page reviews rather than backend aggregate.
- Detail has no CTA to write the first review when none exist.
- Edit-review navigation drops existing image list.
- Wishlist and brand flows are absent from inspected mobile implementation; offline queue comment is insufficient evidence of feature implementation.
- Several raw `console.log` statements in product detail emit media/scroll data.

## Reviewed paths

See `extra-mobile-products-coverage.json`. Scope covers product list/category/detail, API modules, review list/write screens, navigation registrations, and a workspace grep for wishlist/favorite references. This is not a full mobile repository audit and not runtime verified.
