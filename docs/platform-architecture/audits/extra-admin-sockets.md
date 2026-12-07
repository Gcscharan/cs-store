# Admin Socket.IO and live event audit

Static source inspection only; no server or browser event session was run. This scope covers admin room authorization, web/mobile client subscriptions, event producers, reconnect behavior and observable gaps.

## Server connection and room authorization

`backend/src/index.ts:288-327` creates Socket.IO with production CORS origins from `FRONTEND_URL` and `CORS_ORIGIN` (local origins in non-production). Handshake auth is optional: absent/malformed tokens or user lookup errors call `next()` and allow a socket connection. Middleware verifies JWT and populates `socket.data.userId/role` from Mongo `User` when possible, but room handlers do their own checks.

`backend/src/index.ts:423-475` accepts `join_room` for `admin_room` only after extracting a token from event payload, handshake auth or authorization header, verifying JWT, extracting `userId`, then loading Mongo User and requiring role `admin`. The claimed `userId`/`userRole` payload fields are not trusted for authorization. Denials log and return without an acknowledgment/error event; clients cannot directly distinguish a rejected join from a successful join based on a join response.

Other `join_room` room names are denied except `delivery:{userId}`; the delivery branch repeats token and role validation and requires the room ID to equal JWT subject (`index.ts:477-532`). Customer order rooms use a separate ownership-checked `join_order_room` handler (`index.ts:545+`).

Potential security/consistency issue: admin room authorization checks role but the inspected Mongo projection selects only `role`; no deleted/suspended/active status check is visible here. The ordinary HTTP auth middleware uses PostgreSQL identity lookup and denies suspended/deleted identities, while this Socket.IO handler uses Mongo User. Verify account revocation and identity-store synchronization before treating socket authorization as equivalent to API auth. No active `join_room` rate counter was found in `index.ts`; `backend/src/domains/delivery/__tests__/joinRoomRateLimiter.test.ts` tests a copied in-memory algorithm, not the production handler.

## Web admin consumers

### Order list and details

`frontend/src/hooks/useOrderWebSocket.ts:32-115` is the socket currently used by `AdminOrdersPage.tsx:210-215` and `AdminOrderDetailsPage.tsx:143-148`. It gates on enabled/admin role, reads `accessToken` directly from `localStorage`, connects with websocket+polling transports and 5 reconnection attempts, then emits `join_room` on each connect. It listens for `order:status:changed` and passes the event to the page callback. In verbose mode it puts the Socket object on `window` and logs all event payloads with `onAny`; avoid enabling verbose mode in production if payloads may include customer/order details.

`AdminOrdersPage` applies status changes to its own React state and shows a toast. It does not use the separate RTK Query cache updating logic in `useAdminSocket`. Initial/explicit reloads call `fetchOrders`; reconnect has no full REST refresh in this hook. Once its five connection attempts are exhausted, no explicit polling fallback is in this hook. `AdminOrderDetailsPage` also uses this hook, so admin orders list and detail can each create their own connection.

### Route map live driver location

`frontend/src/hooks/useAdminLiveTracking.ts:63-130` opens another Socket.IO connection when enabled (route details have a selected delivery partner), with websocket+polling and 10 reconnection attempts. On every connect it requests `admin_room`, listens to `driver:location:update`, filters driver and route IDs client side, records receive time and updates live location. Cleanup removes listener and disconnects. Route detail fetch includes a seed location; a manual Refresh button re-fetches route detail. There is no periodic REST polling in this hook. Reconnection is automatic; room rejoin occurs in the connect callback. `backend/src/index.ts:359` emits exact rider coordinates to `admin_room` after accepted rider location ingestion; customer fanout is separately rounded/privacy-filtered.

### Hook present but not production-wired

`frontend/src/hooks/useAdminSocket.ts` implements a broader socket hook: 500ms batched order updates, eventId dedupe with 60s TTL, RTK Query order/rider/product cache edits, and cache invalidation after reconnect. Search of production `frontend/src` found no caller/import of this hook (only the hook itself and its tests). Therefore those behaviors must not be credited as active admin UI behavior without wiring evidence. It also does not listen for low-stock or notification status events.

## Mobile admin product updates

