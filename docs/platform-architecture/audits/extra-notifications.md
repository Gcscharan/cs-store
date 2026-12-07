# Notifications, push, and client subscription audit

**Scope:** backend communication routes, event consumers, channel routing, templates, persistence, push receipts/retries, health/recovery, and web/mobile notification clients. **Method:** static source inspection only; no live provider, database, or UI notification was triggered. Coverage ledger: `extra-notifications-coverage.json`.

## Runtime assembly and competing consumers

`backend/src/createApp.ts` mounts `/api/notifications` to `domains/communication/routes/notifications.ts`, development-only `/api/dev/notifications`, admin-only `/api/admin/notifications/bulk`, and `/api/internal/notification-health` plus readiness. The ordinary notification router applies `authenticateToken` to the router; endpoints are list (legacy and cursor V2), unread count, metrics, mark-all-read, mark-one-read, track opened/clicked, and delete. The bulk router applies both JWT auth and `requireRole(['admin'])` to every operation.

Backend startup in `backend/src/index.ts` (outside tests) initializes `initializeNotificationOrchestrator(app)`, push retry poller, push receipt poller, recovery manager, and outbox dispatcher. The older `initializeNotificationWriter()` exists but has no startup caller found. Direct pushes via legacy `NotificationService` remain in order-state/earnings fallback paths when `NOTIFICATION_ORCHESTRATOR_ENABLED !== 'true'`; the event orchestrator itself is registered regardless, but `handleEvent` returns immediately unless the environment value is exactly `true`. Thus runtime delivery behavior forks on this flag: false uses direct push and selected direct Notification writes, true skips some legacy pushes and expects event consumers/templates to cover those events.

The EventBus has multiple producers (order state, order builder, identity, payment webhook/refund, delivery completion, promo job, development event route). The orchestrator consumes the outbox/EventBus with `ProcessedEvent` dedupe. It inserts the processed marker before resolving recipients/templates and before fan-out. Unknown/missing template or no recipients therefore consumes and permanently suppresses that event. Recipient failures are logged and swallowed inside the per-recipient loop; after those failures the event marker remains, so the outbox sees a successful consumer callback and will not replay failed recipients. Only errors outside the swallowed sections escape to outbox retry. This is a key recovery boundary.

## Orchestrator flow and channel semantics

For enabled events the orchestrator:

1. validates event id/type;
2. inserts a unique processed marker;
3. resolves a `userId` recipient (delivery events use delivery-partner role; otherwise customer) and queries all active admins for selected alert event types;
4. resolves an exact `(eventType, role)` template, interpolates placeholders, maps event priority, reads channel preferences;
5. independently attempts in-app Mongo create, push via Expo gateway, and Socket.IO emit; increments cached unread count; writes an immutable per-recipient `NotificationAudit` record.

Templates live in an in-memory registry. Current declarations cover order, payment, refund, account, promo/system, delivery-partner, admin alert and demo events. The registry key is eventType + role; repeated registration for the same pair overwrites the previous entry. `PAYMENT_FAILED/customer` appears twice with near-identical text. Template placeholder keys need to match actual event payload fields; unresolved placeholders are not validated at boot. `DELIVERY_ASSIGNED` has separate customer and delivery-partner registrations.

Priority map defaults unknown events to P2. P0 is documented as forced push+in-app regardless of user preference; P0 router indeed forces those two and optional socket. For P1–P3, channel router maps account to preference key `feedback`, delivery to `myOrders`, payment to `silentPay`, promo to `newOffers`; if no preferences exist, channels default enabled. Preference read errors also fail open to all template channels. Socket is gated by in-app preference. Some template channel lists omit push (for example profile update), so no preference can add it.

In-app creates Mongo `Notification` with user, title/body, raw event data in `meta`, category, priority, unread state and deep link. Push carries event data and is sent to all registered device tokens, falling back to legacy `User.expoPushToken`. Socket sends to authenticated personal room `user_<id>`. When in-app is filtered off, socket uses a generated placeholder id that has no Notification document; clients will receive a toast/cache invalidation but tracking a placeholder will 404.

## Push delivery, tickets, receipts, retries

`pushGateway.ts` batches Expo sends in a 500ms window, up to 100 messages, and has process-local rate-limit backoff for HTTP 429 (1, 2, 4, 8, 16 seconds, maximum five retries). Tokens come first from PostgreSQL user-device registry, with legacy Mongo field fallback. Expo tickets are persisted into `PushReceipt`; receipt polling starts 15 minutes after acceptance, checks every 60 seconds in batches up to 1,000, and reschedules absent/unavailable receipts about every five minutes, up to five checks. Confirmed `DeviceNotRegistered` removes the token from registry and legacy User field. Receipts TTL-expire after three days.

The orchestrator may enqueue `PushRetry` only when the PushGateway rejects, the error does not look token-invalid, and an in-app `notificationId` was created. The retry schedule is 1m, 5m, 15m, 30m, 1h, with five tries then `dead_letter`; worker polls every 30 seconds. Retry rows are TTL'd seven days after update. Retry worker `sendPush` is called without the notification ID, so its successful resend cannot be tied to a fresh receipt row in the gateway call. Retry query batches pending rows and updates records individually; no atomic claim/lease was established in the inspected path, so multiple backend replicas may pick the same due row concurrently. The PushRetry schema declares the same TTL index twice.

Ticket acceptance is not equivalent to device delivery. `PushReceiptWorker` updates notification lifecycle after receipt confirmation, while `deliveryTracker` prevents lifecycle regression using per-channel allowed prior states. Receipt polling itself has bounded retries and records unconfirmed as failed-to-confirm (not proof of actual delivery).

