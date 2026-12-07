# Phase 5 failure classification - exact Phase 4 baseline

Phase 5 disposition updates recorded 2026-12-07. The failure ledger and all baseline diagnostics remain the historical 2026-12-06 capture.

Source: `/tmp/vyaparasetu-phase4/backend-full.json`, captured under the Phase 4 safe full-suite runner before Phase 5 changes. This appendix preserves every failed test title (including suites that failed before running assertions) and representative errors. Classification follows each suite first failure; suites can contain multiple causes. Only direct import or schema validation failures are marked high confidence. Auth 503 and domain behavior remain provisional pending source and contract review. The totals below are immutable Phase 4 baseline counts; the disposition section at the end records post-baseline Phase 5 corrections.

## Diagnostic group totals

| Group | Failed tests | Evidence confidence | Owner |
|---|---:|---|---|
| HTTP integration auth/identity dependency or route defect | 246 | Medium: observed 503; confirm per endpoint | p5_auth_security + p5_db_transactions |
| Delivery socket persistence contract | 2 | Medium: persistence/query discrepancy | p5_delivery_tracking |
| Environment/property preservation assertion | 3 | Medium: inspect isolated env/source | p5_jest_infra |
| Stale provider test API/mock | 19 | High: fails on obsolete constructor import | p5_providers_queues |
| Application contract or behavior - unresolved | 66 | Low; triage required | p5_integration_regression |
| Product video optional-field representation | 16 | Medium: schema/API contract not yet settled | p5_catalog_inventory |
| Invalid model fixture | 22 | High: fixture omits required User field | p5_db_transactions |
| Security status expectation under fail-closed auth | 41 | Medium: rejected request; exact code differs | p5_auth_security |
| Property generator/business contract | 9 | Low; minimal counterexample requires review | module owner |
| Inventory monitoring wiring/mock contract | 4 | Medium; activation versus assertion mismatch | p5_catalog_inventory |
| Notification lifecycle/mock mismatch | 1 | Low-medium; verify provider ticket contract | p5_providers_queues |
| Refund amount fixture or financial invariant | 1 | Medium: guard raised OVER_REFUND; validate persisted totals | p5_orders_payments |

**Reconciliation:** 74 failed suites; 430 failed assertions. Suite setup failures with zero assertions remain listed as suite-level dispositions and do not add to the 430 failed-test count. These are initial diagnostics, not resolved-cause counts.

## Post-baseline Phase 5 dispositions

| Baseline group | Current evidence | Disposition |
|---|---|---|
| `deliverySocket.integration.test.ts`, 2 tests expecting `socketVersion` to advance | Phase 5 added the `socketVersion` field to the Order interface and Mongoose schema with default 0 and minimum 0. | Resolved: focused delivery socket verification 13/13; final full suite green. |
| `refundCompletedNotification.integration.test.ts`, 1 intermittent `OVER_REFUND` failure | `markRefundCompleted` called `appendLedgerEntry` without the active transaction session. | Fixed by passing the session, preserving atomicity across retries; rollback/retry coverage passes 3/3 and final full suite is green. |
| Auth and OTP focused rerun | Test-only identity adapter maps only registered isolated Mongo fixtures; unknown IDs return not-found. | Representative auth bridge 4 suites/104, OTP 15/15, later auth rerun 22/22; final full suite is green with PostgreSQL runtime disabled. Production fail-closed behavior remains intact. |
| Other baseline tests | Owners corrected or updated affected fixtures/contracts, preserving active business rules. | Final safe full suite is green; deferred runtime checks remain separate. |

## Additional post-baseline corrections and remaining failures

The initial Phase 5 full rerun reduced the failing assertion count from 430 to 93 across 28 suites. Subsequent focused work corrected shared harness and test-contract issues, added stock-monitor behavior and closed several real source gaps. The final R7 safe run passes all 2,633 active tests (5 skipped, 2 todo) across 248 passing suites and 1 skipped suite. Compared with Phase 4, there are 430 fewer failing assertions; the suite/test denominators increased as meaningful regression coverage was added. See the final aggregate status in `11_REMAINING_FAILURES.md`.

| Baseline failure group | Phase 5 evidence | Status |
|---|---|---|
| Cloudinary service tests (19) | The obsolete class-based tests were mapped to the current provider API while retaining 19 provider contract cases; 19/19 passed. | Corrected test/API contract, focused green. |
| Push gateway unit/integration and receipt/chaos cleanup assertions (5) | Tests now mock the active PostgreSQL `removeDeviceToken(token)` path and scoped legacy User cleanup. Owner reports 27/27, 6/6, 7/7, and 5/5 for the respective updated suites. | Corrected stale repository mocks, focused green. |
| DeliveryTracker unit tests (10) | Updated expectations to current atomic `findOneAndUpdate` behavior and INFO-level skipped-update logging; 23/23 passed. | Corrected stale test contract, focused green. |
| Product video model tests (16 baseline failures) | The owner preserved all original passing coverage and mapped each baseline failure to the current plural `videos[]` schema; the suite now has 22/22 passing tests. | Corrected/expanded test contract, focused green. |

## Final Phase 5 aggregate dispositions (2026-12-07)

The R7 aggregate has **zero failed assertions**. Earlier residual groups were addressed through focused corrections: admin order route contracts, stock-monitor trigger behavior, experiment baseline determinism, refund transaction atomicity, and unique VideoRegistry property fixtures. All earlier diagnostic captures remain historical; the latest JSON and log files are identified in report 07.
| Delivery socket persistence (2) and refund notification (1) | See the post-baseline disposition table above: 13/13 socket tests and 2/2 refund notification tests pass. | Focused green. |

The historical 430-failure ledger is grouped into **12 diagnostic bins**, not 12 proven independent root causes. The final disposition for each bin is:

| Phase 4 diagnostic bin | Baseline tests | R7 disposition |
|---|---:|---|
| HTTP auth/identity dependency or route | 246 | Test-only identity adapter at the PostgreSQL auth repository seam maps registered isolated Mongo fixtures; all included active tests now pass with PostgreSQL runtime disabled. It does not run PostgreSQL. Production auth remains fail-closed. |
| Security response status expectations | 41 | Test-auth fixture/response expectations were aligned to current fail-closed behavior; full safe suite passes. |
| Invalid model fixtures | 22 | Required schema fields and valid enum values restored in test fixtures; focused DB suites pass. |
| Stale provider API | 19 | Tests now exercise the active MediaVideoService/CloudinaryProvider contract; no live calls. |
| Product video optional-field representation | 16 | Test assertions now reflect the current plural `videos[]` schema and retain prior coverage. |
| Property generator/business contract | 9 | Property cases now use current schemas/valid generated fixtures; VideoRegistry generated IDs are unique per persisted iteration. |
| Inventory monitoring wiring/mock contract | 4 | Production triggers were added after stock edits, committed orders, and manual adjustments, based on available stock; focused tests 15/15. |
| Environment/property preservation | 3 | Obsolete environment and hostname expectations were aligned to current safe test contracts. |
| Delivery socket persistence | 2 | `Order.socketVersion` is persisted and incremented; focused integration 13/13. |
| Notification lifecycle/mock mismatch | 1 | Tests mock the active Postgres token repository while retaining cleanup assertions. |
| Refund transaction invariant | 1 | REFUND ledger append now receives the transaction session; rollback/retry and completion tests pass 3/3. |
| Application contract/behavior unresolved at baseline | 66 | Covered by focused owner corrections and the final full suite; all active assertions pass, though changed suite coverage prevents a strict one-to-one test-ID mapping. |

