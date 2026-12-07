# Web state, persistence, cache and async audit

Static source review of the browser app's Redux store, RTK Query, auth token adapter, cart hydration and live admin store updates. No tests or browser runtime calls were performed. This audit is a focused continuation, not a whole-app state coverage claim.

## Store composition and persistence

`frontend/src/store/index.ts` combines `auth`, `cart`, `ui`, and the single RTK Query `api` reducer. It does not register `adminSlice`, although `frontend/src/hooks/useAdminSocket.ts` dispatches `adminActions.updateRiderLocation` for live driver locations. Redux ignores actions for an unregistered reducer, so the `admin.riderLocations` state declared in `adminSlice.ts` cannot be retained by this configured store. Admin order/rider/product socket patches instead update RTK Query caches through `adminApi.util.updateQueryData`; those are a separate mechanism and do not depend on the missing slice.

There is no Redux Persist middleware or general store persistence. Auth state manually reads/writes tokens, user, and auth state to browser `localStorage` in reducer functions. This puts side effects in reducers and stores access/refresh tokens in JS-readable persistent storage. Redux serializability checks are disabled globally. The store's `app/RESET_STATE` branch reconstructs all reducers and attempts to preserve `ui.theme`, but `uiSlice` has no `theme` field in its declared state; theme is outside this slice, and the preservation code falls back to `light` when that property is absent.

`authSlice.getInitialStatus()` uses access-token presence plus auth-state/user flags to choose UNAUTHENTICATED, GOOGLE_AUTH_ONLY, or LOADING; a token does not immediately mean ACTIVE. `setUser` promotes status to ACTIVE if a token exists. `logout` clears the known auth keys but not RTK Query data by itself. `useLogout` separately clears local/session storage, dispatches logout/reset actions, and calls `api.util.resetApiState`; other logout routes need to be checked for equivalent cache cleanup. The RTK Query `logout` mutation clears auth in `finally` but does not reset the API cache.

## Cart state and cache synchronization

`cartSlice` starts empty. Local reducers calculate `total = Σ(price × quantity)` and set `itemCount = items.length`, so `itemCount` means distinct lines, not total units. `setCart` accepts an `itemCount` payload but discards it and again stores the item array length. The local total is an estimate and does not include backend discounts/taxes/fees.

`CartInitializer` calls `useCartPersistence`. That hook only requests `/cart` for an authenticated customer who is not admin, then maps backend items and writes them into Redux. It accepts either `{cart: ...}` or a bare object. Hydration uses `totalAmount` and optional `itemCount`; `setCart` overwrites the latter. There is no guest-cart persistence in this slice. API mutations add/update/remove/clear all invalidate the broad `Cart` tag, so active subscribers refetch rather than receiving granular cache patches. Screens also have their own optimistic/local updates; those must be reconciled against the focused customer-web report.

## RTK Query cache policy and async behavior

The API slice sets `keepUnusedDataFor: 60`, with global `refetchOnFocus` and `refetchOnReconnect` both false. Endpoint tags are mostly broad type-level tags (`Product`, `Order`, `Cart`, etc.) without entity IDs, causing broad invalidation/refetch. `createOrder` invalidates cart, orders, notifications and unread count; address mutations invalidate addresses; profile update invalidates user. The delete-account mutation resets the API cache only after a successful response, while its `catch` intentionally swallows the query-started error locally.

Notifications are the only audited API mutations with substantial optimistic cache patches. `markAsRead`, `deleteNotification`, and `markAllAsRead` patch legacy and cached V2 lists plus unread count, then call `.undo()` on failure. This gives responsive UI but overlapping mutations can make inverse patches restore a stale state after a later successful mutation; there is no serialization/CAS around those local patch sequences. Delete/read mutations invalidate only unread-count tags, relying on optimistic list edits for list consistency. Cached V2 query args are discovered by inspecting RTK Query internal `state.api.queries` entries at runtime.

## Token refresh coordination

`api.ts` delegates requests to `axiosInstance.ts`; comments in `config/api.ts` describe refresh as built into the axios instance. App initialization registers Redux-backed token getter/setter/logout callbacks. Axios request middleware attaches the access token. On 401 with `TOKEN_EXPIRED`, one request refreshes while concurrent failures queue; successful refresh updates Redux and retries queued/original requests, while refresh failure logs out and rejects queued requests. This is a process-local in-memory single-flight queue, not cross-tab coordination. Multiple browser tabs can refresh concurrently. The response interceptor retries only once using `_retry`; network errors are rejected without forced logout.

## Evidence-backed issues and follow-up

1. `adminSlice` is omitted from `combineReducers`, so admin live-location reducer updates are dropped.
2. Cart `itemCount` consistently counts rows, not quantities, and `setCart` ignores the backend-provided count.
3. RTK Query logout clears auth but does not clear API cache; cleanup depends on callers using `useLogout` or account deletion.
4. Token/user persistence in localStorage is synchronous and occurs inside reducers; review the broader XSS/token-storage risk separately.
5. Token refresh single-flight is tab-local only.
6. Broad tags cause broad cache invalidation; concurrent optimistic notification mutations can have stale `.undo()` interactions.
7. Global focus/reconnect refetch is off, though individual screen hook options may override it; enumerate each consumer before claiming stale data behavior.
8. `resetAppState` attempts to preserve `ui.theme`, which the Redux UI slice does not define.
9. API and UI state coexist: the cart is mirrored into both Redux slice and RTK Query cache, while live admin data uses both RTK Query patches and an unregistered slice.

## Reviewed files

- `frontend/src/store/index.ts`
- `frontend/src/store/api.ts` (store policy, cart/order/address/notification endpoints)
- `frontend/src/store/slices/authSlice.ts`
- `frontend/src/store/slices/cartSlice.ts`
- `frontend/src/store/slices/adminSlice.ts`
- `frontend/src/store/slices/uiSlice.ts`
- `frontend/src/hooks/useCartPersistence.ts`
- `frontend/src/hooks/useLogout.ts`
- `frontend/src/hooks/useAdminSocket.ts`
- `frontend/src/api/axiosInstance.ts`
- `frontend/src/config/api.ts`
- `frontend/src/App.tsx`
- `frontend/src/components/CartInitializer.tsx`
- `frontend/src/main.tsx`
