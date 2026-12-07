# Socket.IO event, room, and consumer audit

Static source inspection of the active Socket.IO server, selected emitters, and web/mobile listeners. No live sockets or runtime event tests were run. This is a bounded socket audit; event inventory is not a claim that every application behavior is mapped.

## Active connection and authorization

`backend/src/index.ts` creates the active Socket.IO server. Handshake middleware attempts JWT verification and loads `User` role, but deliberately calls `next()` for absent token, missing JWT secret, invalid token, missing user, and exceptions. The socket transport therefore accepts anonymous/invalid clients. A valid identity is copied to `socket.data.userId/role`; connected authenticated sockets automatically join `user_{userId}`.

`join_room` protects `admin_room` with a separately verified token and DB `role === admin`; `delivery:{userId}` likewise requires an exact token-user room match and DB `role === delivery`. Customer room joins validate signed token and order ownership. These room checks are useful, but they do not secure every server event handler.

**Confirmed security gap:** anonymous connections can send `order_status_update`, `order_created`, and `driver_status_update`. The server accepts the client payload and re-emits to `admin_room` without authentication, role authorization, ownership checks, validation, or ACK. A client can therefore spoof admin-facing order/driver events. This is separate from protected room membership.

`backend/src/services/socketService.ts` contains a second, strict handshake-auth implementation and notification sync handler, but its import/constructor in `backend/src/index.ts` is commented out. Treat it as inactive legacy code. The active index uses the optional/fail-open middleware described above.

## Room and producer/consumer matrix

| Event | Producer and room | Consumer | Findings |
|---|---|---|---|
| `notification:new` | `SocketEmitter.emitNotificationNew` → `user_{userId}` | Mobile `socketClient`; subscribers for notification UI | Authenticated connection autojoins this personal room. Persisted notification and provider delivery are separate. |
| `notification:read`, `notification:read_all`, `notification:unread_count` | `SocketEmitter` → `user_{userId}` | Mobile cache invalidation/listeners | Multi-device read-state updates. |
| `notification:sync` | `SocketEmitter` method → `user_{userId}`; inactive SocketService also has direct response handler | Mobile merges server notifications into local cache | Mobile emits `notification:request_sync` on every connect; the only server handler found is in uninstantiated `SocketService`, so this request has no active consumer in `index.ts`. An orchestrator-driven `notification:sync` can still be emitted independently. |
| `order:status:changed` | `OrderEventBroadcaster` → `admin_room` only; `DeliverySocketEmitter` defines delivery/admin/`order:{userId}` emissions but no production instantiation/call site was found in searched first-party paths | Web admin hooks; mobile generic listeners | Protocol and rooms vary by producer. Customer `join_order_room` joins `order:{orderId}`, which would not match DeliverySocketEmitter's `order:{userId}` room if it is activated. OrderEventBroadcaster comment claims customer/rider rooms but implementation emits only admin room. |
| `order:assigned` | DeliverySocketEmitter defines rider/admin/`order:{userId}` emissions but no production instantiation/call site was found; single-order assignment controller separately emits rider/admin aliases | Web admin hook; mobile cache invalidation | Emitter attempts ACK retries only for rider room. Customer room key mismatch would also affect this event if that emitter is wired. |
| `order:status:update` | Active `index.ts` relays client `order_status_update` to admin room; `OrderEventBroadcaster` does not emit this event | `useOrderUpdates` web hook | Relay is unauthenticated, so it is spoofable. Other authoritative producer path is not established. |
| `order:payment:success`, `order:payment:failed` | No active producer found in searched first-party emitters | `useOrderUpdates` web hook | Listener appears unconnected in reviewed paths. |
| `payment_status_update` | Payment webhook processor and inactive SocketService helper → `user_{userId}` or socket ID | Mobile cache invalidation | Active payment webhook producer exists. Legacy aliases `payment_status_updated` are listened for but no active producer found in scoped search. |
| `order:location:update` | `index.ts` location event fanout → `order:{orderId}` using customer-safe projected payload | Web `useCustomerLiveTracking` | The hook joins `order:{orderId}` via `join_order_room`; this is the aligned customer live-location path. |
| `subscribe_delivery_tracking` | Mobile emits order ID; active index checks socket identity/token and owner then joins `order:{orderId}` | Same location fanout | Good ownership check; unsubscribe only leaves that socket's room and cannot grant access. |
| `delivery_location_updated` | Legacy SocketService broadcaster/direct helper; no active index fanout found by that event name | Mobile socket client subscribes per order ID | Legacy and customer-projected location protocols coexist. The production live fanout in index uses `order:location:update` instead. |
| `driver:location:update` | `index.ts` accepted location event → `admin_room` | Web admin hook and admin socket cache update | Exact coordinates go to admin room; room is role-protected. |
| `driver:status:update` | Delivery controller and index client relay → admin room | Admin socket cache update | Authoritative controller emitter exists, plus unauthenticated client relay alias. |
| `product:created/updated/deleted` | ProductSocketEmitter → admin room | Web admin socket hook | Product create/update route call sites found; delete emitter call site not found in reviewed call search. |
| `order_picked_up`, `order_arrived`, `order_delivered`, `order:otpResent`, `delivery:earning:credited`, `route:order:removed` | Delivery controllers / route cancellation → admin, customer, rider rooms | Consumer coverage incomplete or not matching dedicated listeners | Multiple event names coexist with canonical `order:status:changed`; check code for exact payload/room. |
| `order:cancelled`, `order:reassigned` | DeliverySocketEmitter → admin/rider rooms | No matching dedicated web/mobile listener found in scoped hooks | Emitter methods exist; activation/call sites need separate tracing. |