The final safe full suite has **zero failed tests**. See [11_REMAINING_FAILURES.md](11_REMAINING_FAILURES.md) for the aggregate and [07_BACKEND_FINAL_TEST_RESULTS.md](07_BACKEND_FINAL_TEST_RESULTS.md) for exact JSON/log paths. Runtime checks remain separate.

## backend/tests/integration/notification/analyticsController.test.ts (23 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Notification Analytics Controller Authentication and Authorization should return 403 when non-admin user requests analytics
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:75:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Authentication and Authorization should return 200 for admin users
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:82:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Aggregated Metrics by Time Period should return metrics grouped by daily period by default
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:150:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Aggregated Metrics by Time Period should return totals across all periods
  - Diagnostic: TypeError: Cannot read properties of undefined (reading 'totals') at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:169:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Aggregated Metrics by Time Period should support hourly period grouping
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:182:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Aggregated Metrics by Time Period should support weekly period grouping
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:197:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Aggregated Metrics by Time Period should reject invalid period values
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:212:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Top Notification Types should return top notification types sorted by volume
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:278:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Top Notification Types should limit top types to 10
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:302:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Top Failure Reasons should return top failure reasons with channel info
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:366:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Push Token Health should return push token health metrics
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:409:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Delivery Rate Warning Threshold should flag notification types with delivery rate below 80%
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:487:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Delivery Rate Warning Threshold should include delivery rate by type with warning flag
  - Diagnostic: Error: expect(received).toBeInstanceOf(expected) Expected constructor: Array Received value has no prototype Received value: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:505:43) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Category and Priority Filters should filter by category
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:575:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Category and Priority Filters should filter by priority
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:589:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Category and Priority Filters should support combined category and priority filters
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:603:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Category and Priority Filters should reject invalid category values
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:618:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Category and Priority Filters should reject invalid priority values
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:627:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Date Range Filtering should default to last 7 days when no date range provided
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:674:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Date Range Filtering should support custom date range
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:695:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Date Range Filtering should reject invalid date formats
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:705:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Response Structure should return complete response structure with all expected fields
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:716:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Notification Analytics Controller Response Structure should handle empty database gracefully
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:741:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/deliverySocket.integration.test.ts (2 failed tests)

- **Classification:** Delivery socket persistence contract
- **Confidence:** Medium: persistence/query discrepancy
- **Owner:** p5_delivery_tracking
- **Evidence:** Order query yields undefined/0 despite emitter increment; schema declares socketVersion, so inspect update/filter/fixture/lean read.
- **Next verification:** Trace emitter update and test query; fix genuine defect or fixture based on evidence.

- Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion from 0 to 1 after emitStatusChanged
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 0 Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliverySocket.integration.test.ts:484:44) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion monotonically across multiple emissions
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 3 Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliverySocket.integration.test.ts:533:46) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/__tests__/integration/security-verification.test.ts (7 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should be permanently disabled (returns 410)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 410 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:108:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should not accept PAID even with valid auth
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 410 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:124:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) GET /api/payments/verify/:orderId should be read-only (does not update paymentStatus to PAID without Razorpay confirmation)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:150:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) verification endpoint enforces user ownership – cannot verify another user's order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:181:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint validates order belongs to authenticated user (razorpayOrderId cannot be guessed)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:379:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint returns 404 for invalid ObjectId format
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 404, 500] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:388:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Security Verification Tests (NFR-003, BR-006) 4. Only backend can mark order as PAID (BR-006) webhook with valid signature correctly marks order as PAID (authorized path)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:576:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/__tests__/integration/payment-flow.test.ts (19 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PENDING on first poll before payment is captured (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:144:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID after order is marked paid (simulating webhook capture) (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:162:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID on first poll when webhook processed before polling starts (BR-005)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:179:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID consistently for an already-paid order (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:194:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should include verifiedAt timestamp in PAID response (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:207:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return PENDING when polling before any payment event (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:223:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when order is already marked FAILED (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:253:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED after payment failure is recorded (BR-002)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:270:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 3: Create order → Timeout → Show timeout message should consistently return PENDING across 20 polling attempts (BR-003)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:288:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart (order still PENDING) (BR-004)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:330:32) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should return PAID on resume when payment completed during app downtime (BR-004)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:347:32) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should still serve stale orders (> 1 hour old) – backend has no age restriction (BR-004)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:382:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should reflect PAID on next poll after webhook updates order mid-polling (BR-005)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:400:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately when webhook processed before first poll (BR-005)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:428:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should handle idempotent duplicate webhook: order stays PAID with same payment ID (BR-005)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:453:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 when user tries to verify another user's order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:536:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 for non-existent order ID
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:546:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Performance (NFR-001) should respond to verification poll within 500ms
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:564:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Backend Payment Flow – Integration Tests Performance (NFR-001) should handle concurrent polling requests without errors
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:580:28 at Array.forEach (<anonymous>) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-

## backend/tests/property/networkBindingPreservation.property.test.ts (3 failed tests)

- **Classification:** Environment/property preservation assertion
- **Confidence:** Medium: inspect isolated env/source
- **Owner:** p5_jest_infra
- **Evidence:** Port assertion sees 5002 instead of 5001; property includes static source checks.
- **Next verification:** Isolate env and compare current startup contract.

- Preservation Property: All Existing Functionality Property 2: Backend Preservation - Server Startup Logic should verify production mode uses PORT environment variable without fallback
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: "5001" Received: "5002" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingPreservation.property.test.ts:136:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build
- Preservation Property: All Existing Functionality Property 2: Backend Preservation - Environment Validation should verify environment validation is preserved
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: true Received: false at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingPreservation.property.test.ts:339:35) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/ut
- Preservation Property: All Existing Functionality Property 2: Comprehensive Preservation with Property-Based Testing should verify all non-port-related code remains unchanged
  - Diagnostic: Error: Property failed after 1 tests { seed: -1352479462, path: "0", endOnFailure: true } Counterexample: [{"testScenario":"background_services"}] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/l

## backend/tests/integration/cancellationRefund.test.ts (6 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PAID order → inventory restored, exactly one refund, ledger consistent
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/te
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PACKED (paid) order → committed inventory restored exactly once
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/te
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency duplicate cancellation does NOT create a second refund or double-restore inventory
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/te
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency rejects impossible terminal transitions (CANCELLED → DELIVERED/PACKED) safely
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/te
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cannot cancel an already-DELIVERED order (no refund, stays DELIVERED)
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/te
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cancelling an UNPAID order restores inventory but creates NO refund
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:385:121) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modul

## backend/tests/integration/notification/bulkDispatcher.test.ts (11 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should create a bulk job with valid data
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 201 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:373:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request without title
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:396:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid category
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:417:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid target segment
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:437:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject non-admin users
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:457:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return job status
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:498:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 404 for non-existent job
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:518:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 400 for invalid job ID
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:532:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should cancel a processing job via API
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:560:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should return error for already completed job
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:591:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should reject non-admin users
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:607:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/__tests__/integration/performance-validation.test.ts (11 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a PENDING order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:139:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for an already-PAID order (fast path)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:165:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a FAILED order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:181:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a non-existent order (404 path)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:195:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should maintain < 500ms response time across 10 sequential requests
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:210:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should handle 5 concurrent requests all within 500ms
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:238:28 at Array.forEach (<anonymous>) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integratio
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should serve all 20 polling attempts without error (backend supports full polling window)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:374:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should complete verification before 40-second window when payment is captured mid-polling
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:397:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should confirm each poll response time stays within the 2-second interval budget
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:442:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent response shape across all polling attempts
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:478:28 at Array.forEach (<anonymous>) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integratio
- Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent PAID response shape after verification
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:506:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts (14 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should create order with Razorpay order ID and verify payment successfully
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:139:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should handle polling before webhook arrives
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:161:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should handle failed payment via webhook
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:223:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when polling after payment failure
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:240:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should return PENDING status after maximum polling attempts
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:259:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should handle timeout scenario gracefully
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: "PENDING" Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:284:44) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:308:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should handle stale pending orders (> 1 hour old)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:329:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately if webhook processed before first poll
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:352:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should handle webhook arriving during polling
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: "PENDING" Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:368:40) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Security and Error Handling should return 404 for non-existent order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:460:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Security and Error Handling should prevent user from verifying another user's order
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:478:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- UPI Payment End-to-End Flow Integration Tests Performance and Reliability should handle concurrent polling requests
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:502:33 at Array.forEach (<anonymous>) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/pay
- UPI Payment End-to-End Flow Integration Tests Performance and Reliability should respond within acceptable time limit
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:523:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/services/__tests__/cloudinaryService.test.ts (19 failed tests)

- **Classification:** Stale provider test API/mock
- **Confidence:** High: fails on obsolete constructor import
- **Owner:** p5_providers_queues
- **Evidence:** Failures originate at construction of non-constructible exported value.
- **Next verification:** Compare current provider API and mock at adapter boundary; retain behavioral assertions.

- CloudinaryService uploadVideo should upload video and return correct metadata structure
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should extract thumbnail from eager transformation (CRITICAL IMPROVEMENT 2)
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should fallback to transformation API when eager transformation fails
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should fallback to transformation API when eager has no thumbnail
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should handle upload with custom folder and publicId options
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should handle missing duration in upload result
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should handle error during upload
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService uploadVideo should handle null result from upload
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService deleteVideo should delete both video and thumbnail successfully
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService deleteVideo should succeed even if thumbnail deletion fails
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService deleteVideo should return error when video deletion fails
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService deleteVideo should handle publicId with file extension
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService getVideoMetadata should retrieve video metadata successfully
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService getVideoMetadata should handle missing duration in metadata
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService getVideoMetadata should return null when video not found
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService getVideoMetadata should return null on API error
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService Edge Cases should handle empty buffer upload
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService Edge Cases should handle very long publicId
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a
- CloudinaryService Edge Cases should handle special characters in publicId
  - Diagnostic: TypeError: cloudinaryService_1.CloudinaryService is not a constructor at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<a

## backend/tests/integration/versionControl.test.ts (21 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return paginated version history
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should respect pagination limits
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should cap limit at 100 to prevent DB load spike
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 404 for invalid product ID
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 401 without authentication
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return specific version snapshot
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 404 for non-existent version
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for invalid version number
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for negative version number
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 401 without authentication
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for non-existent version
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for invalid version number
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for negative version number
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 401 without authentication
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for invalid product ID
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should attempt rollback and return success or transaction error
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API Product Update Integration should create version on product update
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API Product Update Integration should NOT create version for no-op update
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API Product Publish Integration should create version on product publish
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API Concurrency Tests should handle concurrent version creation safely
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA
- Integration Tests: Version Control API Archival Tests should archive old versions beyond 50
  - Diagnostic: TypeError: (0 , testApp_1.createTestApp) is not a function at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callA

## backend/tests/unit/notification/pushGateway.test.ts (2 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- PushGateway processTickets (_processTickets) should cleanup token and resolve on DeviceNotRegistered error
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: {"token": "ExponentPushToken[test]"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushGateway.test.ts:171:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- PushGateway sendBatchWithRetry (_sendBatchWithRetry) should handle mixed ticket results (some ok, some errors)
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: {"token": "ExponentPushToken[test]"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushGateway.test.ts:348:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/fullOrderLifecycle.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Full Order Lifecycle - Integration should complete entire order lifecycle safely
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/fullOrderLifecycle.test.ts:196:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules

## backend/src/models/__tests__/Product.video.test.ts (16 failed tests)

- **Classification:** Product video optional-field representation
- **Confidence:** Medium: schema/API contract not yet settled
- **Owner:** p5_catalog_inventory
- **Evidence:** Absent optional field is undefined; test expects null.
- **Next verification:** Confirm contract before changing schema or expectation.

- Product Model - Video Validation Video field is optional should create a product without video field (null)
  - Diagnostic: Error: expect(received).toBeNull() Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:25:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Product Model - Video Validation Video field is optional should create a product with complete video metadata
  - Diagnostic: Error: expect(received).toBeDefined() Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:66:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Product Model - Video Validation Video URL validation should reject empty string for video URL
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc1f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.073Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video URL validation should reject whitespace-only string for video URL
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc24", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.129Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video thumbnail validation should reject empty string for video thumbnail
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc2a", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.163Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video thumbnail validation should reject whitespace-only string for video thumbnail
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc2f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.209Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video publicId validation should reject empty string for video publicId
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc33", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.227Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video publicId validation should reject whitespace-only string for video publicId
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc37", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.239Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video duration validation should reject negative duration
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc3b", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.256Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video duration validation should reject zero duration
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc3f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.270Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video duration validation should accept positive duration
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 15.5 Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:255:39) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Product Model - Video Validation Video hash validation should reject empty string for video hash
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc4b", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.315Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video hash validation should reject whitespace-only string for video hash
  - Diagnostic: Error: expect(received).rejects.toThrow() Received promise resolved instead of rejected Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc4f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.327Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "nam
- Product Model - Video Validation Video hash validation should accept valid hash string
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: "a3f5b2c1d4e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2v3w4x5y6z7" Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:363:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Product Model - Video Validation Backward compatibility should allow adding video field to existing products
  - Diagnostic: Error: expect(received).toBeDefined() Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:434:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Product Model - Video Validation Backward compatibility should allow removing video field from products
  - Diagnostic: Error: expect(received).toBeDefined() Received: undefined at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:455:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/products.test.ts (11 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Products Endpoints POST /api/products (Admin only) should create product as admin
  - Diagnostic: Error: expected 201 "Created", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:209:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Products Endpoints POST /api/products (Admin only) should support pricePerUnit field
  - Diagnostic: Error: expected 201 "Created", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:234:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Products Endpoints POST /api/products (Admin only) should default pricePerUnit to price if not provided
  - Diagnostic: Error: expected 201 "Created", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:256:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Products Endpoints POST /api/products (Admin only) should reject pricePerUnit > price
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:278:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at call
- Products Endpoints POST /api/products (Admin only) should support decimal pricing (e.g. ₹1.5)
  - Diagnostic: Error: expected 201 "Created", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:297:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Products Endpoints POST /api/products (Admin only) should not create product as regular user
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:316:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAs
- Products Endpoints POST /api/products (Admin only) should validate required fields
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:344:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at call
- Products Endpoints PUT /api/products/:id (Admin only) should update product as admin
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:372:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCirc
- Products Endpoints PUT /api/products/:id (Admin only) should not update product with invalid ID
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:391:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAs
- Products Endpoints DELETE /api/products/:id (Admin only) should delete product as admin
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:412:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCirc
- Products Endpoints DELETE /api/products/:id (Admin only) should not delete product with invalid ID
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:428:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAs

## backend/tests/property/httpStatusCodePreservation.property.test.ts (0 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Suite setup failed before assertions
  - Diagnostic:  ● Test suite failed to run TypeError: (0 , testApp_1.createTestApp) is not a function 27 | import Otp from "../../src/models/Otp"; 28 | > 29 | const app = createTestApp(); | ^ 30 | 31 | const numRuns = process.env.CI_NIGHTLY === "true" ? 1000 : 20; 32 | at Object.<anonymous> (tests/property/httpStatusCodePreservation.property.test.ts:29:26) 

## backend/tests/integration/orders.test.ts (19 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Orders Endpoints POST /api/orders/create should create order from cart
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:73:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Orders Endpoints POST /api/orders/create should not create order with empty cart
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:108:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/s
- Orders Endpoints POST /api/orders/create should validate delivery address
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:126:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/s
- Orders Endpoints POST /api/orders/create should check pincode serviceability
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:173:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/s
- Orders Endpoints GET /api/orders should get user orders
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:197:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints GET /api/orders should filter orders by status
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:215:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/
- Orders Endpoints GET /api/orders/:id should get order by ID
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:244:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints GET /api/orders/:id should not get order of another user
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:261:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/sup
- Orders Endpoints GET /api/orders/:id should return 404 for non-existent order
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:270:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Orders Endpoints GET /api/orders/:id should return 400 for invalid order ID
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:279:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAs
- Orders Endpoints PUT /api/orders/:id/cancel should cancel pending order
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:308:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints PUT /api/orders/:id/cancel should cancel confirmed order
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:323:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/sup
- Orders Endpoints PUT /api/orders/:id/cancel should not cancel order of another user
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:335:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/sup
- Orders Endpoints GET /api/orders/:id/tracking returns HIDDEN when customer tracking is disabled (Phase 0)
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:372:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints GET /api/orders/:id/tracking returns OFFLINE contract when customer tracking is enabled (Phase 0)
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:383:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints GET /api/orders/:id/tracking should return 404 for non-existent order
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:395:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Orders Endpoints Admin order action endpoints should confirm order as admin
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:418:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircus
- Orders Endpoints Admin order action endpoints should not allow regular user to confirm order
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:428:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Orders Endpoints Admin order action endpoints should return 409 for invalid transition (pack before confirm)
  - Diagnostic: Error: expected 409 "Conflict", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:437:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync

## backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts (10 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for push channel with 'sent' status
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledTimes(expected) Expected number of calls: 1 Received number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:50:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for socket channel with 'sent' status
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:63:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for inApp channel with 'delivered' status
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:73:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should include error field when status is 'failed'
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:82:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should clear error field when status is not 'failed'
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:92:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should warn when notification not found
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: "[DeliveryTracker] Notification not found for lifecycle update", ObjectContaining {"channel": "push", "notificationId": "6b1594c2319a8629c7c8fb45", "status": "sent"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communic
- DeliveryTracker Service updateLifecycleStatus should NOT throw when database update fails
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: "[DeliveryTracker] Failed to update lifecycle status", ObjectContaining {"error": "DB connection lost", "notificationId": "6b1594c2319a8629c7c8fb45"} Received: "[DeliveryTracker] Failed to update lifecycle status", {"channel": "push", "error": "Notification_1.default.findOneAndUpdate is not
- DeliveryTracker Service updateLifecycleStatus should log info on successful update
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: "[DeliveryTracker] Lifecycle status updated", ObjectContaining {"channel": "push", "notificationId": "6b1594c2319a8629c7c8fb45", "status": "delivered"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services
- DeliveryTracker Service updateLifecycleStatus should handle 'opened' status for inApp channel
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:161:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- DeliveryTracker Service updateLifecycleStatus should handle 'clicked' status for push channel
  - Diagnostic: TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator)) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:170:29) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/domains/invoice/__tests__/invoice.test.ts (16 failed tests)

- **Classification:** Invalid model fixture
- **Confidence:** High: fixture omits required User field
- **Owner:** p5_db_transactions
- **Evidence:** Mongoose rejects User before invoice behavior.
- **Next verification:** Complete valid User fixture and rerun invoice tests.

- Invoice System Invoice Number Generation should generate sequential invoice numbers
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Number Generation should format invoice numbers correctly
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Number Generation should include correct financial year
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Number Generation should not generate duplicate invoice numbers under concurrent load
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Eligibility should not allow invoice for unpaid order
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Eligibility should not allow invoice for failed order
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Eligibility should not allow duplicate invoice generation
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Eligibility should allow invoice for paid order without invoice
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Generation should generate invoice for paid order
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Generation should not generate invoice for unpaid order
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Generation should be idempotent - return same invoice number on repeated calls
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Generation should attach invoice items with correct GST breakdown
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Generation should use IGST for inter-state orders
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Data Retrieval should return null for order without invoice
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Invoice Data Retrieval should return complete invoice data for invoiced order
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Invoice System Currency Rounding should round all currency values to 2 decimal places
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev

## backend/tests/unit/paymentRecoveryExecute.test.ts (8 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when feature flag is OFF
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:61:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when recovery execution kill switch is OFF
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:101:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks invalid FSM transition
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:138:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks non-admin
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:156:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) rejects missing or invalid confirmation
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:184:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks CAPTURED intent
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:219:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks when order is PAID
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:257:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) executes allowed transition and writes audit exactly once
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:295:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/cart.test.ts (19 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Cart Endpoints POST /api/cart/add should add item to cart
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:32:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn 
- Cart Endpoints POST /api/cart/add should use pricePerUnit for total calculation if available
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:54:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib
- Cart Endpoints POST /api/cart/add should update quantity if item already exists in cart
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:72:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib
- Cart Endpoints POST /api/cart/add should not add item with insufficient stock
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:89:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- Cart Endpoints POST /api/cart/add should not add item for non-existent product
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:105:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Cart Endpoints POST /api/cart/add should validate required fields
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:129:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Cart Endpoints GET /api/cart should get user cart
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:148:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints GET /api/cart should return empty cart for new user
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:164:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/li
- Cart Endpoints PUT /api/cart/update should update item quantity
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:199:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints PUT /api/cart/update should remove item if quantity is 0
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:216:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints PUT /api/cart/update should not update quantity beyond stock
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:233:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Cart Endpoints PUT /api/cart/update should not update non-existent item
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:249:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncC
- Cart Endpoints DELETE /api/cart/remove should remove item from cart
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:283:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints DELETE /api/cart/remove should not remove non-existent item
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:295:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncC
- Cart Endpoints DELETE /api/cart/remove should validate product ID
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:314:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyn
- Cart Endpoints DELETE /api/cart/clear should clear entire cart
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:333:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints Cart with multiple items should handle multiple items correctly
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:375:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints Cart with multiple items should update one item without affecting others
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:391:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Cart Endpoints Cart with multiple items should remove one item without affecting others
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:402:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn

## backend/tests/payment/backend-polling.test.ts (0 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Suite setup failed before assertions
  - Diagnostic:  ● Test suite failed to run TypeError: (0 , testApp_1.createTestApp) is not a function 4 | import { mockRazorpayWebhook, mockPaymentIntent } from '../helpers/mocks'; 5 | > 6 | const app = createTestApp(); | ^ 7 | 8 | describe('Payment System - Backend Polling', () => { 9 | let authToken: string; at Object.<anonymous> (tests/payment/backend-polling.test.ts:6:

## backend/tests/address/manual-entry.test.ts (0 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Suite setup failed before assertions
  - Diagnostic:  ● Test suite failed to run TypeError: (0 , testApp_1.createTestApp) is not a function 4 | import { mockPincodeCheck, mockPincodeResolution } from '../helpers/mocks'; 5 | > 6 | const app = createTestApp(); | ^ 7 | 8 | describe('Address Management - Manual Pincode Entry', () => { 9 | let authToken: string; at Object.<anonymous> (tests/address/manual-entry.tes

## backend/tests/property/adminProductsPreservationSimple.property.test.ts (4 failed tests)

- **Classification:** Security status expectation under fail-closed auth
- **Confidence:** Medium: rejected request; exact code differs
- **Owner:** p5_auth_security
- **Evidence:** Unauthorized access is rejected but tests expect another status; status semantics require contract review.
- **Next verification:** Verify information-disclosure contract; revise only if authorized response permits.

- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Route Existence Preservation should confirm POST /api/admin/products route does NOT exist (bug condition)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 404 Received: 401 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:131:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: API Products Routes Preservation should preserve GET /api/products/:id route existence
  - Diagnostic: Error: expect(received).not.toBe(expected) // Object.is equality Expected: not 404 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:156:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Authentication Patterns Preservation should preserve valid token handling
  - Diagnostic: Error: expect(received).not.toBe(expected) // Object.is equality Expected: not 401 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:236:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Property-Based Route Behavior Tests should preserve authentication token validation patterns
  - Diagnostic: Error: Property failed after 1 tests { seed: 528739696, path: "0", endOnFailure: true } Counterexample: ["/api/products","invalid-token"] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fa

## backend/tests/property/deliverySocket.property.test.ts (1 failed tests)

- **Classification:** Property generator/business contract
- **Confidence:** Low; minimal counterexample requires review
- **Owner:** module owner
- **Evidence:** fast-check shrank a sample; not sufficient to establish invalid generator or app defect.
- **Next verification:** Validate sample against schema and approved state transitions; retain counterexample.

- Property 1: Emission targets all three rooms for every status change io.to() is called with delivery:{riderId}, admin_room, and order:{userId} for every valid order
  - Diagnostic: Error: Property failed after 1 tests { seed: -801469210, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true } Counterexample: [{"_id":"a0000aaaa00000a00aa0a0aa","deliveryBoyId":"aa0aaa0a0a0aaaa000aaaa0a","userId":"a0000aa0aa0aa000a0a00

## backend/tests/property/videoRegistry.property.test.ts (8 failed tests)

- **Classification:** Property generator/business contract
- **Confidence:** Low; minimal counterexample requires review
- **Owner:** module owner
- **Evidence:** fast-check shrank a sample; not sufficient to establish invalid generator or app defect.
- **Next verification:** Validate sample against schema and approved state transitions; retain counterexample.

- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video url
  - Diagnostic: Error: Property failed after 1 tests { seed: -1643639725, path: "0", endOnFailure: true } Counterexample: [" \t \n "] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video thumbnail
  - Diagnostic: Error: Property failed after 1 tests { seed: -678341489, path: "0", endOnFailure: true } Counterexample: ["\n"] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16) at as
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video publicId
  - Diagnostic: Error: Property failed after 1 tests { seed: 1008151071, path: "0", endOnFailure: true } Counterexample: ["\n"] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16) at as
- Property-Based Tests: VideoRegistry Schema Validation should reject non-positive duration values
  - Diagnostic: Error: Property failed after 1 tests { seed: 744731068, path: "0", endOnFailure: true } Counterexample: [0] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16) at asyncT
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video hash when provided
  - Diagnostic: Error: Property failed after 1 tests { seed: -1605762778, path: "0", endOnFailure: true } Counterexample: ["\t"] Shrunk 0 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16) at a
- Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata with all required fields
  - Diagnostic: Error: Property failed after 1 tests { seed: -1939408857, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true } Counterexample: [{"url":"http://a.aa","thumbnail":"http://a.aa","publicId":"!","duration":0.10000000149011612,"hash"
- Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata without optional fields (duration and hash)
  - Diagnostic: Error: Property failed after 1 tests { seed: 1253617144, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true } Counterexample: [{"url":"http://a.aa","thumbnail":"http://a.aa","publicId":"!"}] Shrunk 17 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchir
- Property-Based Tests: VideoRegistry Schema Validation should validate all string fields simultaneously with various invalid inputs
  - Diagnostic: Error: Property failed after 1 tests { seed: 315273296, path: "0:0:0:0:0", endOnFailure: true } Counterexample: [{"urlValid":false,"thumbnailValid":false,"publicIdValid":false}] Shrunk 4 time(s) Hint: Enable verbose mode in order to have the list of all failing values encountered during the run at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/

## backend/tests/property/networkBindingBugCondition.property.test.ts (4 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify server logs include .local hostname for mobile connection
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: true Received: false at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:105:41) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/ut
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify os module is imported for hostname detection
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: true Received: false at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:123:27) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/ut
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify EXPO_PUBLIC_API_URL uses .local hostname (not raw IP)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:161:27) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/ut
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify frontend API URL is stable across networks
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: true Received: false at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:198:33) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/ut

## backend/tests/integration/deliveryReassignment.test.ts (3 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Delivery reassignment: ownership transfers atomically; old rider locked out after A→B reassignment, Rider A is locked out and Rider B owns the order
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/int
- Delivery reassignment: ownership transfers atomically; old rider locked out cannot reassign once the order is already PICKED_UP
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/int
- Delivery reassignment: ownership transfers atomically; old rider locked out after reassignment, the old rider can no longer inject customer-facing location
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/int

## backend/tests/integration/auth.test.ts (12 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Authentication Endpoints POST /api/auth/signup should signup a new user successfully
  - Diagnostic: Error: expected 201 "Created", got 409 "Conflict" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:22:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn (/User
- Authentication Endpoints POST /api/auth/signup should not signup user with duplicate email
  - Diagnostic: Error: expected 400 "Bad Request", got 409 "Conflict" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:43:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/t
- Authentication Endpoints POST /api/auth/signup should not signup user with duplicate phone
  - Diagnostic: Error: expected 400 "Bad Request", got 409 "Conflict" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:61:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/t
- Authentication Endpoints POST /api/auth/refresh should refresh tokens with valid refresh token
  - Diagnostic: Error: expected 200 "OK", got 401 "Unauthorized" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:147:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn (/User
- Authentication Endpoints POST /api/auth/logout should logout authenticated user
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:185:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Authentication Endpoints POST /api/auth/complete-profile should complete user profile
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Authentication Endpoints POST /api/auth/complete-profile should not complete profile without authentication
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Authentication Endpoints POST /api/auth/complete-profile should validate phone number format
  - Diagnostic: ValidationError: User validation failed: phone: Path `phone` is required. at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32) at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17 at /Users/gannavarapuchiranjeev
- Authentication Endpoints POST /api/auth/change-password should change password with correct current password
  - Diagnostic: Error: expected 401 "Unauthorized", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:279:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsy
- Authentication Endpoints POST /api/auth/change-password should not change password with incorrect current password
  - Diagnostic: Error: expected 401 "Unauthorized", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:294:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsy
- Authentication Endpoints GET /api/auth/me should get current user profile
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:327:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn
- Authentication Endpoints DELETE /api/auth/delete-account should delete user account
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:356:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn

## backend/tests/unit/paymentRecovery.test.ts (8 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Internal payments manual recovery hooks rejects non-admin users
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:17:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks rejects invalid paymentIntentId
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:29:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks rejects short reason
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:55:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks does not allow modifying CAPTURED intents
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:82:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks does not allow modifying intents when order is PAID
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:113:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks MARK_VERIFYING allowed only from PAYMENT_PROCESSING or PAYMENT_RECOVERABLE
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:143:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks MARK_RECOVERABLE allowed only from CREATED, GATEWAY_ORDER_CREATED, PAYMENT_PROCESSING
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:188:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments manual recovery hooks locked intents cannot be modified (except LOCK_PERMANENTLY idempotent ok)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 409 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:233:28) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify authorization works correctly
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts:173:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Deskt
- Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify request payload compatibility
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 500] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts:213:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts (3 failed tests)

- **Classification:** Inventory monitoring wiring/mock contract
- **Confidence:** Medium; activation versus assertion mismatch
- **Owner:** p5_catalog_inventory
- **Evidence:** Tests expect service call or exact import text not observed.
- **Next verification:** Verify active service wiring; update source or test narrowly.

- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for each order item after order creation
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: "6b159520eb060ce692bab88d", Any<Number> Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:163:54)
- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for multiple items in order
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledTimes(expected) Expected number of calls: 2 Received number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:240:54)
- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should pass updated stock level to evaluateStockLevel
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: "6b159521eb060ce692bab933", 8 Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:342:54) at runNextTicks (node:internal/process/task_queues:65:5) at listOnTime

## backend/tests/integration/otp.test.ts (11 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- OTP Endpoints POST /api/otp/verification/generate should generate verification OTP for authenticated user
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:20:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/
- OTP Endpoints POST /api/otp/payment/generate should generate payment OTP for valid order
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:116:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn 
- OTP Endpoints POST /api/otp/payment/generate should not generate payment OTP for unauthorized order
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:145:10) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supert
- OTP Endpoints POST /api/otp/payment/generate should validate required fields
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:155:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- OTP Endpoints POST /api/otp/payment/generate should validate card details
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:174:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- OTP Endpoints POST /api/otp/payment/verify should verify payment OTP with correct OTP
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:205:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn 
- OTP Endpoints POST /api/otp/payment/verify should not verify payment OTP with incorrect OTP
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:216:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- OTP Endpoints POST /api/otp/payment/verify should validate required fields
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:236:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- OTP Endpoints POST /api/otp/payment/resend should resend payment OTP
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:266:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCircusFn 
- OTP Endpoints POST /api/otp/payment/resend should not resend OTP without payment ID
  - Diagnostic: Error: expected 400 "Bad Request", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:283:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsync
- OTP Endpoints POST /api/otp/payment/resend should not resend OTP for non-existent payment
  - Diagnostic: Error: expected 404 "Not Found", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:293:10) at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28) at new Promise (<anonymous>) at callAsyncCi

