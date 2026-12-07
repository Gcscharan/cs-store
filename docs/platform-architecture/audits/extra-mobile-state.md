# Mobile Redux, persistence, and offline state audit

**Audit type:** bounded static source inspection; no app/device execution.  
**Scope:** customer-app Redux setup, auth bootstrap/token persistence, cart hydration, logout, API cache, and delivery offline state.  
**Conclusion:** multiple sources of truth are active, while two advertised replay mechanisms have no production call site in the inspected tree.

## State owners and persistence

- `src/store/index.ts:19-45` persists root `auth` and `cart` in AsyncStorage and also applies nested `authPersistConfig` and `cartPersistConfig`, each using AsyncStorage. Auth persists status, user, access token, refresh token; cart persists items, total, itemCount. API cache is not persisted (root whitelist excludes it; explicit blacklist lists `api`). UI state is memory-only. This creates multiple AsyncStorage records containing duplicate nested state; storage migration/versioning was not observed in this configuration.
- `src/utils/storage.ts:5-35` uses Expo SecureStore for native and AsyncStorage on web, but silently converts read/write/delete failures into null/no-op. This adapter is used for auth token I/O and some feature data. Redux auth persistence separately writes token fields to AsyncStorage on native, so SecureStore is not the sole token store.
- `PersistGate` delays app content until Redux rehydration (`App.tsx:137-145`); `useAuthBootstrap` then separately revalidates the secure-storage access token against `/auth/me` (`src/hooks/useAuthBootstrap.ts:31-64`).

## Auth state and credential synchronization

- OTP login (`screens/auth/LoginScreen.tsx:116-132`) writes access/refresh tokens directly to SecureStore, then dispatches the same tokens into persisted Redux auth state. Delivery login uses the storage adapter (`DeliveryLoginScreen.tsx:41-51`). Signup OTP (`OTPScreen.tsx:83-118`) and onboarding (`OnboardingScreen.tsx:120-128`) dispatch tokens but do not write them through the secure storage adapter in the audited code. Persistence therefore differs by auth flow.
- Bootstrap (`useAuthBootstrap.ts:33-63`) reads only `accessToken` from SecureStore. On success it dispatches `setTokens({accessToken, refreshToken:null})`, replacing the persisted Redux refresh token with null even if a refresh token exists in SecureStore. API refresh later reads SecureStore. These two stores can disagree.
- Bootstrap clears both secure tokens for every non-OK `/auth/me` response and for any thrown fetch error, then logs out (`useAuthBootstrap.ts:55-63`). A transient outage can therefore be treated like invalid credentials. It does not attempt refresh before clearing.
- The general RTK Query reauth wrapper reads SecureStore, writes refreshed tokens there, and separately dispatches `auth/setTokens` (`src/api/baseApi.ts:70-115`). It does not serialize simultaneous 401 refresh attempts in this file; concurrent requests may race rotating refresh tokens. This needs backend token-rotation semantics/runtime verification.
- Logout is inconsistent. Account, admin dashboard and delivery more-tab clear API state, purge redux-persist storage, dispatch auth logout, and delete SecureStore tokens. `SettingsScreen.tsx:102-120` only deletes SecureStore tokens and dispatches `logout()`. The auth `logout` reducer clears auth only; no logout handler calls `clearCart()` (`cartSlice.ts:52-58`; `clearCart` is used after checkout). In-memory cart can survive sign-out/account switching. Purging persisted storage does not reset the current Redux cart reducer state.

## Cart state versus API cache

- The persisted cart slice derives `total = Σ(price×quantity)` and `itemCount = Σ(quantity)` (`store/slices/cartSlice.ts:18-20,24-85`). Server cart API has a separate RTK Query cache (`api/cartApi.ts:4-37`). `CartScreen.tsx:111-151` renders items from Redux but reads query data as `data.cart`; the generated query type declares `{items}`. It only hydrates Redux when that nested `cart` value exists.
- Quantity and remove actions optimistically mutate Redux before request (`CartScreen.tsx:177-208`). On failure they call `refetch()` but do not explicitly roll back the optimistic Redux state. A later query effect may resync only if it receives the expected nested cart response shape. Persisted item totals can consequently remain stale after a failed/offline mutation or shape mismatch.
- Home and product screens directly dispatch cart slice mutations, while cart screen has RTK Query mutations. No common action layer or central server reconciliation was found in the traced consumers. Some product/home handlers also use add-to-cart APIs, creating local/server divergence risk.
- The entire RTK API reducer is not persisted, so after restart there is no API cache authority; Redux persisted cart can render until a cart query successfully hydrates it.