## Tracking fan-out

The active index listens to the in-process `liveLocationEvents` emitter, broadcasts exact driver coordinates as `driver:location:update` to `admin_room`, looks up trackable order IDs, calculates ETA/distance, creates a privacy-safe customer payload, and emits `CUSTOMER_LOCATION_EVENT` (`order:location:update`) to `customerRoom(orderId)` (`order:{orderId}`). `useCustomerLiveTracking` emits `join_order_room` on connect and listens for that event; its poll fallback starts on socket disconnect. It drops coordinate values when either latitude or longitude is falsy, though an India coordinate is normally nonzero.

The mobile `socketClient.subscribeToDeliveryLocation` emits `subscribe_delivery_tracking`, which joins the same `order:{orderId}` room, but its event handler listens for `delivery_location_updated`. The active index fan-out uses `order:location:update`, so that legacy mobile subscription path does not consume the active location event unless another untraced producer emits the legacy name.

## Reliability and consistency

- Redis adapter attaches in non-test startup; enabled by default except tests, and can be disabled by `SOCKET_REDIS_ADAPTER_ENABLED=false`. Setup failure logs and falls back to single-process fanout. In a multi-instance deployment without the adapter, cross-instance room emits fail to reach sockets on other instances.
- `DeliverySocketEmitter` has no production construction/call site in the searched source; its reliability implementation is therefore not evidence of active delivery. If activated, `emitWithRetry` uses Socket.IO ACK timeout 5 seconds, up to three retries (backoff 1/3/5 seconds) and warns after exhaustion. It waits for room ACKs; behavior when a room has no connected sockets is not a durable-delivery guarantee. Status-changed and several other events are fire-and-forget.
- The unused `DeliverySocketEmitter` status emitter increments `Order.socketVersion`, creates a UUID event ID, computes allowed actions and emits; it asynchronously writes `DeliverySocketEvent` only when `order.deliveryBoyId` exists. Room naming uses `deliveryPartnerId`; persisted rider reference uses `deliveryBoyId`, another field-consistency surface.
- Admin web hook dedupes event IDs, batches status updates for 500ms, and invalidates API tags on reconnect. Some simpler web hooks create independent sockets and do not share that batching/deduplication.
- Mobile client reconnects with fresh token and requests notification sync. Per-event subscription methods mostly unregister exact listener; `useOrderUpdates` cleanup calls `socket.off(event)` without listener, removing other subscribers to those event names on the same socket.
- Web and mobile subscribe to several legacy aliases. Event names have inconsistent casing, colon separators, and past/present tense (`order_picked_up` vs `order:status:changed`), so the event protocol lacks one enforced registry.
- `connectedUsers` Map in inactive SocketService stores only one socket ID per user and deletes by user on any socket disconnect; if activated, multiple-device state would be incorrect. Current active room-based server does not use that map.

## Reviewed source paths

- `backend/src/index.ts` (Socket.IO construction, optional auth, room handlers, location fanout, startup)
- `backend/src/config/socketRedisAdapter.ts`
- `backend/src/services/socketService.ts` (inactive legacy)
- `backend/src/domains/delivery/services/deliverySocketEmitter.ts`
- `backend/src/domains/orders/services/orderEventBroadcaster.ts`
- `backend/src/domains/communication/services/socketEmitter.ts`
- `backend/src/domains/products/services/productSocketEmitter.ts`
- `backend/src/domains/payments/services/webhookProcessor.ts` (payment event call sites)
- `backend/src/controllers/orderAssignmentController.ts`
- `backend/src/domains/operations/controllers/deliveryOrderController.ts`
- `backend/src/services/routeCancellationHandler.ts`
- `frontend/src/hooks/useSocket.ts`
- `frontend/src/hooks/useAdminSocket.ts`
- `frontend/src/hooks/useOrderWebSocket.ts`
- `frontend/src/hooks/useCustomerLiveTracking.ts`
- `frontend/src/hooks/useAdminLiveTracking.ts`
- `apps/customer-app/src/services/socketClient.ts`

## Open verification items

1. Decide whether anonymous socket connections should be rejected; at minimum authenticate/authorize the three client-to-admin relay events.
2. Standardize and test customer room identity: order room currently means order ID in tracking, but user ID in DeliverySocketEmitter.
3. Decide one event schema/registry and remove or explicitly retain compatibility aliases.
4. Move notification sync request handling into active server startup or change mobile reconnect to an active HTTP sync endpoint; verify pagination/order and timestamp semantics.
5. Trace caller activation of delivery socket emitter methods, product delete event, and every controller-specific status event; confirm acknowledgements/replay requirements.
6. Exercise the Redis adapter across more than one process and confirm fallback behavior is monitored.
