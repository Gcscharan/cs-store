# Cross-platform authentication and security crosswalk

**Review type:** static source inspection only; no live login, OAuth callback, API, or token was exercised. The three application surfaces do not share one token-management implementation.

## Active implementation map

| Surface | Credential storage | Request token source | Refresh path | Logout behavior |
|---|---|---|---|---|
| Web React app | `frontend/src/store/slices/authSlice.ts` writes access and refresh JWTs to `localStorage`. | Redux token getter registered in `frontend/src/App.tsx`; Axios request interceptor adds bearer token. | `frontend/src/api/axiosInstance.ts` serializes concurrent 401 refresh requests and retries after success; separate `authClient.ts` and delivery page helpers also invoke refresh. | Some screens use local cleanup. Backend revocation only occurs if `/auth/logout` is explicitly called; reviewed web store API mutation exists, but no `useLogoutMutation` consumer was found in production source search. |
| React Native app (native) | API helper `storage` uses Expo SecureStore, while Redux Persist separately writes `auth.accessToken` and `auth.refreshToken` to AsyncStorage. | `axiosBaseQuery` reads from `storage`; some other code paths directly use AsyncStorage or Redux. | `baseApi.ts` refreshes after any 401 independently per request. The auth bootstrap makes `/auth/me` and clears tokens on any non-OK response or thrown network error, without trying refresh. | Account/settings/admin/delivery screens clear local state and tokens; no production `/auth/logout` mutation consumer was found. |
| React Native app (web target) | `storage` maps to AsyncStorage (web implementation), and Redux Persist also stores auth state. | Same axios base query. | Same independent refresh wrapper. | Same local-only paths. |

## Findings

### 1. Native token storage has two copies with different protection

`apps/customer-app/src/utils/storage.ts:5-34` uses SecureStore on native platforms, but `apps/customer-app/src/store/index.ts:19-30` separately persists `status`, `user`, `accessToken`, and `refreshToken` using AsyncStorage. The authenticated API helper reads SecureStore, but persisted Redux hydration may contain a different token copy; native AsyncStorage is not the SecureStore boundary. Writes/removals in the storage helper swallow errors, so callers can dispatch state changes even when credential cleanup or refresh-token replacement failed. The web build of that helper uses AsyncStorage as well.

**Impact:** token confidentiality and state consistency depend on which of two copies a code path reads. Logout/rotation can leave stale credentials when best-effort storage operations fail. The architecture should identify one authoritative credential store per platform.

### 2. Mobile session restoration can sign a user out during a temporary outage

`useAuthBootstrap` (`apps/customer-app/src/hooks/useAuthBootstrap.ts:31-64`) checks for an access token, calls `/auth/me`, and removes both credentials for every non-OK response and every thrown error. It does not attempt the refresh endpoint first. A transient network failure therefore has the same local result as a revoked/invalid token. In contrast, `baseApi.ts:67-115` contains refresh-on-401 behavior, but it operates only after a later RTK query and does not protect startup bootstrap.

### 3. Mobile refresh is duplicated and can race

The mobile `baseApi.ts:63-118` attempts refresh for every 401 and has no shared in-flight refresh queue or expiry-code check. Multiple requests can refresh simultaneously. `axiosBaseQuery.ts:74-138` independently retries GETs up to three times and does not provide cross-request coordination. The web Axios interceptor (`frontend/src/api/axiosInstance.ts:78-177`) does queue refresh requests and only refreshes `401 TOKEN_EXPIRED`, but refresh logic is also duplicated in `frontend/src/utils/authClient.ts` and delivery-related code.

Backend `/auth/refresh` (`backend/src/domains/identity/controllers/authController.ts:548-603`) checks blacklist state and signs a replacement refresh JWT, but the reviewed handler does not blacklist the presented token or persist a one-time token family. Parallel or replayed refreshes can therefore produce multiple valid refresh tokens until expiry (default seven days in controller constants). Redis errors fail open in the refresh blacklist check. This does not behave like strict single-use rotation.

