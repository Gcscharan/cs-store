# Regression Test Report

## Test accounting

- Added: 46 test cases across focused web, mobile, and backend tests.
- Executed: 42.
- Passed: 42.
- Failed: 0.
- Not run: 4 backend auth integration tests; the default setup drops a hard-coded local Mongo test database.
- Initial mobile auth test attempt failed before tests due to an incomplete baseApi mock. The harness was corrected to mock action creators, then all mobile focused suites passed.

## Coverage by behavior

- Auth state payload logging: web 1 passed.
- Mobile auth bootstrap: 4 passed (401, 403, 503, network failure).
- Catalog stock constraints: 12 passed.
- Search API shape normalization: web 3 and mobile 3 passed.
- Reservation quantity/counter delta: 8 passed.
- Address coordinate validation/persistence: web 2 and mobile 3 passed.
- Quote serviceability: 6 passed.
- Auth backend onboarding/token ordering/log redaction: 4 added, not run.

## Residual regression risk

The focused tests use mocks and do not prove Mongo transaction semantics, Redis cache behavior, real geocoder/provider responses, route-level authorization wiring, full checkout screen retry behavior, or cross-client end-to-end lifecycle. Pricing decision-dependent boundaries are intentionally unasserted pending owner decisions.
