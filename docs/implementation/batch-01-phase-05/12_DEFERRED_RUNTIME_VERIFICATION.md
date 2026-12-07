# Deferred runtime verification

These items remain separate from software test corrections:

- PostgreSQL runtime and legacy identity reconciliation: deferred by the user.
- Physical Android device/emulator verification: unavailable in the Phase 4 execution environment.
- Live Cloudinary, additional Google Routes, payment gateway, and notification-provider requests: no further live calls authorized.
- Production deployment and full customer/admin/delivery application E2E: pending.

Phase 5 tests must use isolated in-memory Mongo, test-only PostgreSQL repository mocks, deterministic provider mocks, or explicitly bounded loopback services.
