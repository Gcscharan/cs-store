# Authentication and Authorization Completion

- Signup, Google onboarding, and pending-user mobile verification create a PostgreSQL identity first and reuse its 24-hex ID for the Mongo profile. Mongo save failure compensates the newly created identity.
- Signup OTP must be recent, verified, and consumed before issuing tokens. Expired/revoked refresh tokens fail; Redis and identity-store outages fail closed; refresh rotation is atomic; logout revocation uses expiry-derived TTL.
- Queue, payment, internal metrics, and role-protected paths now require admin access where applicable. Mobile credentials use SecureStore with one-time legacy migration; persisted Redux state no longer stores access/refresh tokens.
- Canonical account deletion is deactivation/soft-delete across PostgreSQL and Mongo, revocation of presented tokens, removal of transient/session/cart data, redaction of contact PII from retained transactions where supported, and preservation of order/payment/financial history. Partial cross-store completion is returned as retryable failure.
- Auth integration passed **26/26** against isolated Mongo with a mocked PostgreSQL repository. Account deletion and identity repository suites passed **5/5 each**. Auth middleware/RBAC tests passed **14**; focused web/mobile session tests passed.

**Remaining:** PostgreSQL runtime is unverified; legacy Mongo-only accounts were not migrated or mirrored. No migration or new uniqueness policy was introduced.
