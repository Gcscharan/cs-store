# Mobile notifications, push registration, preferences, inbox and deep links

Static source inspection only. No device push, permission dialog, socket server, or live API was exercised. This report independently follows the mobile consumer paths into backend route/controller behavior.

## Entry points and persistence

- The mobile notification center is `NotificationsScreen` under the profile navigation. It requests notification list and unread count through RTK Query, groups items by date, filters categories, marks one/all read, deletes on long press or close button, and caches received rows via `socketClient` into AsyncStorage.
- `socketClient` stores the last seen notification timestamp and up to a bounded cache of notifications in AsyncStorage. On connection it reads the access token from the app storage abstraction, connects with the JWT, and server joins authenticated sockets to `user_{userId}`. New notifications update the last-seen timestamp, enqueue an in-app toast, and invalidate the API cache. Socket reconnect/foreground paths request a delta sync; server queries rows after `lastSeenTimestamp`, limited to 50, and returns unread count. This is separate from the REST list path.
- The device push code has two independent classes: Expo Notifications and React Native Firebase Messaging. Static call-site search found no callers of `registerForPushNotificationsAsync`, `addNotificationListeners`, `handleTerminatedStateNotification`, or the Firebase permission/token/listener methods outside their declarations. `ExpoPushNotificationService` is imported from account/delivery logout screens only for token removal. Therefore the push registration, OS notification listeners, and cold-start tap processing appear uninitialized in the current app entry paths; socket toasts can still work when socket wiring is active. This is a strong static reachability finding, not device runtime proof.
- Expo registration requests OS permissions, configures Android channels (`default`, `orders`, `payments`, `promotions`), obtains an Expo token on physical device, and POSTs it to `/user/push-token` when Redux auth state is `ACTIVE`. Backend validates token presence, stores it through `UserProfileService` and a multi-device token registry, and supports removal on logout. Token registration is not demonstrably invoked. Expo logs the returned push token; Firebase helper logs FCM token as well.

## REST endpoint shape mismatch

Mobile `notificationsApi.getNotifications` calls `GET /api/notifications` and types its response as `{notifications,hasMore,nextCursor}`. The mounted route exposes two separate handlers:

- `GET /api/notifications` returns `{success:true, notifications, count}` and hard-limits to 50. It does not provide `hasMore` or `nextCursor`, nor apply the client’s cursor/category query.
- `GET /api/notifications/v2` is the canonical cursor endpoint; it validates category, clamps limit to 1–50, applies cursor ordering and returns the client’s expected page shape.

The mobile client points to the legacy root endpoint, so `hasMore` is absent and becomes false, `nextCursor` remains undefined, and `handleLoadMore` is a no-op even if a cursor existed. Category filtering in the screen still works locally for socket sync and in list display may be affected by the backend ignoring category. REST count is capped at the latest 50.

## Notification preferences mismatch

The preferences screen exposes channels `push`, `inapp`, `socket` and category keys `orders`, `delivery`, `payments`, `account`, `promotions`. It sends a full object under `{preferences: next}` to `PUT /user/notification-preferences`; backend accepts and stores a full object, so writes can return success. The effective backend channel router, however, maps notification categories to different stored keys:

- `order` and `delivery` → `myOrders`
- `payment` → `silentPay`
- `account` → `feedback`
- `promo` → `newOffers`

It tests `preferences.push` and `preferences.inapp`; socket delivery follows the in-app preference. The mobile UI instead writes `orders`, `delivery`, `payments`, `account`, and `promotions`; those keys do not match the router’s `myOrders`, `silentPay`, `feedback`, `newOffers`. Thus category switches can appear to save while failing to affect channel delivery. The explicit `socket` channel switch is also not used by the channel router (socket follows `inapp`). P0 priority events bypass user preferences and always use push + in-app (plus socket when template includes it).

The GET endpoint returns a large server default preference object with keys including `myOrders`, `silentPay`, `newOffers` and channels including whatsapp/email/sms/push/desktop/inapp. The mobile screen merges only recognized client channel IDs but spreads server category defaults into its local category object; its category labels can then coexist with legacy keys. This can mask the mismatch while the UI presents only its own labels.