## backend/tests/unit/notification/notificationHealthService.test.ts (1 failed tests)

- **Classification:** Notification lifecycle/mock mismatch
- **Confidence:** Low-medium; verify provider ticket contract
- **Owner:** p5_providers_queues
- **Evidence:** Mock assertions/counters disagree with observed call path.
- **Next verification:** Trace invalid-token processing and mock response; fix mock or implementation.

- NotificationHealthService history aggregates avg/min/max and deltas over the window
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 2 Received: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/notificationHealthService.test.ts:199:32) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/address/gps-detection.test.ts (0 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Suite setup failed before assertions
  - Diagnostic:  ● Test suite failed to run TypeError: (0 , testApp_1.createTestApp) is not a function 4 | import { mockGPSLocation, mockReverseGeocode, resetMocks, mockPincodeResolution } from '../helpers/mocks'; 5 | > 6 | const app = createTestApp(); | ^ 7 | 8 | describe('Address Management - GPS Detection', () => { 9 | let authToken: string; at Object.<anonymous> (tests/

## backend/tests/integration/notification/pushGateway.test.ts (1 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- PushGateway Integration Token cleanup on DeviceNotRegistered should remove expoPushToken from user document when Expo returns DeviceNotRegistered
  - Diagnostic: Error: expect(received).toBeUndefined() Received: "ExponentPushToken[invalid-token]" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/pushGateway.test.ts:189:42) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/unit/paymentRecoverySuggestion.test.ts (6 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects non-admin
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:39:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects missing params or both params
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:48:22) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/recovery-suggestion (STEP 3B.3) WEBHOOK_MISSING -> MARK_VERIFYING (HIGH), and no Razorpay client invocation
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:91:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/recovery-suggestion (STEP 3B.3) canAutoExecute=true only when feature flag enabled and FSM allows action
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:136:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/recovery-suggestion (STEP 3B.3) locked intents always return NO_ACTION
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:167:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/recovery-suggestion (STEP 3B.3) CONSISTENT_PAID -> NO_ACTION
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:210:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/deliveryLifecycleEarnings.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Delivery lifecycle: completion credits earnings exactly once delivers via OTP, credits exactly one earning, and rejects duplicate completion
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at setupDeliveredReadyOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryLifecycleEarnings.test.ts:60:121) at processTicksAndRejections (node:internal/process/task_queues:105:5) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/bac

## backend/tests/unit/orderEventBroadcaster.test.ts (4 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- OrderEventBroadcaster broadcastOrderStatusChanged emits to all three rooms via DeliverySocketEmitter when both IDs are present
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: Anything Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:101:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- OrderEventBroadcaster broadcastOrderStatusChanged handles null deliveryBoyId gracefully — does not throw
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledTimes(expected) Expected number of calls: 1 Received number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:134:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- OrderEventBroadcaster broadcastOrderStatusChanged handles null userId gracefully — does not throw
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledTimes(expected) Expected number of calls: 1 Received number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:154:37) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- OrderEventBroadcaster broadcastOrderStatusChanged passes previousStatus as the 'from' OrderStatus value
  - Diagnostic: TypeError: Cannot read properties of undefined (reading '0') at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:214:58) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/routes/__tests__/adminSocketStats.test.ts (0 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Suite setup failed before assertions
  - Diagnostic:  ● Test suite failed to run Route.delete() requires a callback function but got a [object Undefined] 332 | } 333 | ); > 334 | router.delete( | ^ 335 | "/products/:id", 336 | authenticateToken, 337 | requireRole(["admin"]), at Route.<computed> [as delete] (../node_modules/express/lib/router/route.js:216:15) at Function.proto.<computed> [as delete] (../node_mo

## backend/tests/unit/paymentsReconciliation.test.ts (5 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Internal payments reconciliation (read-only) rejects non-admin users
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:34:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments reconciliation (read-only) returns only non-terminal intents and excludes PAID orders
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:86:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments reconciliation (read-only) computes ageMinutes and sorts oldest first
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:135:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments reconciliation (read-only) applies filters and supports cursor pagination
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:197:25) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal payments reconciliation (read-only) returns empty for terminal-only status filter
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:235:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/unit/financeHealthService.test.ts (1 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- financeHealthService flags duplicate ledger entries (same dedupeKey)
  - Diagnostic: MongoBulkWriteError: E11000 duplicate key error collection: vyaparasetu_test_cba7b64c26ee4adcb946b65f6442ad21.ledgerentries index: paymentIntentId_1_eventType_1 dup key: { paymentIntentId: ObjectId('6b159571ae7653ba7ed666e2'), eventType: "CAPTURE" } at OrderedBulkOperation.handleWriteError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/

## backend/tests/property/httpStatusCodeBugCondition.property.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Bug Condition: HTTP Status Code Verification Property 1: Change Password Returns HTTP 401 (not 410) should return HTTP 401 for password change attempts (with auth)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 401 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/httpStatusCodeBugCondition.property.test.ts:80:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/adminRoutes.cvrpRoutes.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Admin CVRP routes operationalization compute -> persist -> assign -> delivery current route -> complete -> route status
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminRoutes.cvrpRoutes.test.ts:76:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modu

## backend/tests/generated/permutations.generated.test.ts (18 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Generated endpoint permutations GET /api/cart customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/cart valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/cart customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/cart valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/orders customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/orders valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/orders customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/orders valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/user/profile customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/user/profile valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations PUT /api/user/profile customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations PUT /api/user/profile valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/admin/orders customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/admin/orders valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/admin/users customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations GET /api/admin/users valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [200, 201, 400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/admin/products customer token on admin path returns 403
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Generated endpoint permutations POST /api/admin/products valid token + missing required body returns 400
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [400, 401, 403, 404] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/deliveryKyc.test.ts (4 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Delivery Partner KYC returns NOT_STARTED for a fresh delivery partner
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:41:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Delivery Partner KYC rejects submit until all required documents are uploaded
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:60:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Delivery Partner KYC completes the full flow: upload → submit → admin verify
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:75:25) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Delivery Partner KYC admin can reject with a reason, and re-upload resets to NOT_STARTED
  - Diagnostic: TypeError: Cannot read properties of null (reading '_id') at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:136:57) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/unit/paymentVerification.test.ts (4 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- GET /internal/payments/verify (STEP 3B.2) rejects non-admin
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:32:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/verify (STEP 3B.2) rejects missing params
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:42:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/verify (STEP 3B.2) WEBHOOK_MISSING when gateway captured but internal not PAID; no DB mutation
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:86:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- GET /internal/payments/verify (STEP 3B.2) discrepancy classifications: AWAITING_CAPTURE / GATEWAY_FAILED / NO_GATEWAY_PAYMENT / CONSISTENT_PAID
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:114:22) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/domains/operations/services/__tests__/stockMonitoring.unit.test.ts (1 failed tests)

- **Classification:** Inventory monitoring wiring/mock contract
- **Confidence:** Medium; activation versus assertion mismatch
- **Owner:** p5_catalog_inventory
- **Evidence:** Tests expect service call or exact import text not observed.
- **Next verification:** Verify active service wiring; update source or test narrowly.

- Stock Monitoring Integration Logic Integration verification should verify stock monitoring is imported in orderBuilder
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected substring: "import { stockMonitorService }" Received string: "import { logger } from '../../../utils/logger'; import mongoose from \"mongoose\"; import crypto from \"crypto\"; import { Cart } from \"../../../models/Cart\"; import { Order } from \"../../../models/Order\"; import { Product } from 

## backend/tests/unit/notification/pushReceiptWorker.test.ts (1 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- PushReceiptWorker DeviceNotRegistered receipt → cleans up the invalid token
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: {"token": "ExponentPushToken[DEAD]"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushReceiptWorker.test.ts:135:33) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/chaos/notificationSelfHealing.chaos.test.ts (1 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- Chaos: Notification self-healing Invalid token cleanup → only the dead device is removed DeviceNotRegistered removes exactly the offending token, not all devices
  - Diagnostic: Error: expect(jest.fn()).toHaveBeenCalledWith(...expected) Expected: {"token": "ExponentPushToken[DEAD_DEVICE]"} Number of calls: 0 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/chaos/notificationSelfHealing.chaos.test.ts:122:35) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/unit/trackingPhase0.test.ts (5 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 0 live tracking GET /api/orders/:id/tracking returns HIDDEN when kill switch is OFF
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:28:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Phase 0 live tracking GET /api/orders/:id/tracking returns OFFLINE contract when customer read is enabled
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:43:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Phase 0 live tracking POST /internal/tracking/location rejects when kill switch is OFF
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:70:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Phase 0 live tracking POST /internal/tracking/location accepts when kill switch is INGEST_ONLY
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:99:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Phase 0 live tracking POST /internal/tracking/location rejects when rider does not own the order (403)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:130:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/stockMonitoring.test.ts (3 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Stock Monitoring Integration Product Update with Stock Monitoring should trigger stock monitoring when stock is updated to low level
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:42:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Stock Monitoring Integration Product Update with Stock Monitoring should not create notification when stock is above threshold
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:70:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Stock Monitoring Integration Product Update with Stock Monitoring should handle stock monitoring errors gracefully without blocking product update
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:103:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/paymentIntents.creation.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- PaymentIntent creation safety invariants (Phase 0) is idempotent: same idempotencyKey returns same PaymentIntent and does not create duplicates
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 201 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentIntents.creation.test.ts:53:25) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- PaymentIntent creation safety invariants (Phase 0) enforces attempt cap: allows attempts 1-3 and rejects attempt 4
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 201 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentIntents.creation.test.ts:103:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/paymentAuthority.falsePositives.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Payment authority hardening (false positives) intent creation + order.paid webhook + frontend handler callback cannot mark PAID and cannot emit PAYMENT_SUCCESS
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 201 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentAuthority.falsePositives.test.ts:60:26) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/adminTrackingPhase6Oncall.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 6 on-call & escalation admin APIs OPS_ADMIN can create policies/schedules, add notes, run escalation tick; OPS_VIEWER is read-only
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingPhase6Oncall.test.ts:24:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_m

## backend/tests/integration/trackingPhase1.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 1 tracking (stream + projection) ingestion -> stream -> projection -> customer API read (CUSTOMER_READ_ENABLED)
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase1.test.ts:60:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Phase 1 tracking (stream + projection) kill switch OFF blocks ingestion and prevents projection/customer read
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 403 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase1.test.ts:109:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/src/domains/operations/services/__tests__/adminAssignment.test.ts (6 failed tests)

- **Classification:** Invalid model fixture
- **Confidence:** High: fixture violates required/enum Order schema
- **Owner:** p5_db_transactions
- **Evidence:** Order validation fails for required totals, enum and address fields.
- **Next verification:** Use canonical valid Order fixture while preserving schema validation.

- Admin Assignment Service assignOrderToAdmin should successfully assign order on first call
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/
- Admin Assignment Service assignOrderToAdmin should return false on second call (idempotent)
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/
- Admin Assignment Service assignOrderToAdmin should handle concurrent assignments (only one succeeds)
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/
- Admin Assignment Service assignOrderToAdmin should use 'system' as default adminId
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/
- Admin Assignment Service assignOrderToAdmin should return false for invalid orderId
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/
- Admin Assignment Service assignOrderToAdmin should return false for non-existent order
  - Diagnostic: ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required. at model.Object.<anonymous>.Document.invalidate (/Users/

## backend/tests/integration/supportRequests.test.ts (3 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Support requests delivery partner raises a request → persists → admin lists → admin resolves
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 201 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:20:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Support requests rejects an empty request and requires authentication
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:66:31) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Support requests non-admin cannot read the support inbox
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:81:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/trackingPhase3.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 3 ETA + SLA enrichment (internal-only) writes ETA/SLA fields in Redis projection but does not leak via customer API
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase3.test.ts:69:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/internalRefunds.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Internal refunds (admin-only) creates an idempotent refund request and allows fetching refund history
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalRefunds.test.ts:54:25) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal refunds (admin-only) rejects non-admin users
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalRefunds.test.ts:98:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/orderRefundVisibility.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Order details exposes refunds (customer-safe) GET /api/orders/:id includes refunds[] when RefundRequest exists
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orderRefundVisibility.test.ts:68:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modul
- Order details exposes refunds (customer-safe) GET /api/orders/:id returns refunds=[] when no refunds exist
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orderRefundVisibility.test.ts:95:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modul

