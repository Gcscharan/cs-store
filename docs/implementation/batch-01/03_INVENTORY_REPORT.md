# Inventory Report

## Status

Previous: refreshing an ACTIVE reservation quantity could change the reservation without adjusting Product.reservedStock; admin stock updates lacked a reserved-stock floor. Current: **partially implemented**.

## Implemented

- Reservation quantity increases apply the positive delta to Product.reservedStock with an atomic availability guard in the same Mongo session; decreases release the delta with underflow protection. Equal quantity only extends expiry. Invalid quantities are rejected. Conditional reservation writes prevent stale prior-quantity updates.
- Catalog/admin product stock handlers reject non-finite, negative, blank and below-reserved values while accepting explicit zero when allowed.

## Verification

- Isolated mock-only reservation suite: 8 passed.
- Isolated mock-only product stock suite: 12 passed.
- Backend TypeScript passed. No Mongo connection or destructive test setup was used.

## Limitations

Replica-set transaction and simultaneous worker behavior remain unverified. Admin UI continues to show a single physical-stock value; availability/reserved quantities are not surfaced in the customer cart formatter consistently. Full order create, payment capture, commit, cancellation and compensation scenarios were not exercised. See [test report](09_INTEGRATION_TEST_REPORT.md).
