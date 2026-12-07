# Backend identity, authentication, and account audit (independent slice)

Static source inspection only; no server, database, SMS, or OAuth provider was run. This report focuses on identity/auth routes, token handling, OTP/onboarding, profile/address/account services, and persistence seams. It supplements the broader `platform.md` report and does not claim every auth-related caller was inspected.

## Route wiring and role gates

`backend/src/createApp.ts` mounts `domains/identity/routes/auth.ts` at `/api/auth` and `domains/identity/routes/user.ts` at `/api/user` through the API router. Auth signup/login and OAuth/mobile paths are mostly public. Logout, change-password, profile completion, `/me`, and auth account-delete use `authenticateToken`; Google onboarding completion/OTP use `authenticateGoogleAuthOnly`. User profile/address/push-token/referral/notification-preference routes use `authenticateToken`. `POST /api/user/verify-mobile` is deliberately mounted without auth and delegates to a service that supports an existing user or pending signup. There is no router-wide role gate here: user-scoped resources rely on authenticated `userId` and service ownership.

Notable overlap: both `DELETE /api/auth/delete-account` and `DELETE /api/user/delete-account` exist, but they invoke different implementations (direct hard delete versus anonymizing soft-delete service). This is a material user/account lifecycle inconsistency.

## Authentication flows

### Password login

The active `login` handler always returns `401 PASSWORD_LOGIN_DISABLED`. The prior password implementation remains exported as `_loginDeprecated`, including verbose body/identifier/account logging, bcrypt verification, and JWT generation. `changePassword` likewise returns `401 PASSWORD_FEATURE_DISABLED`; the older mutating implementation remains `_changePasswordDeprecated`. These legacy handlers are not wired by the active router, but they remain sensitive dormant code and should not be represented as enabled functionality.

### Phone OTP

`POST /api/auth/send-otp` validates an Indian mobile with `validatePhoneNumber`, strips nondigits, looks up a Mongo `User`, rejects deleted/suspended/pending records, then creates a six-digit `Otp` document. Type is `login` for an existing user and `signup` for a new user; expiry is 10 minutes and attempts begin at zero. SMS is sent through `sendSMS` unless `MOCK_OTP === "true"`; development mock mode returns the OTP in the response. The handler logs the full request body, target phone, generated OTP and OTP payload; even outside mock mode the generated code is printed. This exposes authentication material in application logs and potentially request-log sinks.

`POST /api/auth/verify-otp` requires a six-digit code, normalizes phone, determines the OTP type by querying the Mongo User collection, selects latest unused unexpired OTP, rejects when attempts ≥3, increments attempt count on mismatch, and marks a matched code used. New users receive `requiresOnboarding` and phone but no active JWT at this step. Existing users are checked for deleted/suspended state, `mobileVerified` is updated, and access/refresh JWTs are minted. Wrong-code logging includes both the caller-supplied OTP and stored expected OTP. This is a confirmed secret-logging defect. Failed-attempt updates are read-modify-save rather than an atomic increment/CAS; simultaneous invalid requests may race.

The `Otp` model stores raw OTP strings, not a hash. It applies TTL expiry index and compound phone/type/isUsed indexes; it does not define a per-phone unique active code. Multiple OTPs may coexist, while verification selects latest. Resend invalidation/rate policy depends on global middleware, not the route itself.

### Google OAuth and onboarding

The Google web route checks if Passport strategy exists and returns 503 when absent, then begins Passport OAuth. Callback requires a registered strategy and disables Passport session. Mobile Google auth is a separate `/google-mobile` endpoint. A distinct `oauth` body endpoint accepts provider/providerId/email/name and links/looks up a Mongo user; for a new account it signs a 30-minute `GOOGLE_AUTH_ONLY` token and returns claims to the client. That code path should not be conflated with provider-verified mobile Google token flow.

`authenticateGoogleAuthOnly` verifies only the JWT signature and requires `authState=GOOGLE_AUTH_ONLY` plus email; `completeOnboarding` then validates name, ten-digit phone and six-digit OTP, looks up existing Mongo user, loads an unused unexpired `signup` OTP, applies a 3-attempt cap, marks it used, creates a Mongo user with Google provider and returns full access/refresh tokens. In `verifyOnboardingOtp`, a correct OTP is returned as verified but is not marked used; later completion is the consuming step. `completeOnboarding` grants existing phone's account a JWT before validating the supplied OTP (the existing-user branch returns early after finding phone). That means the endpoint’s early-return branch bypasses the new-user OTP check and needs a security review: possession of a Google-auth-only token and a known existing phone may be enough to obtain that user's token. Confirm intent and test authorization before treating this as exploitable; source control flow is direct evidence.

The controller also imports `resolveVerifiedGoogleAccount` and `IdentityRepository`, which are not used uniformly across every OAuth implementation. `oauthAccountService.ts` verifies provider ID/email/emailVerified and uses PostgreSQL transaction/advisory lock to link OAuth; reconcile which actual route calls this secure resolver versus legacy body-supplied OAuth fields.

## Token lifecycle and persistence

