# Reviews and ratings audit

Static source inspection only; no live API/database calls. Scope: mounted product-review routes, review authorization/validation/service/model/database initialization, and actual browser/mobile review consumers. This is a bounded subsystem audit, not runtime verification.

## Mounted endpoints and execution

`backend/src/createApp.ts` mounts `backend/src/routes/reviews.ts` at `/api/products/:productId/reviews` with `mergeParams`:

| Method/path | Auth/validation | Result |
|---|---|---|
| `GET /api/products/:productId/reviews?page&limit` | Public; product ID nonempty string, pagination validator | `{success:true,data:{reviews,pagination,stats}}`; newest first |
| `POST /api/products/:productId/reviews` | JWT → review auth → product ID → body validation → duplicate-review lookup | 201 review; duplicate 409 |
| `PUT /api/products/:productId/reviews/:reviewId` | JWT → review auth → product ID → ObjectId review ID → update-body validation → owner/admin check | Updates only rating/comment/images; 404/403/400 errors |
| `DELETE /api/products/:productId/reviews/:reviewId` | JWT → review auth → IDs → owner/admin delete check | Permanently deletes review; 404/403 errors |
| `GET /api/products/:productId/reviews/stats` | Public; product ID nonempty string | Aggregate statistics |
| `GET /api/products/:productId/reviews/:reviewId` | Public; product ID and ObjectId review ID | Review and user display data |

Create requires an integer rating in [1,5]. Comment is optional and max 1,000 characters; images are optional URL strings, max 10. Update requires at least one field and applies the same individual constraints. Backend accepts up to 10 URLs, while the mobile composer blocks selection after 5 images. Image picking requires media-library permission, crops square, encodes base64, and uploads to `/uploads/cloudinary`; a successful response's `full` URL is added to the review payload.

## Persistence and business logic

`Review` is a Mongo model. `productId` and `userId` are trimmed strings, not ObjectId refs. Rating is required integer 1–5; comment max 1,000; image entries are URL validated; timestamps are enabled. A unique compound `{productId,userId}` index enforces one review per user/product, with additional product, user, createdAt and product+createdAt indexes. Database startup imports `initializeReviewsDatabase()` from `backend/src/config/database.ts` and explicitly creates/verifies these indexes when that initialization path is used.

The service does a pre-insert duplicate lookup and translates Mongo duplicate-key race failures to a duplicate-review error. The unique index protects concurrent duplicate creates. It does not check that the product exists, that the caller bought the product, or that the product is delivered. Any authenticated account may submit a review for any nonempty product ID. This is a confirmed missing verification in the reviewed create path, regardless of whether verified-purchase reviews are a product requirement.

List queries filter solely by exact productId, sort `createdAt:-1`, paginate using `(page-1)*limit`, count documents, then fetch each reviewer's name with an individual User query. This is an N+1 read pattern. Stats run a separate aggregation, average rating is rounded to 2 decimals, counts are grouped in application memory, and empty products return zero average/count/breakdown. Product aggregates are not updated or cached by this service.

Owner/admin protection is checked in middleware and again in service for updates/deletes. Admin means `req.user.role.toLowerCase() === 'admin'`; review middleware relies on the authentication middleware's database-backed user role. Delete is hard delete. Product ID validator checks only non-empty text; unlike reviewId, it does not require ObjectId syntax. This may be intentional for product IDs stored as strings, but invalid/nonexistent product IDs can still return an empty list or accept orphan review records.

## Client connections and confirmed contract issues

