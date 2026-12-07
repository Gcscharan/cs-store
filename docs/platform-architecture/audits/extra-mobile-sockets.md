# Mobile Socket.IO event and subscription audit

Static inspection of the mobile socket clients and matching backend wiring; no runtime socket session was started. This is a bounded event-contract audit, not a complete server event census.

## Mobile connection surfaces

| Client | Consumer | Auth / URL | Reconnect and cleanup |
|---|---|---|---|
| Shared singleton `socketClient` | Notifications, admin order screens, customer tracking location callbacks | Reads `accessToken` from storage; URL is `BASE_URL.replace('/api','')`; websocket-only transport | Infinite reconnect, 1s–30s delay, 10s timeout; refreshes token on auth-like connect errors; `disconnect()` removes all handlers and clears location listeners |
| `useDeliverySocket` | Delivery home/dashboard | Redux access token; `EXPO_PUBLIC_API_URL` passed unchanged | Infinite reconnect; disconnect starts 30s API cache invalidation; app-state sync attempt; full listeners/timer cleaned on unmount |
| `useProductSocket` | Admin products | Redux access token; strips `/api` | Infinite reconnect; joins `admin_room`; reconnect invalidates product cache; `off` and disconnect on unmount |
| `useOrderTrackingSocket` | No production import found | Redux access token; `EXPO_PUBLIC_API_URL` passed unchanged | Infinite reconnect; disconnect on DELIVERED/FAILED and cleanup; otherwise state is a separate, currently unconsumed implementation |

`socketClient.init(dispatch)` has no production call found in the mobile source tree. The singleton’s notification-screen mount/foreground handler is the only production `socketClient.connect()` call found. Thus admin screen subscriptions and `NotificationBell` listeners may be registered while the shared socket is null/disconnected; they do not themselves call `connect()`. If the socket happens to be connected, singleton event handlers still cannot invalidate RTK Query because `dispatch` remains null unless an unlocated initialization exists. Confirmed from production-source reference search, but runtime behavior was not exercised.

The two direct hooks use different URL normalization from the singleton. If `EXPO_PUBLIC_API_URL` includes `/api`, product socket strips it, while delivery and the unused order tracking hook pass it through. This can point those clients at a different Socket.IO namespace/path than the server root configured in `backend/src/index.ts`.

## Event contract map

| Event | Mobile consumer | Backend producer / room | Finding |
|---|---|---|---|
| `order:assigned` | Shared singleton invalidates admin order tags; delivery hook hydrates rider order cache | `DeliverySocketEmitter.emitOrderAssigned` sends to `delivery:{deliveryPartnerId}`, `admin_room`, and `order:{userId}`; legacy `orderAssignmentController` also emits admin/rider events | Room identity is explicit. Customer order-room event currently does not mean `order:{orderId}`. |
| `order:status:changed` | Singleton invalidates broad order tags; delivery hook applies versioned status updates | `DeliverySocketEmitter.emitStatusChanged` sends `delivery:{deliveryPartnerId}`, `admin_room`, and `order:{userId}`. Legacy `OrderEventBroadcaster` emits to `admin_room`; delivery controller has another rider emission | Version, event ID, allowed actions, timestamp and arrivedAt are included by delivery emitter. Competing emitters/payload shapes exist. |
| `delivery_location_updated` | Shared singleton dispatches to listeners keyed by payload orderId; `OrderTrackingScreen` subscribes via singleton | `backend/src/index.ts` fans rider GPS to `order:{orderId}` using privacy-rounded coordinates and ETA | This is the aligned customer live-location event. Server `subscribe_delivery_tracking` checks authenticated user owns the order before joining. |
| `order:location:update` | `useOrderTrackingSocket` listens for `riderLat/riderLng/etaMinutes` | No matching producer found; backend fan-out emits `delivery_location_updated` with `latitude/longitude` | Mismatched event name and payload; hook has no production import, so current screen is unaffected by this dead/legacy path. |
| `notification:new`, `notification:read`, `notification:read_all`, `notification:unread_count` | Shared singleton shows toast / invalidates Notifications; components register read/count handlers | `SocketEmitter` emits into `user_{userId}`; backend handshake middleware auto-joins that room when a valid token is present | Event names and room align. Notification sync query limits 50 and uses createdAt > client last-seen timestamp. |
| `notification:request_sync` → `notification:sync` | Shared singleton emits on connect/foreground and merges notification cache | `backend/src/services/socketService.ts` registers a handler, but `SocketService` construction in `backend/src/index.ts` is commented out | Likely no active consumer for this request on the main server; the source handler lives in an uninitialized service. Verify alternate bootstrap before declaring runtime absence. |
| `sync_request` → `sync_response` | Delivery hook emits timestamp and consumes response with version reconciliation | No matching backend event listener/emitter found in active `backend/src/index.ts` or delivery domain source searched | Unsupported recovery contract. Delivery hook's 30s REST polling on disconnect and >60s cache invalidation are the functioning fallbacks visible in source. |
| `new_order` | Delivery hook inserts order into cache and optionally ACKs | No backend `new_order` emission found | Listener is unpaired in inspected backend. |
| `delivery:earning:credited` | Delivery hook invalidates Earnings and DeliveryOrders | Delivery controller emits to `delivery:{riderUserId}` after earning credit | Matching event/room. It refreshes by API rather than trusting payload amount. |
| `product:created/updated/deleted` | Admin product hook patches RTK cache, dedupes event IDs in a 60s in-memory map | Product socket emitter emits product events to `admin_room`; product hook joins that room after server-authorized token/role verification | Create/update/delete listeners exist. Backend emitter defines all three; admin routes call create and update. No `emitProductDeleted` caller was found in the searched source. |
| `order_status_updated`, `payment_status_update`, `payment_status_updated` | Shared singleton invalidates order/payment tags | `SocketService` has legacy methods; webhook processor emits `payment_status_update` to `user_{userId}`; legacy order event may be unused | Payment singular event has producer; plural compatibility alias producer not found in the scoped search. `order_status_updated` producer not found. |

