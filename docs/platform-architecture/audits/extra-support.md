# Support request lifecycle audit

Static source inspection only; no API/server/database execution. This bounded review covers the request submission API, web customer/delivery support surfaces, mobile contact/FAQ screen, and admin inbox. It is not a claim that all support-related contact or messaging functionality is covered.

## Actual persisted support request flow

1. `backend/src/createApp.ts` mounts `backend/src/routes/support.ts` at `/api/support` and the admin router at `/api/admin`.
2. Authenticated clients submit `POST /api/support/requests`. The route uses `authenticateToken`; it has no support-specific role guard, so controller accepts any authenticated role.
3. `createSupportRequest` requires a current user `_id`, trims `category` and `message`, checks category non-empty and message length at least 3, and creates a Mongo `SupportRequest` with status `OPEN`. `normalizeRole` records `delivery` and `admin` as such; all other roles become `customer`.
4. Optional subject, phone, and order ID are stored. An invalid non-empty `orderId` does not reject the request; it is silently omitted. Schema validation limits category to 80 chars, subject to 200, message to 4,000 and admin note to 2,000. Schema validation failures are caught by the broad handler and returned as generic HTTP 500 rather than a client validation error.
5. After save, controller calls `logger.opsAlert` with request ID, user ID, role and category, then returns 201 with request ID/status. The full message/contact is not included in the explicit alert payload. The actual ops-alert delivery/retry is outside this trace.

## Admin inbox and status update

- `GET /api/admin/support-requests` is protected by `authenticateToken` plus `requireRole(["admin"])`. It filters recognized statuses OPEN/IN_PROGRESS/RESOLVED; unrecognized status values silently mean no status filter. Pagination defaults to page 1, limit 50; limit is clamped 1–100. Requests are newest first and populate requester name, phone, email and role.
- `POST /api/admin/support-requests/:id/resolve` has the same auth/role guard and `auditLog`. It accepts only IN_PROGRESS or RESOLVED (default RESOLVED), checks Mongo ObjectId syntax, and writes status; a non-empty adminNote is stored. RESOLVED also sets `resolvedAt` and `resolvedBy` from authenticated admin.
- The model defines only OPEN, IN_PROGRESS and RESOLVED. There is no assignment/owner, priority, response thread, reopen endpoint, SLA, or customer-visible list/detail/status endpoint found in this scoped flow.
- Update logic does not enforce transition preconditions: RESOLVED can be set back to IN_PROGRESS, leaving old `resolvedAt`/`resolvedBy`; returning to OPEN is rejected. Empty adminNote cannot clear an existing note. IN_PROGRESS updates do not record which admin took the request. Repeated RESOLVED updates replace the resolution timestamp/actor.
- No explicit requester notification is sent when an admin changes status or note. The only notification-like effect found is opsAlert on creation. The UI shows “we'll get back to you” copy, but no source connection for that reply/notification was found.

## Web surfaces

- Customer form is routed at `/customer-care` (`frontend/src/App.tsx`). It requires client-authenticated state, checks message length ≥3 and optional 10-digit phone, then calls RTK Query `createSupportRequest` with category, subject, message and contactPhone. Name/email entered into the form are concatenated into the message body, rather than stored as separate fields. The API controller does not pass `orderId` from this screen. It redirects on 401 and surfaces other API errors.
- Delivery support is routed at `/delivery/help-center` via `HelpSupportPage`, and the delivery-specific contact route `/delivery/support` uses the general `HelpSupportPage`. “Live chat” routes to the support request form; phone/email launch external handlers. Separate `DeliveryHelpCenterPage` also submits preset issue categories through the same request mutation. The request endpoint therefore handles customer and delivery entries.
- Admin page `/admin/support` is behind web `AuthGate` admin role. It calls list endpoint with limit 100, exposes OPEN/IN_PROGRESS/RESOLVED/ALL filters, and offers Mark In Progress and Resolve. Only the Resolve button prompts for an optional note. It does not implement assignment, response messaging, requester notification, status reopen, or true page navigation through server pagination. It displays populated requester phone but not email in the shown row.
- Web contact methods and marketing copy contain static contact channels and FAQ statements. They are not linked to a support SLA/notification implementation. The dedicated delivery page includes a customer-facing promise of follow-up; that promise is not guaranteed by the persisted flow.

## Mobile surface

`apps/customer-app/src/screens/info/HelpSupportScreen.tsx` is a contact and FAQ screen. Call, WhatsApp and email open system URI handlers; no API mutation is wired from that screen. It has hard-coded contact details, which differ from web support channels in the inspected files. This is a direct-contact path outside the persisted SupportRequest workflow.

## State and data model

`SupportRequest` fields: userId (Mongo ObjectId ref User), requester role, category, optional subject, message, optional contactPhone/orderId, status, resolution timestamp/actor/admin note, timestamps. Indexes exist on userId, status, and `(status, createdAt desc)`. No order ownership check is performed for a provided `orderId`; it is stored if syntactically valid. Since the POST is authenticated but accepts arbitrary valid order IDs, confirm whether the intended business rule requires verifying order ownership/existence.

## Gaps and unresolved verification

- Invalid order IDs are dropped silently; valid foreign order IDs are not checked against requester.
- Oversized fields can become 500 through Mongoose validation; API input constraints/error mapping are inconsistent.
- No assignment or reply/thread lifecycle, customer status lookup, or status-change notification found.
- Status updates can regress resolved requests while retaining resolution metadata; actor attribution is partial.
- Admin list client loads at most 100 rows even though backend supports pagination.
- `opsAlert` transport success, retry behavior and operator routing not verified.
- Mobile hard-coded contacts and web contact details are not unified; verify which are current and approved.
- No support-specific backend test or end-to-end test was found in the searched source paths; no tests were run.
