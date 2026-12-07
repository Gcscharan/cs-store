# Authentication and Authorization Report

## Status

Previous: source-connected backend auth with incomplete onboarding proof and sensitive client/server logging; mobile bootstrap cleared credentials after any failed response. Current: **partially implemented; runtime verification pending**.

## Implemented

- Existing-phone onboarding selects a login OTP. New-phone onboarding selects signup OTP. The existing account receives no app tokens unless the matching OTP is present, correct, unexpired, under the attempt cap, and consumed before token creation. Missing proof returns PHONE_VERIFICATION_REQUIRED.
- Auth controller logging no longer prints OTPs, phone identifiers, credentials, request bodies, tokens, raw errors, or stacks. Active web login, OAuth callback, auth state and logout/user-switch logging was redacted.
- Mobile bootstrap only clears saved access/refresh credentials on explicit 401/403. Network and server failures leave credentials available for retry while the current bootstrap state is unauthenticated.
- Admin role middleware now protects GET payment metrics, POST payment metrics reset, and GET internal metrics.

## Atomic operations and defects

OTP purpose selection, OTP consumption-before-token-issuance, safe auth logging, transient-failure credential retention, and metrics endpoint authorization were mapped as atomic architecture nodes. These address the reviewed defects. PostgreSQL/Mongo identity ownership and token/session policy differences remain outside the changes.

## Tests and verification

- Web auth state test: 1 passed.
- Mobile bootstrap tests: 4 passed across explicit 401/403, 503, and network-failure cases.
- Backend auth integration tests added: 4; not run. The repository Jest global setup hard-codes mongodb://127.0.0.1:27017/test-db and drops that database after suites. No isolated DB-free setup was established for the integration fixture.
- Backend TypeScript check passed. RBAC route tests were not added.

## Files

Backend: authController.ts, auth.integration.test.ts, routes/admin.ts, routes/metricsApi.ts, payments.routes.ts.

Web: LoginForm.tsx, OAuthCallbackPage.tsx, authSlice.ts, useLogout.ts, authSlice.test.ts.

Mobile: useAuthBootstrap.ts, useAuthBootstrap.test.ts, plus orchestrator mock setup in the test.

## Remaining issues

The auth test suite needs a safe mocked/isolated integration harness. Mobile secure-token storage migration, OTP rate limiting, Redis blacklist failure policy, OAuth/runtime flows, and PostgreSQL/Mongo identity consistency still need dedicated decisions and verification. See [decisions](08_BUSINESS_DECISIONS.md) and [blockers](12_REMAINING_BLOCKERS.md).