## Tap behavior and state updates

- The centralized push/toast resolver supports `/orders/{id}`, `/orders/{id}/tracking`, `/orders/{id}/payment`, `/notifications`, `/account…`, `/offers…`, and `/announcements`, with a fallback from legacy type/orderId/category. It no-ops if navigation is not ready and does not queue a tap for later.
- Expo listener and terminated-state handlers call that resolver, but static call-site search found neither handler registration nor cold-start handler invocation. Consequently the resolver exists without an observed app bootstrap hook.
- Tapping an item in `NotificationsScreen` does not call the centralized resolver or use `deepLink`; it only navigates to `OrderDetail` when `meta.orderId` exists, then marks unread items read. Non-order notifications do not navigate based on their deep link. The API also exposes a `track` endpoint but the mobile notifications API has no track mutation, so opened/clicked lifecycle tracking is not wired by this screen.
- `markAsRead` and `markAllAsRead` update server state and emit socket events; socket clients invalidate cached notification queries for multi-device state. Delete is ownership constrained in backend controller. Read errors in the screen are swallowed; mark-all displays an alert.

## Backend notification delivery context

The orchestrator is initialized during backend startup, subscribes to the domain event bus, persists in-app `Notification` records, sends push through the push gateway and emits Socket.IO events independently. Activation of preference filtering is subject to `NOTIFICATION_ORCHESTRATOR_ENABLED`; initialization occurs regardless but channel decision behavior uses the feature flag pipeline only when the handler runs. Push retry and receipt workers are initialized alongside it. Notification REST routes require authentication. Bulk notification routes are mounted under `/api/admin/notifications/bulk` and apply authentication/admin role middleware. Delivery receipts, retries and operational health have backend models/services but no corresponding mobile controls were found in this review.

## Findings to carry into the architecture

1. **Broken/likely unreachable push setup:** token registration/listener/cold-start handlers have definitions but no app call sites; push should be marked `Requires verification` / likely missing initialization until bootstrap is found.
2. **Broken mobile paging:** mobile list uses legacy `/notifications` response while expecting `/notifications/v2` pagination shape; load-more handler itself does not issue a cursor query.
3. **Broken preference category mapping:** client category keys do not match backend router keys, and the UI's socket channel switch is ignored by server channel selection.
4. **Deep-link inconsistency:** push/toast resolver supports structured links, but inbox item tap ignores deepLink and does not track opened/clicked events.
5. **Sensitive diagnostic logging:** Expo and Firebase helper log raw push tokens; remove or redact these logs in a production security pass.
6. **Multi-path notification architecture:** persisted REST inbox, socket delta sync/cache, Expo push, Firebase messaging and legacy notification service coexist. A single runtime-enabled canonical path is not established by static inspection.

## Reviewed source paths

`apps/customer-app/src/api/notificationsApi.ts`, `apps/customer-app/src/api/settingsApi.ts`, `apps/customer-app/src/api/profileApi.ts`, `apps/customer-app/src/screens/notifications/NotificationsScreen.tsx`, `apps/customer-app/src/screens/settings/NotificationPreferencesScreen.tsx`, `apps/customer-app/src/utils/ExpoPushNotificationService.ts`, `apps/customer-app/src/utils/PushNotificationService.ts`, `apps/customer-app/src/utils/notificationDeepLink.ts`, `apps/customer-app/src/services/socketClient.ts`, `apps/customer-app/src/components/NotificationBell.tsx`, `apps/customer-app/src/components/common/Toast.tsx`, `backend/src/domains/communication/routes/notifications.ts`, `backend/src/domains/communication/controllers/notificationController.ts`, `backend/src/domains/communication/services/channelRouter.ts`, `backend/src/domains/communication/services/notificationOrchestrator.ts`, `backend/src/domains/identity/routes/user.ts`, `backend/src/domains/identity/controllers/userController.ts`, `backend/src/domains/user/services/UserProfileService.ts`, `backend/src/services/socketService.ts`, `backend/src/index.ts`, `backend/src/createApp.ts`.
