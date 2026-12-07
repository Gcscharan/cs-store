# Web admin catalog and inventory audit

Static source inspection of the web admin catalog UI and its directly connected product routes; no API calls or database writes were run. This is a bounded slice, not a complete inventory audit.

## Entry and list flow

- `frontend/src/App.tsx:571-584` mounts `/admin/products` and `/admin/products/new` behind `AuthGate requireAuth requiredRole="admin"`.
- `AdminProductsPage.tsx:72-88` performs a second client check for `isAdmin || role==='admin'`, then fetches `GET ${API_BASE_URL}/api/admin/products` with bearer access token. On 401/403 it removes `localStorage.auth` and navigates to login; other HTTP errors become a page error. Data expects `{products}`.
- Backend `createApp.ts:284` mounts admin routes under `/api/admin`; `routes/admin.ts:196-202` protects `GET /products` with JWT + admin role and calls `getAdminProducts` in `adminController.ts`.
- Search and category filtering on this page are local over the fetched product set. Search checks name, description and category; category choices derive from the response. No server-side pagination/filter is sent from this list view.

## Create and image flow

- `ProductCreatePage.tsx:19-25` redirects unauthenticated users (the route guard adds the admin-role check). It requires weight in the form even though the catalog controller treats it as optional.
- Form submit collects name, description, category, price, stock, MRP, weight and tags. `FileUploadSimple.tsx` accepts any browser `image/*` MIME and caps selection at 5 but does not enforce the text-described 5MB cap or image standards in code. It uploads files as multipart `images` inside RTK Query `POST /api/products`; `frontend/src/store/api.ts:677-684` declares this endpoint and invalidates the Product tag.
- `backend/src/domains/catalog/routes/products.ts:40-46` protects POST `/api/products`, uses in-memory Multer and calls `createProduct`. Controller requires name/price/category/stock, requires at least one nonempty file with JPEG/PNG/WebP/AVIF MIME, parses finite numeric values, rejects pricePerUnit greater than base price, uploads image buffers through MediaImageService/Cloudinary, creates Mongo Product, attempts translation non-blockingly, invalidates product cache and returns normalized images. Multer here has no explicit file count/size limits in the route.
- The add form therefore reaches a different media path than the edit modal: add uploads files with the product mutation; edit uses the other FileUpload component described below.

## Edit and delete flow

- Edit modal in `AdminProductsPage.tsx` copies product fields into local state, normalizes legacy string image arrays to `{full,thumb}` pairs, calls RTK Query `PUT /api/products/:id`, then refetches the admin list. Numeric values are submitted from the form; error handling is a generic alert.
- `productController.updateProduct` validates ObjectId, updates only currently sellable/non-deleted products, runs Mongoose validators, attempts translation when name/description changed, invalidates cache; search indexing is explicitly disabled. Numeric conversion is conditional on truthiness, so zero-valued updates skip conversion (often already numeric, but string `"0"` also remains a string and relies on model casting).
- Delete calls `DELETE /api/admin/products/:id` and asks for browser confirmation. This mounts `routes/admin.ts` deletion handler, which delegates to the same soft-delete controller (`isSellable:false`, `isActive:false`, `deletedAt:now`) through `deleteProduct`; it is not hard deletion. No restore action appears in this UI slice. Cache invalidation occurs; indexing is disabled.

## Image edit upload path

`components/FileUpload.tsx` validates JPEG/WebP, ≤500KB, near-square dimensions, minimum 600px and maximum input 4000px; it converts each file to base64 and sends JSON `{image:data:...}` to `/api/uploads/cloudinary`. The active route at `createApp.ts:292` mounts `/api/uploads`; `domains/uploads/routes/uploads.ts:16-23` protects `/cloudinary` with auth and Multer `upload.single('image')`, while the controller also explicitly supports `req.body.image` legacy base64 input. It then calls `validateAndProcessProductImage` and MediaImageService. This edit path does not directly enforce admin role (only authenticated user); uploads are not themselves product mutation. Uploads are done in parallel; a failed Promise rejects the batch and no partial successful results are added to edit state, although earlier remote uploads may already exist.