Token defaults in `authController.ts` and `UserAccountService.ts` are access 24h and refresh 7d, configurable by `ACCESS_TOKEN_EXPIRY` and `REFRESH_TOKEN_EXPIRY`. Access JWTs contain user ID/phone/role; refresh JWTs contain user ID and use a separate secret. Refresh verifies blacklist if Redis is available, then verifies JWT and rehydrates user via PostgreSQL `IdentityRepository`; it mints a new access token and rotates refresh token. It does not visibly blacklist/mark the consumed refresh token after rotation, so an old refresh token remains reusable until expiry unless another revocation mechanism intervenes. Redis errors fail open in refresh. Logout attempts to blacklist access for a fixed 24h and refresh for 7d and writes a per-user Redis revocation marker; Redis failures are swallowed while response may still say logout successful. The accessed middleware also checks blacklist and proceeds on Redis errors. `UserSession` model exists for voice/search context with 24-hour TTL; it is not the auth session store.

Important storage seam: route middleware `authenticateToken` resolves current identity from PostgreSQL `IdentityRepository`, while many auth controllers and user/profile/account services write/read Mongo `User`. Signup directly creates a Mongo user; auth middleware's active-user check is PostgreSQL. IdentityRepository contains Postgres app_users, addresses, OAuth, delivery-profile repositories and transactional row locks, indicating a second authority/migration path. Without verifying synchronization/feature routing, signup-followed-by-protected-call can be inconsistent. `refresh` uses PostgreSQL; OTP user lookup and onboarding create use Mongo. Record this as unresolved cross-store consistency, not an assumed runtime failure.

## Profile, address, push, referral, preferences

`UserProfileService` reads/writes Mongo `User` and allows name/phone/email updates with schema validators. `userController.updateUserProfile` publishes a profile-updated event best-effort after persistence. Phone changes do not show an OTP challenge in this service path; verify whether mobile-verified state is cleared or separate handlers enforce verification.

`UserAddressService` geocodes full address and falls back to pincode geocoding, resolves pincode metadata, then writes address subdocuments in Mongo. A default address first clears the existing defaults. Update regenerates coordinates when street/city/state/pincode changes and re-resolves pincode. The controller also contains a separate substantial address implementation with GPS-accuracy (rejects >100m), pincode and service-registry validation, then the service implementation duplicates address responsibilities. Determine which paths are actively called: `userController` address handlers include inline logic, while user service exists separately. `IdentityRepository.mutateAddresses` is yet another PostgreSQL row-locked implementation, explicitly safer against stale address overwrites. This indicates duplicate address business logic and storage ownership.

Push token updates register a multi-device token row with unique-token race handling and also update legacy single-token fields on Mongo User. Token removal is best-effort and its specific-token path clears legacy `expoPushToken` without a visible conditional match in the service excerpt; check shared-device/account switch behavior. Referral and notification preference routes are authenticated and user-scoped, but complete model/award flow was outside this slice.

## Account deletion paths

`UserAccountService.deleteAccount` starts a Mongo transaction, deletes cart and OTP records, anonymizes order user/contact data, preserves payment history, deletes notifications, and marks user `isDeleted=true`, `deletedAt`, `status='suspended'`; session commit gives a soft-delete/anonymize lifecycle. `authController.deleteAccount` instead directly `User.findByIdAndDelete(userId)` and returns success; it does not use the transaction, anonymize related orders, clean sessions or revoke tokens in the shown handler. `userController.deleteAccount` hard-deletes through its own transaction rather than calling that service. These APIs have distinct side effects and may break historical references or leave active JWT/refresh tokens. The return text from service says all personal data removed although payment history is retained and order data is anonymized rather than fully erased.

## State and gap register

- User: active / pending / suspended / deleted fields and booleans coexist; controllers differ in which fields they check.
- OTP: login/signup/verification/payment types; unused, unexpired and max 3 attempts; raw OTP persistence and logs; only latest OTP selected.
- Google onboarding: `GOOGLE_AUTH_ONLY` token, 30-minute expiry, then phone OTP and account activation. Existing-phone branch in completion needs a guard audit.
- Session: stateless JWT plus best-effort Redis blacklists; model `UserSession` refers to contextual search session, not login session.
- Phone uniqueness/email uniqueness and OAuth provider link behavior vary by Mongo model indexes and PostgreSQL identity repository constraints; verify registration races and cross-store duplicate prevention.
- Route `POST /api/user/verify-mobile` is public; service uses phone/pendingUser parameters when unauthenticated. Confirm verification-purpose OTP plus pending-user ownership cannot be claimed cross-account.
- Auth OTP failures are returned as 400/500; controller catches often discard error detail. Expired OTP documents are TTL-cleaned asynchronously, with query-level expiry guard.
- Request body, OTP, phone, and deprecated auth details appear in logs.

## Source ledger and limitations

Exact reviewed file list and line counts are in `extra-backend-identity-coverage.json`. Main paths: `createApp.ts`, identity auth/user routes and controllers, `middleware/auth.ts`, `IdentityRepository`, OAuth resolver, account/profile/address services and repositories, `User`, `Otp`, `PendingUser`, `UserSession`, and `PendingDeletion` model. Existing auth integration tests were enumerated but not run. Some user controller handlers and service methods remain partial and require line-by-line follow-up.
