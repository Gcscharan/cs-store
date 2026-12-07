# Push notifications and preferences audit

Static source trace only; no real device, Expo, APNS/FCM, database, or provider calls were made. Credentials and token values are intentionally omitted.

## End-to-end path observed

1. `apps/customer-app/App.tsx:99-112` calls Expo token registration once at app mount, reads any cold-start notification response, and installs receipt/tap/token-rotation listeners.
2. `ExpoPushNotificationService.registerForPushNotificationsAsync()` (`apps/customer-app/src/utils/ExpoPushNotificationService.ts:28-88`) creates Android channels (`default`, `orders`, `payments`, `promotions`), requests OS permission on a physical device, obtains an Expo push token and calls `saveTokenToBackend`.
3. Token save checks Redux auth state. If not ACTIVE, it skips registration and this bootstrap effect does not retry on later login. The token rotation listener does call save again (`:90-110`, `:149-169`). Token acquisition and token rotation values are logged in application console paths (`:68-72`, `:163-165`); these logs should be removed or redacted.
4. `POST /api/user/push-token` is authenticated (`backend/src/domains/identity/routes/user.ts:26`), controller requires token (`userController.ts:790-818`), and `UserProfileService.updatePushToken` writes the token into PostgreSQL `user_device_tokens` plus a legacy Mongo user token field (`domains/user/services/UserProfileService.ts:88-129`; migration `postgres/migrations/008_user_device_tokens.sql`). Duplicate-token race is treated as harmless. Device tokens are owned by one user and registration transfers ownership on re-registration.
5. Notification orchestrator is initialized by `backend/src/index.ts:750-753` outside test environment. It is subscribed to the event bus but only processes when `NOTIFICATION_ORCHESTRATOR_ENABLED=true`. It resolves recipient/template, asks `channelRouter` for enabled channels, writes in-app notifications, pushes through `pushGateway`, emits socket notifications, and writes audit records. A legacy `backend/src/utils/PushNotificationService.ts` still exists; it only reads one Mongo `expoPushToken`, checks only `push.enabled` and `push.categories.myOrders`, and sends a single Expo request. Its exported wrapper functions in `domains/notifications/services/notificationService.ts` had no call sites found in searched first-party source.
6. Push gateway (`domains/communication/services/pushGateway.ts`) reads all active tokens from PostgreSQL, falling back to the legacy Mongo token only when registry read is empty. It queues one message per device and batches at 500ms / max 100. Expo HTTP 429 retries use exponential waits 1,2,4,8,16 seconds (max five retries). Ticket acceptance sets lifecycle `sent` and schedules receipt polling after 15 minutes. `DeviceNotRegistered` deletes only that device token; other ticket/API failures reject to orchestrator and may enqueue retry.
7. `PushRetry` worker is started at server bootstrap and polls every 30s; retries at 1m, 5m, 15m, 30m and 1h, then dead-letters after five attempts. Poll processes 50 due entries per tick. The retry path uses `sendPush` and updates notification lifecycle best-effort.
8. Receipt worker polls every minute; it fetches due receipt IDs in batches, marks delivered/failed, cleans invalid token on `DeviceNotRegistered`, reschedules missing/unreachable receipts every ~5m and gives up after its bounded attempts. Receipt rows are TTL-pruned after 3 days. Recovery manager also checks stuck receipt conditions.

## User preferences and notification UI

- Mobile `NotificationPreferencesScreen.tsx` exposes per-channel switches (`push`, `inapp`, `socket`) and per-category switches named `orders`, `delivery`, `payments`, `account`, `promotions`; channel/category toggles optimistically update, call `PUT /api/user/notification-preferences`, and roll back on API error.
- The backend orchestrator preference router uses different category keys: order and delivery both map to `myOrders`; payment maps to `silentPay`; promo maps to `newOffers`; account maps to `feedback` (`channelRouter.ts:20-29`). The mobile screen writes `orders`/`payments`/etc. The backend lookup reads only the mapped legacy keys. Therefore the category toggles can persist but fail to suppress the corresponding push/in-app/socket channel. Channel-level `enabled` still lines up. P0 priority bypasses user channel preferences and always includes push plus in-app.
- User controller defaults are legacy channel structures (`whatsapp`, `email`, `sms`, etc.) with `myOrders`, `silentPay`, `newOffers`, etc. The newer mobile UI expects `push/inapp/socket` and its own category names. Full-object update accepts arbitrary preference shape without schema validation. The current type is `Mixed`, so both generations can coexist and silently diverge.
- Socket is not independent in channel routing: it follows the `inapp` preference/category and is delivered only when selected by the template. The screen has a socket channel toggle, but server preference mapping does not consult `preferences.socket`.

## Confirmed defects / risks

