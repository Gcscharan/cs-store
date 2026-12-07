# Mobile authentication, onboarding, and session audit

**Scope:** static review of the React Native app's app bootstrap, customer OTP/login/signup/onboarding, Google sign-in component, token storage/refresh, and delivery login. **Runtime status:** not exercised; no live auth provider or backend requests were made. Paths and line references are relative to the repository.

## Entry and auth-state routing

`App.tsx:53-60` configures Google Sign-In only when `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` exists. `AppContent` runs `useAuthBootstrap()` (`App.tsx:62-67`), after `PersistGate` has rehydrated Redux (`App.tsx:135-145`). The bootstrap hook reads `accessToken` from `storage`, asynchronously calls `GET ${BASE_URL}/auth/me`, then dispatches ACTIVE/user/token state (`hooks/useAuthBootstrap.ts:31-69`). `RootNavigator.tsx:173-225` maps LOADING to the loading screen; GOOGLE_AUTH_ONLY to onboarding; ACTIVE to role-selected Admin, Delivery or Customer app; otherwise it mounts Login, Signup, OTP, Onboarding and delivery auth screens.

`AuthNavigator.tsx` and `GoogleSignInButton.tsx` have no source imports outside their own files in the non-test app tree (source search). The active root navigator in `RootNavigator.tsx` directly declares the auth screens, and no production source use of the Google button was found. Their code is present but reachability is unproven; do not count Google login as an active user-facing flow from file presence alone.

## Customer phone OTP and registration

- Login `LoginScreen.tsx:43-80` requires `phone.length===10`, posts `sendOtp({phone})`, starts a 30-second client resend timer, and shows development OTP in an in-app toast only when `__DEV__` and response includes `otp`. It logs the raw phone and full send response to console (`:49-51`), and error data/status on failure (`:74-78`).
- Android OTP SMS retrieval is enabled with `RNOtpVerify` while OTP step is active (`LoginScreen.tsx:82-95`); it extracts `\d{4,6}`. Login auto-submits only at exactly six digits (`:97-102`), so a 4- or 5-digit extracted code will not auto-submit. Manual OTP failures clear input and refocus (`:135-140`).
- Existing-user OTP success stores access and optional refresh token in `SecureStore`, then sets Redux token/user/status ACTIVE (`LoginScreen.tsx:104-133`). New-user result navigates to onboarding (`:108-114`).
- Signup validates name, email and 10-digit phone client-side (`SignupScreen.tsx:38-45`), sends OTP with phone and name (`:53-73`), and navigates with `signupEmail` in route params (`:75-80`). The OTP screen does not include `signupEmail` in the `signup()` request (`OTPScreen.tsx:87-108`; the API type at `authApi.ts:70-76` accepts only name and phone). The required email therefore appears dropped after OTP; persistence needs backend confirmation.
- OTP screen signup does `verifyOtp` and then a separate `signup` mutation (`OTPScreen.tsx:87-99`), creating a multi-request boundary. If the first request succeeds and the second fails, user can be verified but not logged in/created from this client attempt; retry/idempotency behavior needs backend reconciliation. It dispatches tokens/user/status after a 500ms timer but does not write either token to `storage`/SecureStore (`:110-118`). The auth API base query reads token only from `storage`; cold-start bootstrap also reads that storage. Thus this screen's successful path depends on Redux-persist's duplicate token copy for UI state, but does not establish the storage token expected by requests/bootstrap.
- OTP screen's resend control is disabled until its 60-second timer completes, but it has no `onPress` handler and no resend mutation invocation (`OTPScreen.tsx:172-179`). Login's inline OTP view does have a resend action.
- Both login's inline OTP flow and shared OTP screen implement separate OTP state/timers and submission behavior; the two paths differ (30s vs 60s, different storage behavior, and signup-only branch).

## Google auth and profile onboarding

`GoogleSignInButton.tsx:28-65` checks Play Services, obtains Google user info/ID token, posts it to `/auth/google-mobile`, and dispatches tokens for existing users (`:87-99`). It logs serialized `userInfo` and full backend response (`:39-40`, `:59-61`); those objects may include an ID token, personal profile fields, and bearer/refresh tokens. Logs are not guarded by `__DEV__` here. This is a credential/PII exposure risk if console output reaches device logs or telemetry.

For new Google users, component navigates with `onboardingToken`, email, name and avatar (`:67-83`). However, `OnboardingScreen` does not read its route params (`screens/auth/OnboardingScreen.tsx:27-42`); auth API calls attach only the access token obtained by `storage` (`api/axiosBaseQuery.ts:67-95`). The new-user branch does not persist the onboarding token or set GOOGLE_AUTH_ONLY/user state. `verify-onboarding-otp` and `complete-onboarding` routes are protected by `authenticateGoogleAuthOnly` (`backend/src/domains/identity/routes/auth.ts:59-60`, endpoint declarations at `:67-69`, Google route at `:105`), so this UI-to-server credential handoff appears incomplete. This is an unreachable component as currently searched, so treat as a confirmed wiring gap in present code plus an unresolved production activation question.

