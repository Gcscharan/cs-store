# Mobile startup and platform initialization audit

Static source inspection only; no device/build/runtime behavior was exercised. Scope is the app entrypoint, store persistence, API/storage bootstrap, telemetry/error setup, feature flags and connectivity gate. This is a bounded audit and does not cover all native config or every startup service.

## Startup path

`apps/customer-app/index.ts` loads the Sentry compatibility polyfill, Expo dev client, gesture handler, registers `backgroundLocationTask.ts`, imports `App`, then calls Expo `registerRootComponent`. `App.tsx` loads the same polyfill again (module caching makes the second import normally inert), initializes native screens, conditionally initializes Sentry, disables production console methods, configures Google sign-in if its public client ID exists, then mounts the component tree:

`Provider(store) → PersistGate(LoadingScreen) → SafeAreaProvider → ErrorBoundary → AppContent`.

`AppContent` starts `useConnectivityCheck` and `useAuthBootstrap`, initializes the socket client, then reacts to auth status by fetching feature flags and conditionally connecting sockets. It also registers push notifications/listeners independently. While connectivity is initially checking, it shows a full-screen loading page; after the first check, failure is non-blocking and an offline/backend banner is displayed. Authentication `LOADING` also holds the loading page.

## Persistence and auth bootstrap

The Redux store persists only auth and cart. Both nested persist reducers and the root persist reducer use `AsyncStorage`. Auth whitelist includes `status`, `user`, `accessToken`, and `refreshToken`. This conflicts with the separate `utils/storage.ts` abstraction, which uses `expo-secure-store` on native for token get/set/remove (AsyncStorage on web). Consequently code paths using the abstraction and Redux persistence may store/read different copies; persisted auth tokens/user are stored in AsyncStorage despite SecureStore being installed and used by API helpers. This is a verified configuration mismatch, not a claim that all auth flows use one store.

`useAuthBootstrap` runs on idle after `PersistGate` rehydrates. It reads access token via `storage`, calls `/auth/me` without an explicit timeout, sets authenticated status on success, and removes both tokens for non-OK responses and any thrown error. Thus transient network failures during bootstrap are treated as invalid credentials and clear the saved session. It writes the Redux auth status but uses refresh token `null` when reconstructing token state from a successful `/auth/me` response.

## API URL and retry behavior

`baseApi.ts` requires `EXPO_PUBLIC_API_URL` in production and throws at module initialization if absent. Development falls back to a developer `.local` host. The configured URL is logged. `axiosBaseQuery` reads bearer token through `storage`, sends JSON headers and the ngrok skip-warning header, defaults to 15s timeout, and retries GET/HEAD and keyed mutations on network/5xx up to three retries with 1s, 2s, and 4s delays. Non-idempotent mutations are not retried. A separate 401 reauth wrapper posts refresh token, persists replacements via `storage`, dispatches Redux tokens, and retries the original request. Auth/token refresh logic is also present in other client modules, so shared ownership should be reconciled outside this slice.

## Connectivity gate

`useConnectivityCheck` first calls `${BASE_URL}/health` with an 8s timeout; if fetch throws, it tries a root `/health` URL. A non-OK health response does not trigger the root fallback. Initial failure flips `isChecking` false and begins 45-second retries; retry errors do not re-block the interface. Manual retry makes a separate request path with duplicated handling. The hook logs URL, response/error information and analytics events; analytics silently drops events if Firebase has not been initialized. A failed initial connectivity result still allows the app after the check completes.

## Feature flags

Mobile declares seven flags, all defaulting true: socketEnabled, paymentRecovery, realtimeTracking, offlineQueue, kycEnabled, upiVerificationRequired, sentryEnabled. It loads cached AsyncStorage values, then calls public `GET /api/config/feature-flags` with a 5s AbortController and bearer token when available. Cache TTL is 5 minutes; failure falls back to cache/defaults. Backend mounts this public endpoint from `createApp.ts` and keeps mutable flag state in process memory; admin writes require auth/admin but are not durable across process restarts or shared between instances. In the inspected app source, `featureFlags.get('socketEnabled')` is the only runtime use; the other six values do not gate the related client features. `sentryEnabled` is not consulted: Sentry initialization and exception capture depend on DSN presence and `!__DEV__`.

## Error reporting and crash handling

Sentry wrapper lazily requires `@sentry/react-native` and becomes no-op if unavailable. App initializes Sentry before React only if `EXPO_PUBLIC_SENTRY_DSN` is set and `!__DEV__`, with environment hardcoded production, trace sample rate 0.2 and automatic sessions. The same DSN/development test gates user context and boundary exception capture. Console is disabled afterward in production, so the initialization failure catch cannot emit to console once that override has run only for failures occurring later; initialization occurs before the override. Feature flag sentryEnabled has no effect.

The React error boundary logs a Firebase analytics crash event with error name/message/component stack, sends exception to Sentry when configured, and offers a local reset. The global polyfill suppresses a set of substring-matched errors in LogBox, global fatal handler and unhandled-rejection tracker. Broad terms such as `no longer available`, `Call to function`, and `has been rejected` can suppress unrelated errors if those phrases appear in their text; no observed runtime incidence was assessed.

## Additional startup side effects

Push registration and notification listeners run at app-content mount regardless of auth state; cold-start notification handling follows registration. Socket client is initialized unconditionally, but connection depends on ACTIVE auth and `socketEnabled`; logout disconnects. The App effect cleanup disconnects socket on status changes as well as unmount.

## Source references reviewed

- `apps/customer-app/index.ts`
- `apps/customer-app/App.tsx`
- `apps/customer-app/src/store/index.ts`
- `apps/customer-app/src/store/slices/authSlice.ts`
- `apps/customer-app/src/utils/storage.ts`
- `apps/customer-app/src/api/baseApi.ts`
- `apps/customer-app/src/api/axiosBaseQuery.ts`
- `apps/customer-app/src/hooks/useAuthBootstrap.ts`
- `apps/customer-app/src/hooks/useConnectivityCheck.ts`
- `apps/customer-app/src/config/featureFlags.ts`
- `apps/customer-app/src/utils/sentry.ts`
- `apps/customer-app/src/utils/sentryPolyfill.ts`
- `apps/customer-app/src/components/common/ErrorBoundary.tsx`
- `apps/customer-app/src/utils/analytics.ts`
- `apps/customer-app/app.json`
- `backend/src/createApp.ts`
- `backend/src/routes/featureFlagsApi.ts`

## Unresolved verification items

1. Determine production storage authority for access/refresh tokens and whether redux-persist should avoid serializing credentials to AsyncStorage.
2. Distinguish 401/invalid token from temporary network/server errors during `/auth/me` bootstrap; current catch clears credentials.
3. Confirm every mobile feature flag has an intended consumer and whether server flags should be persisted/shared across backend processes.
4. Verify all fallback/API URL paths across physical Android, iOS and release builds; module-load throw behavior was not executed.
5. Review whether broad global error suppression is safe with current Expo/RN error signatures.
6. Check startup race behavior among PersistGate, auth bootstrap, connectivity, push registration, notification cold-start routing and socket initialization on device.
7. Trace remaining native permissions, splash screen, lifecycle, localization async readiness and Sentry native release/upload configuration.
