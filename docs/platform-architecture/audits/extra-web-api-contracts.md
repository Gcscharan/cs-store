# Web RTK Query API contract audit

Static source trace of `frontend/src/store/api.ts` against route mounting, backend router declarations and selected controller response shapes. This maps the shared web API module (45 endpoint definitions counted in the existing web audit) and flags contracts verified by source. It is not runtime verification; no HTTP requests or tests were run.

## Base request behavior

`api.ts` uses a custom Axios base query for ordinary endpoints. Axios interceptors attach auth and handle refresh; RTK Query receives `{data: response.data}` or `{error:{status,data}}`. The module disables refetch-on-focus/reconnect, keeps unused results for 60s and declares broad tag types. Product/search endpoints use `publicApi` directly; it uses the same runtime API origin and no credentials. `toApiUrl` adds `/api` when passed route-relative paths.

## Endpoint groups and backend contract

| Web endpoint(s) | Backend route / response evidence | Contract result |
|---|---|---|
| Login, signup, refresh, logout | `/api/auth/{login,signup,refresh,logout}` in identity auth router | Paths/methods match. Logout is authenticated; refresh is public. Axios interceptor is documented as refresh owner, so RTK `refreshToken` hook is not the refresh path used by normal requests. |
| Profile read/update/delete | `/api/auth/me`; `/api/user/profile`; `/api/user/delete-account` | Paths match. `getProfile` unwraps `response.user` when present; `/auth/me` returns user envelope. `updateProfile` sends arbitrary object but backend controller persists only `name`, `phone`, `email`; extra fields (e.g. avatar) are discarded. Delete route is the user-router cleanup path, not the separate auth delete endpoint. |
| Product list/detail/similar/categories | Public `/api/products`, `/:id`, `/:id/similar`, `/categories` | Route/method match. List mapper expects `{products:[...]}` and normalizes `_id` to `id`; detail mapping spreads the full response and derives id. Similar returns `{products,total,message}`. Category endpoint returns the categories wrapper. |
| Search and suggestions | `/api/products/search` and `/api/products/search/suggestions` from mounted catalog routers | Paths match. Search backend returns `{data:[...],total,page,limit,...}` and `searchProducts` passes it unchanged. The web search page reads `data.products`, so results can appear empty despite returned `data` array. Suggestion hook unwraps `suggestions` correctly. `rating` is parsed by controller but dropped in SearchService; some sort/filter parameters do not affect backend result. |
| Product reviews | `/api/products/:productId/reviews` mounted before products router | Read transforms outer `{success,data}` to `data`; create posts rating/comment and invalidates Review and Product tags. Web list response shape is compatible with backend. No update/delete endpoint exists in this shared API module. |
| Cart get/add/update/remove/clear | Authenticated customer `/api/cart`, POST/PUT `/`, DELETE `/:productId`, DELETE `/clear` | Methods/paths are explicitly supported by compatibility routes. API accepts arbitrary payloads; backend `POST /` dispatches add only when `body.productId` is present, otherwise treats it as get; updates call controller. All cart mutations invalidate Cart tag. |
| Orders get/create | Authenticated `GET/POST /api/orders` | Paths/methods match; GET returns the owner’s orders and POST enters checkout controller. Create invalidates Cart/Order/Notification tags. The shared API has no cancel/detail/tracking endpoint despite backend routes existing; pages use other clients or local fetches. |
| Address get/create/update/delete/default | Authenticated `/api/user/addresses` and `/:addressId/default` | Paths/methods match. `getAddresses` coerces response to `{addresses: response.addresses||[], defaultAddressId:...}` and emits full address response JSON to console (PII/location logging risk). Address mutations invalidate Address. |
| Delivery quote | Authenticated `POST /api/delivery-fee/quote` | Request `{addressId,orderAmount}` and transform `response.data` match controller contract. Quote controller enforces address ownership, nonnegative amount and saved coordinates through fee service. It does not itself enforce delivery serviceability. |
| Legacy pincode check | Public `GET /api/pincode/check/:pincode` | Route matches, rate-limited in router. Other pincode validation routes exist but are not represented here. |
| Notifications legacy/v2/count/read/delete/read-all | Authenticated `/api/notifications`, `/v2`, `/unread/count`, `/:id/read`, `/:id`, `/read-all` | Paths/methods match. V2 contract supports cursor/limit/category. Optimistic mutations update legacy and cached v2 lists plus unread count; they do not invalidate/refetch Notification list tags, relying on local patches. Delete controller decrements unread cache on server and client optimistically decrements when the cached V2 item is unread. |
| Notification preferences | Authenticated `/api/user/notification-preferences` | Path matches; client wraps body as `{preferences}` as expected by backend. Invalidates broad User tag. |
| Presigned upload URL | Client `POST /api/products/upload-url` | No matching route found in mounted catalog/admin/upload routers. Treat as broken/unmapped unless a separate proxy route is added. Product editor has other upload mechanisms; this hook’s reachability is not established. |
| Product create/update/delete | `POST/PUT /api/products`, `DELETE /api/admin/products/:id` | Create/update paths map to admin-protected catalog routes; delete maps to `/api/admin/products/:id` on admin router. **Create sends ordinary JSON**, while the active catalog create handler uses `multer.array("images")` and reads multipart files; callers that only use this hook cannot upload product images. Update sends JSON and matches admin route. All mutations invalidate Product tag broadly. |
| Delivery profile | `GET /api/delivery/profile` | Authenticated delivery route exists and requires delivery role. |
| Support submit/inbox/resolve | `POST /api/support/requests`; `GET /api/admin/support-requests`; `POST /api/admin/support-requests/:id/resolve` | Paths, methods, status query and `{status,adminNote}` body match. Server caps list limit at 100 (client default 50). Create request has no SupportRequest invalidation; admin resolve invalidates that tag. Admin APIs enforce admin role. |