## backend/tests/integration/refundCompletedNotification.integration.test.ts (1 failed tests)

- **Classification:** Refund amount fixture or financial invariant
- **Confidence:** Medium: guard raised OVER_REFUND; validate persisted totals
- **Owner:** p5_orders_payments
- **Evidence:** Refund service rejects amount above completed captures; agent checking CAPTURE row amount.
- **Next verification:** Correct fixture only if ledger mismatches scenario; otherwise investigate aggregation defect.

- M7 — REFUND_COMPLETED customer notification publishes exactly one REFUND_COMPLETED event addressed to the customer
  - Diagnostic: Error: OVER_REFUND at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/refunds/refundService.ts:332:29 at processTicksAndRejections (node:internal/process/task_queues:105:5) at ClientSession.withTransaction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/sessions.ts:750

## backend/tests/integration/trackingPhase2.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 2 tracking enrichment (internal-only) writes Phase-2 enriched projection but does not leak via customer API
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase2.test.ts:60:30) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/unit/stuckPaymentScanner.test.ts (3 failed tests)

- **Classification:** Application contract or behavior - unresolved
- **Confidence:** Low; triage required
- **Owner:** p5_integration_regression
- **Evidence:** Failure exists; shared cause not yet established.
- **Next verification:** Inspect implementation, approved contract and test setup before choosing source or test correction.