1. **Notification category mismatch:** app UI sends `orders`, `delivery`, `payments`, `account`, `promotions`; backend checks `myOrders`, `silentPay`, `feedback`, `newOffers`. Category opt-outs from UI are not authoritative in the orchestrator.
2. **Push bootstrap can miss registration after login:** registration is run once before/independent of active auth state. An unauthenticated save is skipped; no auth-state effect retries initial registration. Token rotation may eventually repair it, but is not guaranteed by this code path.
3. **Token rotation type requires verification:** `addPushTokenListener` forwards its `token.data` directly into the same Expo registry endpoint as `getExpoPushTokenAsync()`. Confirm the installed Expo SDK event returns an Expo push token, rather than a native APNS/FCM token, before relying on this registration path.
4. **Legacy token deletion bug:** `UserProfileService.removePushToken` says it unsets Mongo `expoPushToken` only when it matches the removed token, but the Mongo update filter is only `{_id:userId}` and unsets it unconditionally. Conversely, the no-token path deletes PostgreSQL device rows but does not visibly clear the legacy Mongo token. This can remove another still-active device's fallback token or leave a stale token after all-device logout.
5. **Token response privacy:** client logs print push token contents; receipt cleanup logs the token in its structured log context (`pushReceiptWorker.ts:72-76`). Tokens are device identifiers and should be redacted.
6. **Permission/token save errors are non-fatal and largely swallowed:** registration warns and continues; token save logs and returns. There is no user-visible retry or registration status indicator in inspected path.
7. **Foreground policy mismatch:** Expo notification handler suppresses OS banner/sound in foreground, relying on socket-driven toast, while foreground Expo listener only handles a silent-data marker. If socket is unavailable/disabled, foreground push may be received without visible UI.
8. **P0 preference override:** critical-priority notifications ignore user preference switches. Confirm this is intended for the listed event categories and legally/operationally acceptable.
9. **Retry delivery may duplicate:** retry queue is enqueued for an error result after an in-app notification exists; retry call omits category and notification ID to gateway, and retries are not claimed/locked before processing. Multiple backend instances can read and concurrently process the same due record, yielding duplicate sends. A successful retry can mark lifecycle delivered based on ticket acceptance even though original gateway uses receipt confirmation.
10. **No schema or endpoint validation for token value/platform:** controller only requires a truthy token; profile service accepts arbitrary token and platform is normalized to a short allowlist.

## Important implementation distinctions

- Client has two services: Expo Notifications flow is called from `App.tsx`; Firebase `PushNotificationService` in `apps/customer-app/src/utils/PushNotificationService.ts` has foreground/background methods but no call sites found in first-party search. Do not treat both as active.
- Backend has both legacy direct Expo service and the newer multi-device gateway/orchestrator. The latter is initialized but feature-flag gated; legacy send helper call sites were not found.
- PostgreSQL multi-device registry has 90-day cleanup in application registration and SQL age filtering; Mongo `UserDeviceToken` model also exists with 90-day TTL but the reviewed profile service reads/writes PostgreSQL repository, not this Mongo model.
- Notifications API is authenticated and exposes list, unread count, read, delete, client event tracking, metrics. Push receipts and retry/dead-letter persistence are separate from user-facing notification rows.

## Reviewed source paths

`apps/customer-app/App.tsx`; `apps/customer-app/src/utils/ExpoPushNotificationService.ts`; `apps/customer-app/src/utils/PushNotificationService.ts`; `apps/customer-app/src/screens/settings/NotificationPreferencesScreen.tsx`; `apps/customer-app/src/api/settingsApi.ts`; `apps/customer-app/src/api/profileApi.ts`; `backend/src/index.ts`; `backend/src/createApp.ts`; `backend/src/domains/identity/routes/user.ts`; `backend/src/domains/identity/controllers/userController.ts`; `backend/src/domains/user/services/UserProfileService.ts`; `backend/src/postgres/userDeviceTokens.ts`; `backend/src/postgres/migrations/008_user_device_tokens.sql`; `backend/src/domains/communication/services/channelRouter.ts`; `notificationOrchestrator.ts`; `pushGateway.ts`; `pushRetryWorker.ts`; `pushReceiptWorker.ts`; `notificationRecoveryManager.ts`; `backend/src/models/PushReceipt.ts`; `PushRetry.ts`; `UserDeviceToken.ts`; `backend/src/utils/PushNotificationService.ts`; `backend/src/domains/notifications/services/notificationService.ts`; `backend/src/domains/communication/routes/notifications.ts`.

## Verification still needed

- Run on iOS and Android physical devices with unauthenticated startup, login, logout, reinstall, token rotation, denied permission, and cold-start notification tap.
- Confirm the installed Expo SDK token rotation value type and Android 13 permission behavior from the pinned package versions.
- Exercise preference opt-outs for each category and channel against orchestrator delivery, including P0 notifications.
- Verify retry worker distributed concurrency/idempotency and lifecycle semantics across multiple backend instances.
- Check provider credential configuration and receipt API behavior only in a safe test environment.

This is a scoped audit, not a claim that all notification sources, event templates, or delivery providers have been mapped.
