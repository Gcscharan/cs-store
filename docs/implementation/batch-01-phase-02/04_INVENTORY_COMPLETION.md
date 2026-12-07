# Inventory Completion

- Reservation updates now apply the quantity delta, aggregate duplicate product lines, validate lifecycle quantities, and use conditional decrements that preserve the reserved-stock floor.
- Sweeper rechecks expiry within its conditional transition. Transactional stock adjustments enforce reserved-stock limits, record before/after audit data, and support idempotency keys.
- Admin web/mobile show physical, reserved, and available stock with low-stock indicators and adjustment history. Active cart responses expose reservation-aware availability; server checks remain authoritative.
- Focused reservation tests passed **14/14**; stock adjustment mocks **11/11**; replica-set concurrency **6/6**; payment/reservation integration **3/3**. Tests cover oversell races, transaction rollback, duplicate commit/release/capture, failed-payment release, expiry, and successful capture.

**Limitations:** Mongo replica-set tests use a local in-memory fixture; production Mongo/cache behavior was not exercised. No live payment provider was used.