- stuckPaymentScanner Paid orders are never touched
  - Diagnostic: TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts
- stuckPaymentScanner Old PAYMENT_PROCESSING moves to VERIFYING
  - Diagnostic: TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts
- stuckPaymentScanner Locked intents are skipped
  - Diagnostic: TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6) at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts

## backend/tests/integration/adminTrackingIncidents.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 5 admin incident APIs OPS_ADMIN can run detection and see incidents; OPS_VIEWER can read but cannot mutate
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingIncidents.test.ts:46:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modu

## backend/tests/integration/refundKillSwitch.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Refund execution kill switch (REFUND_EXECUTION_ENABLED) blocks admin refund initiation when disabled (503)
  - Diagnostic: Error: expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 2 Object { - "error": "REFUND_EXECUTION_DISABLED", + "code": "AUTH_VERIFICATION_UNAVAILABLE", + "message": "Authentication service temporarily unavailable", } at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/refundKill
- Refund execution kill switch (REFUND_EXECUTION_ENABLED) allows refund history queries when disabled
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/refundKillSwitch.test.ts:77:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/adminTracking.test.ts (4 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 4 admin tracking routes requires admin auth for overview
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:16:81) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modul
- Phase 4 admin tracking routes supports ETag polling with 304 when unchanged
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:23:87) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supe
- Phase 4 admin tracking routes allows OPS_ADMIN to toggle kill switch with reason and emits admin action metric
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:47:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/super
- Phase 4 admin tracking routes blocks OPS_VIEWER from toggling kill switch
  - Diagnostic: Error: expected 403 "Forbidden", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:66:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_module

