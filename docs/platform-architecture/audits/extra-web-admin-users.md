# Web admin user, customer, and delivery partner audit

Static source review only; no API or runtime execution. This scope covers the web user list, delivery partner list/KYC review and their mounted backend routes. It does not claim complete admin authorization coverage.

## User management

- Web route `/admin/users` is lazy-loaded and wrapped in `AuthGate` with required role `admin` (`frontend/src/App.tsx:587-592`). `AdminUsersPage` independently redirects unauthenticated/non-admin users and calls `GET /admin/users` with the Redux bearer access token (`frontend/src/pages/AdminUsersPage.tsx:46-59,61-99`).
- `GET /api/admin/users` requires `authenticateToken` and `requireRole(['admin'])`. `getUsers` repeats the role check, clamps page to at least 1 and limit to 1–100 (default 50), optionally filters `role`, selects name/email/phone/role/createdAt/status, sorts newest first, and returns `{users,pagination}` (`backend/src/routes/admin.ts:174`; `backend/src/controllers/adminController.ts:624-673`).
- The web client sends no page/limit and ignores `pagination`, so it only sees the first 50 users. Search and role filtering are client-side on that page. The page excludes `role==='delivery'` because a separate screen is used. Its stats count only loaded non-delivery rows; delivery count is hard-coded to zero.
- The TypeScript `User` interface expects `isAdmin`, `lastLogin`, and `addresses`, which the API does not select/return. The table renders last login as “Never” and displays status as “Active” unconditionally, even though API returns `status`. This can misrepresent suspended/deleted accounts.
- Delete asks for confirmation then sends `DELETE /admin/users/:id` (`AdminUsersPage.tsx:155-198`). The route is admin-authenticated and audit-logged; it invokes `UserAccountService.deleteAccount` (`admin.ts:175-189`). Despite the route/UI saying deleted, the service runs a Mongo transaction that removes carts, anonymizes order user/name/phone fields, preserves payment records, removes OTPs/notifications and marks the user `isDeleted=true`, `deletedAt`, `status='suspended'`; it does not physically delete the user. The service response claims all personal data removed although additional retained user/payment fields may remain; full erasure semantics require verification. No guard against deleting the current/last admin is visible in this route/service slice.

## Delivery partner list and actions

- Web route `/admin/delivery-boys` is wrapped by `AuthGate` admin (`App.tsx:651-656`). `AdminDeliveryBoysPage` calls `GET /admin/delivery-boys-list` with bearer token but does not pass paging/filter query and does not use response pagination (`AdminDeliveryBoysPage.tsx:80-119`). Backend defaults to page 1, 50 rows, capped 100. Search/status filter are client-side; more than 50 partners are omitted.
- `GET /api/admin/delivery-boys-list` and alias `/delivery-boys` require admin authentication/role and reuse `getAdminDeliveryBoys` (`routes/admin.ts:453-472`). It queries DeliveryBoy records by `isActive` status filter, populates `userId` fields, falls back to batch matching User by phone, and filters orphan DeliveryBoy records with no matched User. The response includes rider availability, earnings, completed count, current location, KYC documents and pagination. Current load is recalculated from qualifying Orders, including cancelled statuses in the inspected set; verify intended load semantics. KYC assets are signed as authenticated Cloudinary URLs with fallback to stored URL.
- Approve sends `PUT /admin/delivery-boys/:userId/approve`; backend requires admin, loads a User and checks role delivery, sets `user.status='active'` and saves first, then finds DeliveryBoy by `userId` or phone and sets active/available. These writes are not in a transaction. If profile lookup fails, API returns 404 after User is already active. Approval does not check KYC state in the inspected handler. This creates a partial-state and policy risk.
- Suspend sends `PUT /admin/delivery-boys/:userId/suspend` with a generic reason. Backend requires admin, suspends User first, then if a DeliveryBoy profile exists, marks it inactive/offline and saves. There is no transaction or active-order/route reconciliation in this handler. If profile is absent, suspension still returns success. UI confirmation is present, but the reason is fixed rather than collected.
- The page's approval modal duplicates the action confirmation; list rows expose approve for pending and suspended users and suspend for active users. Errors are shown via toast; list reload runs after mutation. No explicit disabled/busy guard is applied for approve/suspend, so repeated clicks can issue duplicate requests.

## KYC review

- The web modal displays submitted time, status, rejection reason and document links/images. Verify requires no extra input; reject requires a nonempty trimmed reason (`AdminDeliveryBoysPage.tsx:205-241,605-719`). It posts `decision` and optional `rejectionReason` to `/admin/delivery-boys/:deliveryBoyId/kyc/review`.
- The mounted route requires `authenticateToken`, admin role and `auditLog` before `reviewKyc` (`routes/admin.ts:485-492`). Handler only permits `VERIFIED` or `REJECTED`; rejection requires a reason; it loads DeliveryBoy by ID, updates status/review timestamp/reviewer ID/reason and saves (`deliveryKycController.ts:217-260`). No explicit transition guard prevents re-review or review of an empty-document profile. KYC verification does not activate/suspend the User or rider; those are separate endpoints.
- Delivery partner list uses User ID for approve/suspend and DeliveryBoy ID for KYC. UI response normalization exposes both IDs, but the distinction is a common integration hazard.
- The admin KYC list response includes precise current GPS coordinates alongside user contact details. This is admin-guarded but broadens what every list consumer receives; consider whether the list needs location data or should request it only on detail.

## Roles and permission boundaries

- Frontend route guard is a UX gate; server middleware is the enforcement boundary. The inspected routes above have admin auth/role middleware and controllers repeat it for list/approve/suspend. KYC relies on mounted middleware (controller itself reads `req.user` but does not repeat the role check).
- `/admin/users/:id/make-delivery` also requires admin role and calls `makeDeliveryBoy`; handler changes User role/status then creates DeliveryBoy separately, without a transaction in the inspected path (`routes/admin.ts:192-196`, `adminController.ts:1415+`). Treat this as another dual-record consistency point.
- Delivery and User are separate Mongo records; `userId` and phone fallback are both used to associate them. Role/status and rider active/availability values can diverge across non-transactional writes.

## Unresolved verification

1. Confirm whether User deletion must physically delete, anonymize, or soft-delete every account type; define retained finance/legal data and prevent self/last-admin deletion if required.
2. Confirm KYC verification is a prerequisite for active rider approval and whether reviewers may re-review verified/rejected records.
3. Confirm suspension should unassign active work, revoke sessions, and block online/location APIs immediately.
4. Reconcile the duplicated User/DeliveryBoy status transition atomically and define repair behavior for missing counterpart records.
5. Add paging controls or explicitly limit the admin UI to a paged first-50 view; verify current-load status set excludes cancelled work.
6. Restrict KYC document/location fields to detail views and audit the client-visible signed URL lifetime/access policy.

## Reviewed files

- `frontend/src/App.tsx`
- `frontend/src/pages/AdminUsersPage.tsx`
- `frontend/src/pages/AdminDeliveryBoysPage.tsx`
- `backend/src/routes/admin.ts`
- `backend/src/controllers/adminController.ts`
- `backend/src/controllers/deliveryKycController.ts`
- `backend/src/domains/user/services/UserAccountService.ts`