## Bulk CSV upload

- List UI parses CSV client-side with a small quote toggle parser. It requires name/price/category/stock headers, validates a preview of at most 200 data rows, displays first five rows and blocks submit when any preview validation errors exist.
- Submit reparses the entire file, silently skips rows missing name/price/category, then posts `POST /api/admin/products/bulk` with JWT. Backend requires a nonempty array with ≤200 elements, per-item checks name/price/category, creates each product sequentially with no image, captures per-row errors (returns at most 10), and responds `{created,failed,errors}`. It does not wrap the batch in a transaction. After success UI refetches list.
- Client preview loop only checks through line index 200 (up to 200 rows), but submit constructs all rows; if >200 valid rows are in the file, the server rejects the request. Preview parsing requires `stock` header, while server required-field check omits stock (defaults to zero). Client uses `data.created || products.length`, which treats a legitimate zero-created response as all products created. This UI reports aggregate counts but does not display backend row-level errors after success.
- CSV parser splits physical lines and toggles on every quote; quoted embedded newlines/escaped quote pairs are not handled. This is a custom parser, not full RFC CSV handling.

## Other admin product actions

- `routes/admin.ts` also exposes JSON product create/update for mobile clients, a PATCH status update, publish endpoint that sets `status=published,isActive=true,isSellable=true`, and `GET /products/:id/versions` stub returning empty `{versions:[],total:0}`. These are distinct from web's catalog multipart create and PUT edit endpoints.
- No category/brand CRUD UI or inventory adjustment/reconciliation workflow was located in the inspected web admin catalog files. Product list stock field is displayed/edited directly; inventory reservation/stock adjustment services are separate backend domains and are not wired by this screen audit.
- A presigned upload mutation is declared in `store/api.ts` (`POST /products/upload-url`) but this web screen path does not call it; active route/consumer mapping for that endpoint remains unresolved.

## Confirmed gaps and questions

1. Product create has no server Multer file-size/count limit on the catalog route; compare with the separate upload route's 10MB raw cap and stricter image processing standard.
2. Edit image flow allows any authenticated role at upload endpoint, while product mutation itself requires admin.
3. Bulk upload allows partial row success without transaction/rollback; UI drops backend row errors on success and can misreport zero creates.
4. Preview vs upload parse different row ranges and stock rules; large files fail after preview.
5. Version history endpoint is an explicit empty stub; UI version-history functionality is not connected in this slice.
6. Product update/delete searches only sellable products; soft-deleted items have no visible restore path.
7. Confirm canonical route/media implementation, whether product create should require a media image, CSV limits, and stock-adjustment policy.

## Reviewed source ledger

- `frontend/src/App.tsx` lines 571-584
- `frontend/src/pages/AdminProductsPage.tsx` lines 20-~710 (route guard, list, edit/delete, CSV bulk flow)
- `frontend/src/pages/Admin/ProductCreatePage.tsx` lines 1-~300 (form submit)
- `frontend/src/components/FileUpload.tsx` lines 1-~260 (edit image upload)
- `frontend/src/components/FileUploadSimple.tsx` lines 1-~180 (create file selection)
- `frontend/src/store/api.ts` lines 670-700 (product mutations)
- `backend/src/createApp.ts` lines 180-215, 284-293
- `backend/src/routes/admin.ts` lines 196-207, 220-354, 356-399
- `backend/src/domains/catalog/routes/products.ts` lines 1-49
- `backend/src/domains/catalog/controllers/productController.ts` lines 281-~590
- `backend/src/domains/uploads/routes/uploads.ts` lines 1-~150
- `backend/src/domains/uploads/controllers/uploadController.ts` lines 1-~100

This report does not claim runtime verification, exhaustive route-to-button mapping, or review of every inventory model/service.