## backend/tests/integration/auditLog.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Audit logging hardening writes an audit record exactly once for refund creation
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auditLog.test.ts:52:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/
- Audit logging hardening does not block the main request when audit persistence fails
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 200 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auditLog.test.ts:76:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/security/idor.test.ts (30 failed tests)

- **Classification:** Security status expectation under fail-closed auth
- **Confidence:** Medium: rejected request; exact code differs
- **Owner:** p5_auth_security
- **Evidence:** Unauthorized access is rejected but tests expect another status; status semantics require contract review.
- **Next verification:** Verify information-disclosure contract; revise only if authorized response permits.

- security: IDOR checks { name: 'customer-admin-check-0', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-1', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-2', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-3', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-4', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-5', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-6', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-7', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-8', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-9', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-10', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-11', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-12', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-13', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-14', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-15', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-16', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-17', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-18', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-19', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-20', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-21', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-22', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-23', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-24', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-25', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-26', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-27', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-28', path: '/api/admin/orders' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: IDOR checks { name: 'customer-admin-check-29', path: '/api/admin/users' } customer cannot access admin resources
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/internalFinanceHealth.test.ts (2 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Internal finance health (read-only) returns deterministic health output (snapshot)
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceHealth.test.ts:13:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modul
- Internal finance health (read-only) rejects non-admin users
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceHealth.test.ts:60:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/integration/internalFinanceReports.test.ts (3 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Internal finance reports (read-only) rejects non-admin users
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403] at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:19:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal finance reports (read-only) requires from/to range
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 400 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:30:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)
- Internal finance reports (read-only) returns stable CSV headers
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:45:8) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modu