- **Web:** `frontend/src/pages/ProductDetailPage.tsx` calls `getProductReviews`, maps `reviewsData.reviews`, `r.user.name`, and `reviewsData.stats`. The submit control posts `{productId,rating,comment}` when authenticated; 401 opens login UI, duplicate 409 is shown as “Already reviewed.” The web RTK Query endpoint unwraps outer `data`; its list/stat shape matches the backend response. It exposes get/create only in the reviewed shared API definition, no update/delete endpoint there.
- **Mobile:** `apps/customer-app/src/api/reviewsApi.ts` calls the same route for list/create/update/delete. The list response type expects `{reviews,total,averageRating,ratingBreakdown}`, while backend returns `{reviews,pagination,stats}`. `AllReviewsScreen.tsx` reads `data.total`, `data.averageRating`, and `data.ratingBreakdown`, so total falls back to only loaded rows, average is recomputed from loaded rows, and rating breakdown defaults to zeros. This breaks accurate counts/aggregate bars when more than one page exists. Also backend review objects contain `user:{_id,name}`, while mobile `Review`/screen reads `userName`; displayed names therefore fall back to “Customer.” This is a concrete backend/mobile response-shape mismatch.
- Mobile `AllReviewsScreen` requests 15 per page, accumulates page results, filters the currently accumulated rows locally, and only permits load-more when no rating filter is active. It shows edit/delete actions for own reviews based on `item.userId === auth.user._id`; backend ownership remains authoritative.
- `WriteReviewScreen` requires rating and at least 10 trimmed comment characters, stricter than backend which permits an omitted or empty comment. It asks before discarding edits, limits images to 5 and uploads image separately. This is a client UX rule, not a backend invariant.
- Product detail mobile displays average from currently loaded returned reviews (and count of loaded rows), not backend `stats`; it only shows first five and navigates to all-reviews screen. The API returns default 10 unless caller passes another limit.

## Failure and security behavior

- Invalid create/update body receives 400 validation response; duplicate review receives 409; unauthenticated mutation receives 401; nonowner mutation receives 403; missing review returns 404.
- Read errors return 500; details are included only in development.
- Duplicate race is protected by the unique index after middleware precheck.
- `checkDuplicateReview` 409 response includes `existingReviewId`, productId, and userId. The userId is the caller's own ID, but the API exposes record ID unnecessarily to duplicate submit callers.
- Authenticated mutation routes do not visibly rate-limit review creation in this router. General API limits may still apply through global middleware; exact effective limit depends on createApp middleware mounting/config.
- No proof-of-purchase, order ownership, delivered-state guard, review moderation, abuse/reporting, or review-image ownership validation was found in this path. Treat those as missing controls only if required by approved policy.

## Known gaps / verification tasks

1. Align mobile response interface and component reads to nested `pagination.totalItems` and `stats.averageRating/ratingBreakdown`; align reviewer name to `user.name`.
2. Decide whether review creation requires a completed purchase and enforce against authoritative order state if required.
3. Decide whether empty comments are valid; mobile requires 10 chars but server permits none.
4. Reconcile image cap (mobile 5; backend 10) and validate that uploaded URLs belong to the authenticated user/purpose.
5. Verify database startup always invokes review index setup in all deployment modes; migration failure blocks initialization path if enabled.
6. Consider batched user lookup/aggregation to avoid N+1 list queries.
7. Confirm whether rating averages shown by product catalog are sourced from review aggregate, legacy Product rating fields, or UI fallbacks; web product page contains fallback `4.5 / 128` when product values absent.
8. No runtime or concurrency test was run. Unique index behavior is source evidence only.

## Reviewed source files

The companion `extra-reviews-coverage.json` lists files and review depth. Main paths: `backend/src/createApp.ts`, `backend/src/routes/reviews.ts`, `backend/src/middleware/reviewAuth.ts`, `backend/src/middleware/reviewValidation.ts`, `backend/src/services/reviewService.ts`, `backend/src/models/Review.ts`, `backend/src/types/reviews.ts`, `backend/src/config/database.ts`, `backend/src/scripts/initializeReviewsDatabase.ts`, `frontend/src/pages/ProductDetailPage.tsx`, `frontend/src/store/api.ts`, `apps/customer-app/src/api/reviewsApi.ts`, `apps/customer-app/src/screens/reviews/AllReviewsScreen.tsx`, `apps/customer-app/src/screens/reviews/WriteReviewScreen.tsx`, `apps/customer-app/src/screens/products/ProductDetailScreen.tsx`.