## Offline queues and delivery state

Three delivery/location offline mechanisms coexist:

1. **`useActionQueue` (active in `DeliveryHomeTab`)** persists serializable actions to `@delivery_action_queue`, FIFO sorts on replay, guards state transitions, checks current order status, retries network errors with exponential backoff, and drops actions after a 2-hour TTL, 5 retries, or a 50-entry cap (`hooks/delivery/useActionQueue.ts:7-12,130-182,235-348`; `screens/delivery/DeliveryHomeTab.tsx:67-70,278-310`). It reconstructs API handlers from action names and stable idempotency keys. Oldest actions are discarded on queue overflow.
2. **`offlineMutationQueue` + `useOfflineQueueReplay`** (`services/offlineMutationQueue.ts`, `hooks/useOfflineQueueReplay.ts`) claims a persisted delivery mutation queue and replays on a connectivity false→true edge. Static search found no production enqueue caller and no invocation of `useOfflineQueueReplay`; therefore this implementation appears dormant. It also only retries network errors by incrementing a counter with no max exhaustion in the replay hook. If mounted later, queues present at initial online mount will not replay until an offline→online transition.
3. **`offlineQueue` for background location** (`services/offlineQueue.ts`) is enqueued from `tasks/backgroundLocationTask.ts:83-97`, but its singleton requires `init(executor)` to load persisted actions and attach NetInfo; no `offlineQueue.init(...)` call site was found under app source. As written, the background queue can accumulate in its in-memory instance and persist, but replay listener/executor activation is unproven and appears absent. The foreground delivery queue and location queue use different keys, schemas, retry policies and executors.

`useActionQueue` is the only confirmed mounted delivery action queue. It loads AsyncStorage asynchronously in a hook effect and queues actions from `DeliveryHomeTab`; mobile route screen also owns a separate `STORAGE_OFFLINE_Q` delivery queue (see `DeliveryRouteScreen.tsx` and its dedicated delivery audit). State transition maps and server order statuses also have separate client/backend forms. These are not consolidated.

## Other persisted state

- Delivery route ordering/current-order flags are stored in AsyncStorage by `useRouteArrangement`; attempt counts are stored by `useAttemptTracker`; delivery socket event timestamps are stored separately. These client-owned snapshots can lag server status and rely on screens/hooks to reconcile.
- Pending payment tracking stores order ID/timestamp directly in AsyncStorage (`components/common/PendingPaymentTracker.tsx`); RTK API state is memory-only. This is a separate recovery channel from Redux and SecureStore.
- Search recents use adapter-backed storage in SearchScreen and another `recentSearches` AsyncStorage helper with a different key/limit/case behavior; this is duplicated but not a security-sensitive state source.

## Confirmed findings

1. Native access/refresh credentials are duplicated into AsyncStorage by redux-persist while SecureStore is also used; several auth flows write only Redux, not SecureStore.
2. Bootstrap removes credentials on any fetch/network exception and clears the Redux refresh token on successful bootstrap.
3. Logout implementations disagree; cart reducer data is not cleared by auth logout and can survive in-memory account changes.
4. Cart view combines persisted Redux items with RTK Query response and has optimistic writes without direct rollback; it expects `data.cart` while API type declares `{items}`.
5. There are at least three distinct offline queue systems. `useActionQueue` is active; the generic location queue lacks an observed initializer; offline mutation replay lacks an observed enqueue caller or hook mount.
6. Redux persistence includes whole user data and auth tokens in unencrypted AsyncStorage; data minimization and migration strategy are not evident.

## Verification still needed

- Run native/device tests to establish SecureStore and AsyncStorage behavior across iOS/Android/web and cold-start timing.
- Trace all login/signup/onboarding methods to verify every token write path and refresh rotation behavior.
- Confirm whether app bootstrap should refresh on transient API errors rather than clear credentials.
- Trace every logout/delete path and account-switch flow, including RTK cache reset and cart identity ownership.
- Confirm which delivery queue is canonical, wire or retire dormant queues, and establish server idempotency and retry exhaustion behavior.
- Verify `CartScreen` network response shape at the mounted backend and test failed mutation/refetch/hydration state.

## Reviewed source paths

See `extra-mobile-state-coverage.json` for the source list and explicit pending items.
