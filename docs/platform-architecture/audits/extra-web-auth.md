# Web Authentication and Session Audit

Static source inspection of the browser authentication lifecycle. This is a bounded auth-focused review, not runtime verification of the web app, identity database, SMS, OAuth provider, or Redis.

## Startup and route guards

`frontend/src/store/slices/authSlice.ts` initializes from `accessToken`, `refreshToken`, `authUser`, and `authState` in localStorage. Token presence maps to `LOADING` (except `GOOGLE_AUTH_ONLY`); absence maps to `UNAUTHENTICATED`. `AuthInitializer` invokes `GET /auth/me` only for LOADING + access token. A 401/403/404 dispatches logout. A non-auth/network/server error dispatches `UNAUTHENTICATED` while leaving stored tokens intact, despite a nearby comment saying it keeps loading for retry. The next page reload will retry the stale token because startup still sees it.

`AuthGate` centralizes role checks. It redirects unauthenticated protected requests to `/login`, permits onboarding for GOOGLE_AUTH_ONLY, and redirects role mismatches to admin/delivery dashboards or `/unauthorized`. It returns `null` for LOADING; `AuthRouter` instead renders a spinner before routes. Protected redirects do not retain the intended destination. An ACTIVE state with no user falls back to customer role for the gate's role check; this depends on other paths keeping status and user synchronized.

## Login and signup flows

The actual browser login form is phone/email OTP, not password. It validates email or 10–15 phone digits, posts `/auth/send-otp`, then `/auth/verify-otp`. A 404 with `action=signup_required` redirects to signup with a prefilled identifier. Success stores the returned access/refresh tokens and user in Redux/localStorage; role redirects to `/admin`, delivery selfie/dashboard, or `/`. Google OAuth is offered via `OAuthLogin` and callback route.

The RTK Query auth API also exports `/auth/login` and `/auth/signup` mutations, but scoped search found no `useLoginMutation` or `useSignupMutation` consumer. Backend `/auth/login` deliberately returns `PASSWORD_LOGIN_DISABLED`; a deprecated password implementation remains below it. Treat the mutation as legacy/unconnected unless another consumer is found.

Signup checks phone existence, sends a signup OTP, verifies it, then requires `phoneOtpVerified` in client state before submitting `/auth/signup`. Backend `signup` itself checks name, phone format and duplicate accounts but does not read/verify an OTP record; it trusts the client comment/field that the phone was verified. The ordinary API request can be called without the UI sequence, so OTP proof is not enforced at this endpoint. A separate Google onboarding completion handler does verify an OTP record server-side.

## Token refresh and logout

`frontend/src/api/axiosInstance.ts` injects Redux access tokens. It refreshes only a 401 that has code `TOKEN_EXPIRED` or exact message `token expired`, queues concurrent failures, retries once, and dispatches logout if refresh fails. The request uses `/api/auth/refresh` with the refresh token in the body and a 10-second timeout. `performRefresh` updates the refresh token only if the response includes one. `AuthInitializer` uses RTK Query profile fetch and that query uses the shared Axios base query, so it may participate in the same interceptor.

Refresh is duplicated in `frontend/src/hooks/useTokenRefresh.ts`, `frontend/src/utils/authClient.ts`, and `frontend/src/app/api.ts`. Their callers and token rotation/error semantics were not fully reconciled. The RTK Query refresh mutation exists but has no discovered general consumer.

Logout mutation sends refresh token and clears Redux/local auth state in `finally` even if the server request fails. Backend logout authenticates the access token and best-effort blacklists access and supplied refresh tokens in Redis. The browser stores bearer tokens in localStorage; there is no HttpOnly-cookie-only session in the audited client path.

## Google OAuth callback

Backend Google OAuth routes are mounted under `/api/auth/google` and callback; route returns 503 if Passport Google strategy is absent. `/auth/oauth` can return a 30-minute GOOGLE_AUTH_ONLY token for a user who must complete onboarding. The browser callback reads token, refresh token, userId, role, admin flag and identity data from URL query parameters. For GOOGLE_AUTH_ONLY it stores the access token and onboarding state, then routes to profile completion. For a full account it cleans previous user state, stores tokens, fetches `/auth/me`, then redirects by role/profile completion.

**Security concern:** access and refresh tokens carried in callback query parameters can enter browser history, copied URLs, proxy/access logs, and potentially referrer context. This is confirmed by the callback parser; actual OAuth redirect URL construction was not included in this scoped review. The callback also logs token prefix and response payload. If `/auth/me` fails, it still navigates to a dashboard rather than clearing the newly stored token.

## Source-backed issues and questions

1. Login form writes PII and OTP to console: identifier/payload and raw OTP are logged before verify. Remove/redact before production use; logs may be collected by browser tooling.
2. Signup's OTP proof is UI-only at `/auth/signup`; backend trusts callers and marks `mobileVerified: true`.
3. Auth initializer's non-auth failure path sets UNAUTHENTICATED while preserving local tokens, causing a later reload to retry.
4. OAuth callback transports tokens in query parameters and uses full page `window.location.href` redirects after a token is stored.
5. Signup page redirects authenticated users by `isAuthenticated`; auth slice defines this true only for ACTIVE, so onboarding state remains allowed through signup UI unless route state separately redirects.
6. Refresh implementation is duplicated across Axios, authClient, useTokenRefresh, RTKQ and a second `app/api.ts` base query; active consumers and consistency need a complete call graph.
8. No tested browser behavior or provider/database behavior is asserted here.

## Reviewed source paths

- `frontend/src/App.tsx` (auth bootstrap registration, route tree)
- `frontend/src/components/AuthGate.tsx`
- `frontend/src/components/AuthInitializer.tsx`
- `frontend/src/store/slices/authSlice.ts`
- `frontend/src/store/api.ts`
- `frontend/src/api/axiosInstance.ts`
- `frontend/src/components/LoginForm.tsx`
- `frontend/src/components/SignupForm.tsx`
- `frontend/src/components/OAuthLogin.tsx`
- `frontend/src/pages/LoginPage.tsx`
- `frontend/src/pages/SignupPage.tsx`
- `frontend/src/pages/OAuthCallbackPage.tsx`
- `frontend/src/hooks/useLogout.ts` (user-switch cleanup helper)
- `frontend/src/hooks/useTokenRefresh.ts`
- `frontend/src/utils/authClient.ts`
- `frontend/src/utils/authUtils.ts`
- `frontend/src/app/api.ts`
- `backend/src/createApp.ts` (mount)
- `backend/src/domains/identity/routes/auth.ts`
- `backend/src/domains/identity/controllers/authController.ts` (signup, onboarding, disabled login, refresh, logout, OTP handlers)
- `backend/src/middleware/auth.ts`