## Cross-cutting cache and error observations

- Broad invalidation (e.g. every Product) is correct but can refetch unrelated product screens. `getCart` provides only one broad tag; no entity-level cart invalidation exists.
- `getOrders` and `createOrder` use only broad Order tag; no per-order cache tags in this API module.
- Notification mutations use manual optimistic patches and invalidate only unread-count tag. A cached legacy/V2 response with different query args may not be patched if not enumerated by the helper; mutation success relies on those patches rather than normal tag refetch.
- Error normalization for most `publicApi` queryFn endpoints preserves HTTP status/data, but ordinary Axios base query network errors return string status `FETCH_ERROR`. Consumers must handle two response shapes.
- Development debug logs in address transform include the entire address payload, including phone and precise coordinates.
- No runtime verification was done; matching route source does not establish production feature/flag activation.

## Priority confirmed issues

1. Web search page expects `products` while API response carries `data` array (request succeeds with a shape the page does not consume).
2. `POST /api/products/upload-url` has no matching mounted route found.
3. Product create hook sends JSON to a handler that parses multipart images; image upload contract requires a different consumer/path.
4. Address response transform logs private address details to console.
5. Profile update accepts arbitrary input in client but backend service writes only name/phone/email.
6. Search rating is accepted by controller but not applied in the active service; sort semantics also vary by selected backend implementation.

## Reviewed source paths

- `frontend/src/store/api.ts`
- `frontend/src/config/runtime.ts`
- `frontend/src/config/publicApi.ts`
- `backend/src/createApp.ts`
- `backend/src/domains/identity/routes/auth.ts`
- `backend/src/domains/identity/routes/user.ts`
- `backend/src/domains/identity/controllers/userController.ts`
- `backend/src/domains/catalog/routes/products.ts`
- `backend/src/domains/catalog/routes/search.ts`
- `backend/src/domains/catalog/controllers/productController.ts`
- `backend/src/domains/catalog/controllers/searchController.ts`
- `backend/src/routes/cart.ts`
- `backend/src/domains/cart/controllers/CartController.ts`
- `backend/src/routes/orders.ts`
- `backend/src/routes/deliveryFee.ts`
- `backend/src/controllers/deliveryQuoteController.ts`
- `backend/src/routes/pincodeRoutes.ts`
- `backend/src/routes/reviews.ts`
- `backend/src/domains/communication/routes/notifications.ts`
- `backend/src/domains/communication/controllers/notificationController.ts`
- `backend/src/routes/admin.ts`
- `backend/src/controllers/supportRequestController.ts`
- `backend/src/domains/invoice/routes/invoice.routes.ts`

Coverage is a bounded endpoint-contract slice; it does not enumerate all per-page direct Axios/fetch calls or every admin route.