## Room authorization and data flow

Main backend Socket.IO handshake middleware (`backend/src/index.ts`) accepts an absent token and leaves socket user data empty; when a token is provided it verifies JWT and loads user identity. Room handlers recheck credentials and role. `join_room` permits only `admin_room` and `delivery:{userId}`: admin JWT must resolve to admin role; delivery room must exactly match token user ID and delivery role. Customer `join_order_room` and `subscribe_delivery_tracking` verify ownership from the Mongo order before joining.

Customer room naming is inconsistent across server methods. Mobile joins `order:{orderId}` for its tracking hook and main location fanout uses `order:{orderId}`, but `DeliverySocketEmitter` calls its third room `order:{userId}` and emits status/assignment there. Consequently, the direct order tracking hook would not receive that emitter’s status/assignment event even if used. It is currently unreferenced; the active order tracking screen uses the singleton location listener and REST polling for order status.

The app delivery room is `delivery:{userId}`. Server emits using `deliveryPartnerId` in the modern emitter, consistent with client’s Redux user ID. Legacy code also uses `deliveryBoyId` in some event paths; confirm which emitter callers and IDs are active, since model comments distinguish delivery partner user ID from DeliveryBoy profile ID.

## Replay, retries and delivery guarantees

- Shared notification client asks for notification sync on each connect and merges server response into local cache; reconnect delay grows from 1s to 30s, indefinitely. The live backend handler is in the `SocketService` class, whose instantiation is commented in main bootstrap; direct event emitters use `app.get('io')` and so remain active independently.
- Delivery client dedupes status/assignment event IDs in memory for 60s, persists last event timestamp, requests sync after disconnect >5s with random jitter, invalidates the full orders cache after >60s, polls every 30s while disconnected, and requests sync after foregrounding from >30s background. Backend `DeliverySocketEvent` model has a 24h TTL and indexes for rider/order timestamps, but active sync request/response handlers were not found. Therefore the client-side replay mechanism is not connected to that persisted event store in the inspected bootstrap.
- Modern delivery emitter uses ACK retry for assignment to rider room; it persists status events asynchronously and logs storage failure. Status event persistence is not proof that a replay consumer exists.
- Product hook dedupe map purges entries older than 60s. Status hook disconnects at terminal status. Every screen/hook removes its own named handlers and closes its socket on unmount; singleton subscriber methods return per-listener unsubscriptions, while global disconnect removes all listeners.

## Verified gaps and follow-up

1. Connect/initialize the shared mobile socket from a production app-level lifecycle, or confirm another initializer; otherwise admin/product/notification listeners are opportunistic and Redux invalidation dispatch is unset.
2. Align socket URL normalization across shared, delivery, product and order-tracking clients.
3. Wire or remove the unused `useOrderTrackingSocket` contract; align its location event and payload with `delivery_location_updated`.
4. Implement the delivery `sync_request/sync_response` server path against `DeliverySocketEvent`, or remove the inert request and rely explicitly on REST reconciliation.
5. Confirm which order assignment/status emitter is canonical and normalize `order:{userId}` versus `order:{orderId}`; ensure the active customer listener subscribes to the emitted room.
6. Verify event handlers for notification offline sync are activated from the main server; `SocketService` appears disabled in bootstrap.
7. Trace server producers for `new_order`, product updated/deleted, `order_status_updated`, and `payment_status_updated`; some listeners/compatibility names have no producer in searched active source.
8. Ensure legacy `deliveryBoyId` and modern `deliveryPartnerId` room IDs cannot cause different riders to miss events.

## Reviewed source ledger

- `apps/customer-app/src/services/socketClient.ts` — connection, auth refresh, notifications cache/sync, status/payment/location listeners and public subscribe/unsubscribe methods.
- `apps/customer-app/src/hooks/delivery/useDeliverySocket.ts` — rider room, retries, offline sync attempts, polling, events, dedupe/versioning and cleanup.
- `apps/customer-app/src/hooks/useProductSocket.ts` — admin room, product events/cache patching.
- `apps/customer-app/src/hooks/useOrderTrackingSocket.ts` — customer room and event listener contract; no production importer found.
- `apps/customer-app/src/screens/orders/OrderTrackingScreen.tsx`, `screens/notifications/NotificationsScreen.tsx`, `components/NotificationBell.tsx`, `screens/admin/AdminOrdersScreen.tsx`, `AdminOrderDetailScreen.tsx`, `AdminProductsScreen.tsx` — consumer reachability.
- `backend/src/index.ts` — handshake auth, room allowlist/ownership checks, location fanout and active handlers.
- `backend/src/services/socketService.ts` — notification sync handler and legacy event methods; bootstrap initialization disabled.
- `backend/src/domains/delivery/services/deliverySocketEmitter.ts`, `backend/src/domains/tracking/customerLocationFanout.ts`, `backend/src/domains/communication/services/socketEmitter.ts`, `backend/src/domains/products/services/productSocketEmitter.ts`, `backend/src/models/DeliverySocketEvent.ts` — producers, payload contracts, storage.