`apps/customer-app/src/screens/admin/AdminProductsScreen.tsx:178-187` mounts `useProductSocket`. The hook (`apps/customer-app/src/hooks/useProductSocket.ts`) opens an authenticated socket only when Redux token exists and role is admin, joins `admin_room`, applies eventId dedupe, updates the admin products API cache for `product:created`, `product:updated`, and `product:deleted`, and invalidates product tags after reconnect. Reconnection attempts are infinite with 1–30s backoff. No live error/status UI or REST polling fallback is wired in this hook; initial product list is the RTK Query request.

## Event producer/consumer map

| Event | Backend producer | Admin consumer | Observed behavior |
|---|---|---|---|
| `order:status:changed` | `domains/orders/services/orderEventBroadcaster.ts:59`; delivery emitter also broadcasts status changes | Web `useOrderWebSocket` → page callbacks | Page-level update/toast; separate cache hook is unmounted |
| `order:assigned` | `controllers/orderAssignmentController.ts:267`; `domains/delivery/services/deliverySocketEmitter.ts:288` | `useAdminSocket` handler only | Candidate RTK cache handler exists but production hook has no caller; pages may rely on later REST fetch |
| `driver:status:update` | `index.ts:670`; `deliveryOrderController.ts:885` | `useAdminSocket` only | Candidate cache mutation exists but hook is not production wired |
| `driver:location:update` | `index.ts:359` location fanout | `useAdminLiveTracking` on route detail page | Exact coordinates in admin room; filtered to selected driver/route client-side |
| `product:created/updated/deleted` | `domains/products/services/productSocketEmitter.ts:20,30,40` | Mobile `useProductSocket`; web hook `useAdminSocket` is unmounted | Mobile cache updates; web listener is not active via this hook |
| `low_stock_alert`, `notification:status:update` | `services/lowStockSocketService.ts:88,151` | No matching admin listener found in audited web/mobile app source | Producer events appear unconsumed by admin socket UI in this source slice |
| `order_assigned`, `refresh_orders`, `order_picked_up`, `order_arrived`, `order_delivered`, `order:rejected` | Admin assignment and delivery controller producers | No corresponding general web admin listener located in reviewed source; delivery/mobile handlers use some rider-specific names | Legacy aliases may be intended for other clients; full producer/consumer reconciliation remains open |

## Reliability, concurrency and failure behavior

- Socket.IO reconnect creates a new server socket; each active client hook rejoins from its `connect` handler. Reconnect attempts differ: web order hook 5, admin live map 10, mobile product infinite, unused `useAdminSocket` infinite.
- No join acknowledgment is emitted, so client connection status only indicates transport connection, not successful room membership/authorization.
- Web order hooks read localStorage separately from Redux token state. A stale/missing storage token can fail the room join even while page auth state is present; authentication token refresh does not recreate the socket unless hook dependencies change.
- The page-level order event handlers can reconnect on token/page lifecycle but there is no cursor-based event replay in admin path; a missed update may wait for a future fetch/manual refresh.
- `useAdminSocket` dedupes only events with eventId and applies updates only to records already in cached order arrays for status changes; assignment handler can append. Since it is unmounted, this is design code rather than active recovery.
- Exact location is broadcast to all authorized admin-room sockets and only route/driver-filtered after reaching the browser. This is a broad admin role boundary; confirm intended scope and retention/privacy expectations.
- User IDs and room outcomes are logged. Payload event logs in web hook are verbose-mode gated; backend verbose settings should be reviewed for production privacy.

## Reviewed sources

See `extra-admin-sockets-coverage.json` for the path ledger. Main traced files include backend socket setup and producers, web order/live-tracking hooks and pages, mobile product socket consumer and admin product screen. This is a bounded event slice; it does not cover every socket producer across the platform or runtime deployment configuration.

## Unresolved verification

1. Confirm which Mongo User fields represent suspension/deletion and enforce those fields in room joins; ensure PostgreSQL and Mongo identities remain consistent.
2. Confirm whether `join_room` has an intended production rate limit; current test file tests a replica of logic not found in the mounted handler.
3. Determine owners for low-stock/status notification events and older snake_case event names.
4. Decide whether web admin should use the cache-updating `useAdminSocket` or the page-level `useOrderWebSocket`, and provide resync after missed events.
5. Check token refresh/revocation behavior for long-lived sockets.
6. Verify exact-coordinate location visibility is appropriate for every admin account.
7. Browser/runtime check reconnect, room denial, live location and stale-data behavior with a test server; not performed here.