## backend/tests/integration/adminTrackingPhase7Learning.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- Phase 7 learning admin APIs OPS_VIEWER can read learning insights; endpoints are read-only
  - Diagnostic: Error: expected 200 "OK", got 503 "Service Unavailable" at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingPhase7Learning.test.ts:16:89) at processTicksAndRejections (node:internal/process/task_queues:105:5) ---- at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/nod

## backend/tests/integration/upiPaymentStatusTruth.test.ts (1 failed tests)

- **Classification:** HTTP integration auth/identity dependency or route defect
- **Confidence:** Medium: observed 503; confirm per endpoint
- **Owner:** p5_auth_security + p5_db_transactions
- **Evidence:** Expected non-503 response but got fail-closed service unavailable. Auth middleware queries PostgreSQL IdentityRepository while PG runtime is disabled; some cases may be route/config errors.
- **Next verification:** For auth-gated requests provide deterministic mocked IdentityRepository identities matching JWT IDs; preserve production fail-closed auth. Inspect remaining 503 causes.

- UPI payment status update is not ledger-backed (documented exception) PUT /api/orders/:orderId/payment-status marks UPI order paid but does not create a CAPTURE ledger entry
  - Diagnostic: Error: expect(received).toBe(expected) // Object.is equality Expected: 410 Received: 503 at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/upiPaymentStatusTruth.test.ts:31:24) at processTicksAndRejections (node:internal/process/task_queues:105:5)

## backend/tests/security/authBypass.test.ts (7 failed tests)

- **Classification:** Security status expectation under fail-closed auth
- **Confidence:** Medium: rejected request; exact code differs
- **Owner:** p5_auth_security
- **Evidence:** Unauthorized access is rejected but tests expect another status; status semantics require contract review.
- **Next verification:** Verify information-disclosure contract; revise only if authorized response permits.

- security: auth bypass attempts blocks bypass attempt: {
  name: 'future iat',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-10',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-17',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-24',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-31',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-38',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
- security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-45',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}
  - Diagnostic: Error: expect(received).toContain(expected) // indexOf Expected value: 503 Received array: [401, 403, 404] at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29 at processTicksAndRejections (node:internal/process/task_queues:105:5)