## Notification APIs and data model

`Notification` is Mongo-backed, indexed on `(userId, createdAt desc)` and `(userId,isRead)`, with category, priority, type, metadata, orderId, deep link and optional push/socket/inApp lifecycle. V2 listing clamps limit to 1–50 (default 20), sorts by createdAt/_id descending and uses a base64 JSON cursor. Invalid cursor decodes to null and silently becomes first page; invalid category returns 400. Legacy listing returns newest 50.

Read/delete operations filter by both notification ID and authenticated user ID. Mark one read checks the prior unread bit and decrements cached count, then emits `notification:read` and current unread count. Mark-all updates all unread rows, resets cache and emits read-all/count. Delete removes only the user's row but does not decrement cached unread count when deleting an unread notification. Read state update is a read-then-save, not a conditional update; concurrent devices may both observe unread and decrement the cached count twice. Redis cache helper behavior/fallback should be checked along with these mutation paths.

`track` validates ObjectId and event `opened|clicked`; accepted channel values are `push|socket|inApp`, but an invalid supplied channel silently falls back to `inApp`. It confirms ownership before lifecycle mutation. Metrics endpoint only requires ordinary authenticated-user auth in this router (no admin role); inspect aggregate query scope for whether user-level access is broader than intended. The multi-channel test handler is imported but the `/test-all-channels` route is commented out/not mounted. Its code also supplies invalid placeholder order/product IDs and returns success from the dispatch wrapper that can swallow downstream errors.

## Bulk campaigns and preferences

Bulk create validates title/body/category/segment and custom-filter presence; admin-only route stores job and starts dispatch. Segments include all customers, riders, admins, or custom filters. Dispatcher partitions user batches and supports progress/status/cancel; this audit maps route/controller/service entry, but did not execute a large job or prove multi-replica cancellation/locking. User preference update is exposed through `/api/user/notification-preferences`; web RTK Query sends `{preferences}`. The account preference schema/defaults and client screens need business-level reconciliation with ChannelRouter category keys.

## Client subscriptions

Web `frontend/src/store/api.ts` exposes legacy list, V2 cursor list, unread count, read, read-all, delete and preference endpoints. Mutations optimistically patch RTK Query caches and undo on request failure. Web layout listens to legacy `notification:refresh` on a socket; backend orchestrator uses `notification:new`, read/read_all/unread_count/sync events instead, so that refresh listener is not evidence of the canonical path. Admin analytics page calls `/api/admin/notifications/analytics`, but that endpoint is not in the bulk or ordinary notification routers inspected here; it may be mounted elsewhere and needs route-map confirmation.

Mobile `apps/customer-app/src/services/socketClient.ts` subscribes to `notification:new`, `notification:read`, `notification:read_all`, `notification:unread_count`, and `notification:sync`; new notifications enqueue an in-app toast, update last-seen timestamp, persist offline sync cache, and invalidate API cache. `notification:request_sync` is emitted on reconnect. A handler exists in legacy `backend/src/services/socketService.ts` and responds with notifications newer than `lastSeenTimestamp`, capped at 50, plus unread total. However `backend/src/index.ts` has the `SocketService` import commented out and its active Socket.IO handler section does not register this request event; the handler's runtime activation is therefore unproven and likely absent in the current bootstrap. `SocketEmitter.emitNotificationSync` also exists but its call site is not the legacy request handler. Mobile API points list at `/notifications` while its typed response describes V2 pagination; backend legacy `/` ignores cursor/limit/category. Confirm the mobile screen's query usage and shape before relying on cursor pagination.

Personal Socket.IO rooms join from authenticated `socket.data.userId` at connection. Admin room has explicit token + database role verification; user room correctness depends on upstream socket authentication middleware. Notification emitter uses personal user rooms and Redis adapter in multi-instance mode, with graceful single-instance fallback if adapter unavailable.

## Recovery, health and unresolved risks

Startup initializes a 5-minute recovery manager. It detects stale locked outbox, overdue push receipts, recent dead-letter buildup and Redis-down state; can release stale outbox locks and reschedule stuck receipts; escalates repeated failures via ops alert/Sentry. Health snapshots are stored in PostgreSQL and health/readiness endpoints are mounted. Readiness is unauthenticated by design and exposes only boolean dependency state. Health/history require admin JWT/role.

High-priority verification items:

1. Decide whether orchestrator is enabled in production. If enabled, ensure every producer event has an exact role template and processed-marker semantics do not lose recipient/channel failures; if disabled, prove legacy direct paths cover all event types.
2. Make event recipient processing retryable/idempotent per recipient/channel or persist pending delivery work before marking event processed.
3. Verify and activate the legacy `notification:request_sync` handler (currently its SocketService bootstrap import is commented) or wire an equivalent handler in the active Socket.IO setup.
4. Fix unread cache decrement on deleting unread rows and make read decrement atomic/idempotent under simultaneous devices.
5. Confirm `/notifications/metrics` is appropriate for every authenticated role and scopes returned metrics to caller or is intentionally global.
6. Compare web `/notification:refresh` and admin analytics path against actual socket/router mounts.
7. Clarify preference category key for account notifications (`feedback`) and whether priority P0 should override explicit opt-out.
8. Audit retry worker atomic claim across replicas, retry sender receipt correlation, PushRetry duplicate TTL schema index, and unbounded in-memory batch queue behavior.
9. Confirm all event template placeholders, event payload schemas, admin recipients, and privacy of `meta` sent over push.
10. Compare legacy `NotificationService` email/SMS/WhatsApp/push dispatch with the new in-app/push/socket orchestrator; the registry and active path do not provide all legacy channels uniformly.
