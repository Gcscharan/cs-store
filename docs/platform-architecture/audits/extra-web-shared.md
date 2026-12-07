# Shared web components, hooks, contexts and utilities audit

Static source inspection of selected cross-cutting frontend code. This is a bounded sub-audit, not a completeness claim. Companion ledger: `extra-web-shared-coverage.json`. No tests or app runtime were run.

## Cross-cutting behavior and source trace

### Runtime configuration and API calls

- `frontend/src/config/runtime.ts:1-62` normalizes `VITE_API_URL` by trimming quotes, stripping a mistakenly included `VITE_API_URL=` prefix, trailing slash and trailing `/api`. In dev, known localhost backend URLs collapse to same-origin Vite proxy (`API_BASE_URL=""`); production throws if no API URL. `toApiUrl()` preserves absolute URLs, normalizes `/api` paths and prefixes relative API paths. This means callers that bypass this helper can use a different origin/path behavior. The module logs the API base URL at startup.
- `frontend/src/config/api.ts` re-exports the Axios instance (token refresh interceptor) while RTK Query in `store/api.ts` has separate refresh logic. `publicApi.ts` creates a second Axios client with `withCredentials:false`. `utils/api.ts` uses bare fetch; `utils/apiClient.ts` has a third retrying fetch wrapper. These are separate transport/error/auth policies, not a single shared client.
- `utils/apiClient.ts:16-21,50-133` defaults to 3 retries, 1s exponential base delay, 30s timeout and retries network errors plus 408/429/500/502/503/504. `apiFetch` sets `ngrok-skip-browser-warning`; it retries any method when configured/default (including POST), so callers can repeat non-idempotent operations without an idempotency key. It converts exhausted responses into `ApiError`. `SubmissionGuard` prevents same-key overlap only in process memory.
- `config/featureFlags.ts:1-12` defines only a refunds UI flag, default enabled; invalid env values fall back to default true. The flag is read once with `useMemo` in `OrderDetailsPage`, so it is a presentation gate rather than backend authorization.

### Auth/session bootstrap and cleanup

- `components/AuthInitializer.tsx:25-100` validates persisted `LOADING` token using profile query; 401/403/404 dispatch logout. Any other non-auth error sets status to `UNAUTHENTICATED` to unblock rendering and marks itself validated, so a transient network/server error does not immediately retry and the UI can render guest state despite stored token values. Success stores user and sets ACTIVE. `GOOGLE_AUTH_ONLY` skips profile fetch.
- `utils/authClient.ts:35-61,87-139` centralizes refresh, coalesces concurrent refresh via `refreshInFlight`, sends stored `refreshToken`, updates localStorage/Redux, and on failure logs out, closes Razorpay if open, alerts and redirects to `/login`. `ensureAccessTokenFresh` does not refresh an unexpired token and otherwise refreshes. `authFetch` adapts Axios outcomes to Fetch-like response objects; it returns a synthetic 500 on exceptions lacking status.
- A second `hooks/useTokenRefresh.ts:1-18` calls `/api/auth/refresh` with no request body and stores only `accessToken`; it is used by `DashboardPage` and `ProductSection`, unlike the central refresh client. Whether the backend supports bodyless refresh and how refresh-token rotation is preserved require verification. This creates distinct refresh behavior.
- `useLogout.ts` attempts backend token revocation before local cleanup, then removes a hardcoded list of auth/cart/address keys, clears sessionStorage and Redux/API state. If backend fails, client cleanup continues; server-side revocation is then not confirmed. `utils/authUtils.ts:36-50` separately resets Redux and RTK Query cache but does not itself enumerate/remove localStorage despite its docstring.

### Cart persistence