The phone-number onboarding screen validates a 10-digit Indian mobile number, checks whether it already exists, sends OTP, verifies OTP, then completes onboarding (`OnboardingScreen.tsx:58-107`, `:109-131`). It requires OTP verification before profile submission. However, `completeOnboarding` returns tokens and the screen only dispatches them into Redux, not `storage` (`:120-127`), matching the cold-start/API-token issue above. Full registration policy and onboarding-token auth must be reconciled with backend middleware.

## Token persistence, refresh, and bootstrap behavior

There are two token persistence mechanisms:

1. `utils/storage.ts:5-35`: SecureStore on native; AsyncStorage on web; all read/write/delete errors are silently swallowed (read returns null).
2. Redux-persist: root auth slice whitelists `status`, `user`, `accessToken`, and `refreshToken` into AsyncStorage (`store/index.ts:19-30`), including native devices. This keeps a second, unencrypted token copy despite the SecureStore wrapper.

`baseApi.ts:53-117` attaches stored token; any 401 loads refresh token and POSTs `/auth/refresh`, stores rotated tokens, dispatches Redux update, retries original request. If no refresh token or refresh fails, it removes tokens and dispatches logout. No shared refresh mutex is visible, so simultaneous 401s may initiate parallel rotations; provider rotation/reuse rules must be checked. On no refresh token it removes accessToken but does not explicitly remove any stale refreshToken. Mutations are not automatically retried by the Axios retry loop unless they have an idempotency key; GET/HEAD retry up to three times with 1/2/4-second delays (`axiosBaseQuery.ts:17-49, 74-138`).

`useAuthBootstrap.ts:31-64` treats every non-OK `/auth/me` response and every thrown error (including temporary network/timeout errors) as terminal: it removes both tokens and dispatches UNAUTHENTICATED. Storage removal failures are swallowed by the wrapper. This means offline startup can force a sign-in even when a still-valid token exists. `requestIdleCallback` delays bootstrap (`:67-75`); Redux rehydration can restore ACTIVE before the hook validates the stored token, so there is a possible transient authenticated render before the server check. `AppContent` blocks on connectivity check initially (`App.tsx:62-66,114-122`), which may alter the timing but does not change bootstrap's destructive network-error handling.

## Separate delivery credentials

Delivery login uses email/password through `deliveryAuthApi`, writes access/refresh tokens via `storage`, then dispatches active user/tokens (`DeliveryLoginScreen.tsx:30-53`). Pending and suspended accounts receive distinct messages (`:54-68`). Delivery signup is separate; role-based root navigation routes ACTIVE delivery users to `DeliveryNavigator`. This scope did not audit KYC or backend role guards.

## Cross-cutting findings / unresolved verification

1. **Credential logging:** Google user info and backend response are fully logged without a dev guard. Login sends raw phone and response to console. Verify what device logging/analytics can capture and redact sensitive values.
2. **Token copies:** Redux persist writes tokens to AsyncStorage alongside SecureStore on native.
3. **Token path mismatch:** OTP shared screen and phone onboarding dispatch tokens but never persist them through `storage`, which is the source used by API requests and bootstrap.
4. **Bootstrap fail-closed on connectivity:** transient `/auth/me` errors delete tokens and force unauthenticated state.
5. **Google onboarding:** token is passed in navigation params, but screen/API ignores it; protected backend route expects Google onboarding auth. Component and AuthNavigator appear unused by current RootNavigator, so runtime activation is unresolved.
6. **Signup email drop:** email is collected/validated/passed to OTP route but omitted from signup mutation body.
7. **OTP resend:** shared OTP screen button has no handler; distinct login inline resend path works.
8. **OTP registration split:** verify then signup is two calls; compensation/idempotency is unknown from client.
9. **Parallel refresh:** no refresh serialization is apparent in base query; verify backend refresh-token rotation behavior under concurrent 401s.
10. **Role session bootstrap:** bootstrap calls `/auth/me` and assumes successful response shape `{user}`; delivery auth/account shape and backend role-state handling need verification.

## Reviewed source ledger

Deeply read: `apps/customer-app/App.tsx`, `src/hooks/useAuthBootstrap.ts`, `src/store/index.ts`, `src/store/slices/authSlice.ts`, `src/utils/storage.ts`, `src/api/authApi.ts`, `src/api/baseApi.ts`, `src/api/axiosBaseQuery.ts`, `src/screens/auth/LoginScreen.tsx`, `src/screens/auth/SignupScreen.tsx`, `src/screens/auth/OTPScreen.tsx`, `src/screens/auth/OnboardingScreen.tsx`, `src/components/GoogleSignInButton.tsx`, `src/navigation/RootNavigator.tsx`, `src/navigation/AuthNavigator.tsx`, `src/api/deliveryAuthApi.ts`, and `src/screens/auth/DeliveryLoginScreen.tsx`. Routes and backend middleware were spot-checked only for Google onboarding and auth path; this is not a backend identity audit. Tests were not run.