### 4. OAuth credentials and identity fields travel in the callback URL

`googleCallback` (`backend/src/domains/identity/controllers/authController.ts:700-749`) redirects with the onboarding JWT or, for existing accounts, access and refresh JWTs in query parameters. The onboarding redirect also includes email, name and avatar. `frontend/src/pages/OAuthCallbackPage.tsx:17-50,59-110` reads these parameters and dispatches credentials; active account callback logs a token prefix and the `/auth/me` response. URL query credentials may be retained in browser history and may be exposed through URL logging, screenshots or referrer/reporting paths. The callback does not visibly scrub query parameters before proceeding.

### 5. Logout revocation is not connected to common client logout paths

Backend logout (`backend/src/domains/identity/routes/auth.ts:56-57`, controller `authController.ts:605-650`) requires a currently valid access token; it blacklists that access token and a refresh token only if the client includes it in the body. Mobile logout handlers reviewed in account/settings/admin/delivery screens dispatch local logout and remove local tokens; they do not call the exported `useLogoutMutation`. The web API slice defines a logout mutation in `frontend/src/store/api.ts:174-190`, but the production tree search did not find a consumer. Axios refresh failure also dispatches local logout only. Thus server-side token revocation and client-local cleanup are separate, and common client flows appear to perform only the latter.

### 6. Backend auth and client assumptions use different identity state stores

Access middleware (`backend/src/middleware/auth.ts:89-131`) checks Redis blacklist, verifies the JWT, and reloads the user/role from `IdentityRepository` (PostgreSQL); Redis failure lets verification continue. Auth controllers issue tokens from signup/login/OTP paths and some code uses Mongo user records while OAuth/mobile Google paths use `IdentityRepository`. Existing scoped reports also identify this Mongo/PostgreSQL identity split and divergent account-deletion endpoints. A record that exists in one store but not the other can therefore be accepted by one auth flow and rejected by token middleware or refresh. Provisioning/deletion parity is an unresolved consistency invariant.

### 7. Role and account lifecycle guards are server-side, but auth-only onboarding is a separate token class

`authenticateToken` checks account existence/deletion/suspension and refreshes role from the repository. `requireRole` then compares that stored role (`auth.ts:155+`). OAuth onboarding instead issues `authState=GOOGLE_AUTH_ONLY` credentials and protects onboarding routes with `authenticateGoogleAuthOnly` (`routes/auth.ts:59-60`). This distinction is sound in the middleware design, but callers must not treat an onboarding token as a regular active-user token. Client state tracks this separately; restore/bootstrap behavior and the URL transport need verification.

### 8. CORS setup has multiple policy definitions

`backend/src/createApp.ts:40-73` installs its own allowed-origin policy, allowing requests with no origin and broad local/private HTTP origins in non-production. `backend/src/middleware/security.ts:459-487` exports a second `corsOptions` definition with a different origin list. The active createApp path is the source of behavior for the reviewed app assembly; confirm alternate server entrypoints do not use the other policy. Native clients omit an Origin header, so CORS does not provide authorization for those calls.

## Source coverage ledger

This report compares auth-related client and backend paths only; it is not a complete application security audit. Paths and inspected sections are listed in `extra-auth-security-crosswalk-coverage.json`. Existing agent reports contain adjacent OTP and permission findings; avoid double-counting their files as this crosswalk's independent review.

## Unresolved verification

1. Enumerate every production call site for logout and determine whether server revocation is reached.
2. Confirm native Redux Persist actually writes JWT copies on production builds and determine precedence during rehydration.
3. Verify URL token removal/history cleanup and whether frontend hosting/logging/referrer policy exposes callback query strings.
4. Confirm store and refresh-token policies across Mongo and PostgreSQL identity writes, suspension, deletion, and account linking.
5. Verify refresh-token replay/parallel refresh behavior and define the intended rotation/revocation policy.
6. Confirm which CORS configuration is used by every server entrypoint and deployed environment.