- `hooks/useCartPersistence.ts:13-23` queries backend cart only for authenticated customer role (and not `isAdmin`). `CartInitializer` calls the hook globally, while Cart and Checkout pages also call it directly. RTK Query caching may deduplicate requests, but repeated hook instances still subscribe.
- On success it maps `productId._id || productId`, name/price/quantity/image and sets Redux total/itemCount from backend `totalAmount`/`itemCount` (`:25-47`). Fallback `|| 0` conflates an absent value with a legitimate numeric zero. This hook has no guest-cart merge/sync path; that behavior is outside this file.

### Address and delivery pricing helpers

- `utils/deliveryFeeCalculator.ts:17-38` duplicates warehouse coordinates (17.0956, 80.6089) and server-like fee constants: free threshold ₹2,000; ₹25 through 2km; ₹35-to-₹60 linear through 6km; ₹60+₹8/km thereafter. Client calculates straight-line Haversine (`:40-66`), rounds distance to 0.01km, and does not apply the backend ₹150 cap. Server uses road distance/provider fallback and a cap. Thus this helper is a display estimate, not a reliable server quote.
- Address coordinates with lat/lng zero or falsey are treated as invalid and return fee 0, `requiresAddress:false`, `isFreeDelivery:false` (`:95-115`); backend coordinate validator allows zero. If distance is NaN/negative it returns an artificial ₹500 penalty (`:133-149`).
- `isDeliveryAvailable(_pincode)` returns true for every pincode (`:258-265`). More importantly, `calculateDeliveryFeeForPincode` fabricates one Hyderabad coordinate for every pincode and computes distance from Tiruvuru regardless of the input (`:303-327`). It uses no geocoder; outputs a fee unrelated to the supplied pincode and declares all pincodes available. `DeliveryFeeDisplay` uses this shared helper, so it must not be interpreted as a serviceability quote.
- `utils/priceCalculator.ts:25-90` calculates display GST at fixed 18%, zero discount, and cart total from item quantity/price; its comments state backend GST is authoritative and per-product rates may differ. `itemCount` is sum of quantities here, while other backend/cart surfaces sometimes use line count; downstream count meaning needs reconciliation.
- `utils/addressManager.ts` persists a second address collection under `localStorage.addresses` with timestamp IDs and performs local-only CRUD/default toggles. This is distinct from the API-backed address system. `useLogout` deletes this cache key, but server address CRUD does not necessarily pass through this helper.

### Pincode validation

- There are overlapping validators. `utils/pincodeValidator.ts:2-57` treats numeric ranges 500000–534000 as AP and 500001–509999 as Telangana (the latter is subsumed by the former), then maps most values in broad ranges to generic cities. It is a format/region heuristic, not postal-code existence or actual serviceability.
- `utils/pincodeValidation.ts:147-191` uses an in-memory unbounded cache with no TTL, calls `https://api.postalpincode.in/pincode/{pin}` (no timeout/abort in this function), treats any postal code whose state is Andhra Pradesh or Telangana as deliverable, then falls back to hard-coded state ranges (`:272+`). That rule means postal existence/state is being treated as merchant delivery serviceability. `PINCODE_CORRECTIONS` changes city label only. API responses are cached indefinitely for the page lifetime.
- `CheckDeliveryAvailability.tsx:24-93` first applies the coarse local validator then calls shared `getPincodeInfo`; on API result it computes city/state again using a different coarse mapper instead of using returned city/state. `PincodeInput` calls `usePincodeValidation`, which imports `validatePincode` from workspace shared-utils, creating yet another source of truth. Shared utility implementation is under `packages/shared-utils`; this report focuses on frontend consumers and notes the package as a further audit dependency.

### Realtime and rider location

- `useCustomerLiveTracking.ts:38-55,90-154` creates authenticated Socket.IO connection, joins order room on connect, consumes `order:location:update`, stops for DELIVERED/CANCELLED/REFUNDED and has polling fallback. Fallback fetches `/api/orders/:id/tracking` every 15s when visible (5s hidden retry delay), stops itself if socket updates arrive, and stores last coordinates in sessionStorage for up to five minutes (`:180-245,270-298`). Server kill switch/route gates must be checked independently; cache can show stale coordinates marked stale up to configured threshold.
- `useAdminLiveTracking.ts:63-130` joins `admin_room` with userId defaulting to literal `admin`, filters optional driver/route IDs client-side and marks stale by elapsed age. It trusts numeric coercion of coordinates without bounds validation. Socket room authorization is server responsibility.
- `useOrderWebSocket.ts:45-123` runs only for admin role, joins same admin room and listens for order status. It also logs every socket event/payload unless `VITE_DEV_LOW_POWER=true`; in normal builds that flag defaults to verbose. Payloads may include business/customer data; production logging/redaction and build-time setting should be verified.
- `useLiveLocationTracker.ts:20-26,230+` sets client location policy: max accuracy 50m, minimum movement 10m, speed ceiling 120km/h, send throttle 3s. It fetches current route, only tracks when token + on-duty + enabled and sends to `/api/delivery/location`; failed sends use `saveOfflineAction`. This is separate from server/mobile-native delivery trackers and source-specific thresholds need not match them.
- `utils/offlineSync.ts:17-57,202-305` uses IndexedDB `DeliveryAppDB` and global online/offline listeners. It retries up to three times, then deletes failed work. Supported action routes are `PUT /api/delivery/orders/:id/status` and `PUT /api/delivery/location`; `order_complete` is silently deleted as a successful no-op (`:258-287`). It reads `auth.tokens.accessToken` from localStorage (`:307-319`), while central auth uses top-level `accessToken`/`refreshToken`; this schema mismatch can cause queued sends to fail as “No auth token available” and eventually be discarded. It adds no explicit idempotency header, action ordering guarantee, stale-location coalescing, or dead-letter export.

### Contexts, localization and display

- `CurrencyContext.tsx:32-49` defaults to USD and allows USD/INR/EUR/GBP but only changes display symbol; it does not convert values. `formatPrice` uses two decimals. A persisted preference may therefore show `$` for rupee-denominated prices unless UI switches to INR. localStorage access on set is unguarded.
- `LanguageContext.tsx:35-65` supports en/te/hi, persists preference, falls back to English then raw key; parameter replacement replaces only the first occurrence per parameter. localStorage access is unguarded and saved value is cast without runtime allowlist. `ThemeContext.tsx` is an empty module (`export {}`); `ThemeInitializer` returns null. Do not infer active theme preference from filenames.
- `CartFeedbackContext` and `OtpModalContext` provide UI coordination; OTP modal guards against authenticated/loading/repeated opens and auto-closes after auth. `ThemeInitializer` has no behavior.

## Implementation connections and known gaps

- `useCustomerLiveTracking` is consumed by `OrderTrackingPage`; `useAdminLiveTracking` by `AdminRouteMapPage`; `useOrderWebSocket` by admin order pages; `useLiveLocationTracker` by `EnhancedHomeTab`; `useCartPersistence` is used by Cart/Checkout and `CartInitializer`.
- Direct client pincode fee helper does not use real pincode coordinates or serviceability. Server quote/order price should be authoritative.
- Several client APIs coexist: RTK Query, Axios interceptors, a public Axios instance, bare fetch and retry wrapper. Retry-safe/idempotent semantics must be audited at each caller.
- Offline queue route contract/token shape and disposal of unsupported events need reconciliation against mounted backend routes and current auth storage.
- UI-only refunds flag is not access control. API permission checks remain backend responsibility.
- Localization/currency/theme consumers were not checked exhaustively; notably no production consumer of `useCurrency` was found in the searched web app slice, while `LanguageContext` is used in multiple pages/components.

## Reviewed source ledger summary

Deeply inspected selected code in 37 first-party files (see `extra-web-shared-coverage.json` for exact paths). The web shared folders contain many more components, hooks and helpers; the coverage ledger lists only the bounded review and explicit pending files. Tests, generated build output, `node_modules`, binary media, and third-party package sources were excluded. The shared-utils package source was consulted only to locate imported helper ownership and requires its own full audit.
