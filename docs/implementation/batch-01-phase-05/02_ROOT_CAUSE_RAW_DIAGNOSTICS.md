# Full failure diagnostics from immutable Phase 4 JSON

This companion file preserves each failed test title and the complete Jest failure message from `/tmp/vyaparasetu-phase4/backend-full.json`. It contains stack traces as captured; classification and owner suggestions are in `02_ROOT_CAUSE_CLASSIFICATION.md`.

## backend/tests/integration/notification/analyticsController.test.ts

### Notification Analytics Controller Authentication and Authorization should return 403 when non-admin user requests analytics

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:75:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Authentication and Authorization should return 200 for admin users

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:82:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Aggregated Metrics by Time Period should return metrics grouped by daily period by default

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:150:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Aggregated Metrics by Time Period should return totals across all periods

```text
TypeError: Cannot read properties of undefined (reading 'totals')
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:169:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Aggregated Metrics by Time Period should support hourly period grouping

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:182:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Aggregated Metrics by Time Period should support weekly period grouping

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:197:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Aggregated Metrics by Time Period should reject invalid period values

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:212:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Top Notification Types should return top notification types sorted by volume

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:278:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Top Notification Types should limit top types to 10

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:302:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Top Failure Reasons should return top failure reasons with channel info

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:366:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Push Token Health should return push token health metrics

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:409:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Delivery Rate Warning Threshold should flag notification types with delivery rate below 80%

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:487:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Delivery Rate Warning Threshold should include delivery rate by type with warning flag

```text
Error: expect(received).toBeInstanceOf(expected)

Expected constructor: Array

Received value has no prototype
Received value: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:505:43)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Category and Priority Filters should filter by category

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:575:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Category and Priority Filters should filter by priority

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:589:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Category and Priority Filters should support combined category and priority filters

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:603:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Category and Priority Filters should reject invalid category values

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:618:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Category and Priority Filters should reject invalid priority values

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:627:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Date Range Filtering should default to last 7 days when no date range provided

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:674:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Date Range Filtering should support custom date range

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:695:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Date Range Filtering should reject invalid date formats

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:705:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Response Structure should return complete response structure with all expected fields

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:716:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Notification Analytics Controller Response Structure should handle empty database gracefully

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/analyticsController.test.ts:741:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/deliverySocket.integration.test.ts

### Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion from 0 to 1 after emitStatusChanged

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 0
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliverySocket.integration.test.ts:484:44)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion monotonically across multiple emissions

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 3
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliverySocket.integration.test.ts:533:46)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/__tests__/integration/security-verification.test.ts

### Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should be permanently disabled (returns 410)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 410
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:108:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should not accept PAID even with valid auth

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 410
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:124:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) GET /api/payments/verify/:orderId should be read-only (does not update paymentStatus to PAID without Razorpay confirmation)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:150:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) verification endpoint enforces user ownership – cannot verify another user's order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:181:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint validates order belongs to authenticated user (razorpayOrderId cannot be guessed)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:379:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint returns 404 for invalid ObjectId format

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 404, 500]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:388:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Security Verification Tests (NFR-003, BR-006) 4. Only backend can mark order as PAID (BR-006) webhook with valid signature correctly marks order as PAID (authorized path)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/security-verification.test.ts:576:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/__tests__/integration/payment-flow.test.ts

### Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PENDING on first poll before payment is captured (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:144:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID after order is marked paid (simulating webhook capture) (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:162:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID on first poll when webhook processed before polling starts (BR-005)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:179:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID consistently for an already-paid order (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:194:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should include verifiedAt timestamp in PAID response (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:207:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return PENDING when polling before any payment event (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:223:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when order is already marked FAILED (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:253:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED after payment failure is recorded (BR-002)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:270:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 3: Create order → Timeout → Show timeout message should consistently return PENDING across 20 polling attempts (BR-003)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:288:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart (order still PENDING) (BR-004)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:330:32)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should return PAID on resume when payment completed during app downtime (BR-004)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:347:32)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should still serve stale orders (> 1 hour old) – backend has no age restriction (BR-004)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:382:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should reflect PAID on next poll after webhook updates order mid-polling (BR-005)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:400:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately when webhook processed before first poll (BR-005)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:428:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should handle idempotent duplicate webhook: order stays PAID with same payment ID (BR-005)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:453:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 when user tries to verify another user's order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:536:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 for non-existent order ID

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:546:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Performance (NFR-001) should respond to verification poll within 500ms

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:564:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Backend Payment Flow – Integration Tests Performance (NFR-001) should handle concurrent polling requests without errors

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:580:28
    at Array.forEach (<anonymous>)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/payment-flow.test.ts:579:17)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/property/networkBindingPreservation.property.test.ts

### Preservation Property: All Existing Functionality Property 2: Backend Preservation - Server Startup Logic should verify production mode uses PORT environment variable without fallback

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: "5001"
Received: "5002"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingPreservation.property.test.ts:136:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Preservation Property: All Existing Functionality Property 2: Backend Preservation - Environment Validation should verify environment validation is preserved

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingPreservation.property.test.ts:339:35)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Preservation Property: All Existing Functionality Property 2: Comprehensive Preservation with Property-Based Testing should verify all non-port-related code remains unchanged

```text
Error: Property failed after 1 tests
{ seed: -1352479462, path: "0", endOnFailure: true }
Counterexample: [{"testScenario":"background_services"}]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/cancellationRefund.test.ts

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PAID order → inventory restored, exactly one refund, ledger consistent

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:168:60)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PACKED (paid) order → committed inventory restored exactly once

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:226:60)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency duplicate cancellation does NOT create a second refund or double-restore inventory

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:269:48)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency rejects impossible terminal transitions (CANCELLED → DELIVERED/PACKED) safely

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:301:25)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cannot cancel an already-DELIVERED order (no refund, stays DELIVERED)

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at createPaidConfirmedOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:129:71)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:327:25)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cancelling an UNPAID order restores inventory but creates NO refund

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cancellationRefund.test.ts:385:121)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/notification/bulkDispatcher.test.ts

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should create a bulk job with valid data

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:373:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request without title

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:396:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid category

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:417:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid target segment

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:437:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject non-admin users

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:457:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return job status

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:498:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 404 for non-existent job

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:518:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 400 for invalid job ID

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:532:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should cancel a processing job via API

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:560:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should return error for already completed job

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:591:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should reject non-admin users

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/bulkDispatcher.test.ts:607:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/__tests__/integration/performance-validation.test.ts

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a PENDING order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:139:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for an already-PAID order (fast path)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:165:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a FAILED order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:181:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a non-existent order (404 path)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:195:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should maintain < 500ms response time across 10 sequential requests

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:210:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should handle 5 concurrent requests all within 500ms

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:238:28
    at Array.forEach (<anonymous>)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:237:17)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should serve all 20 polling attempts without error (backend supports full polling window)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:374:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should complete verification before 40-second window when payment is captured mid-polling

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:397:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should confirm each poll response time stays within the 2-second interval budget

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:442:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent response shape across all polling attempts

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:478:28
    at Array.forEach (<anonymous>)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:477:17)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent PAID response shape after verification

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/__tests__/integration/performance-validation.test.ts:506:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts

### UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should create order with Razorpay order ID and verify payment successfully

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:139:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should handle polling before webhook arrives

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:161:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should handle failed payment via webhook

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:223:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when polling after payment failure

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:240:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should return PENDING status after maximum polling attempts

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:259:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should handle timeout scenario gracefully

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: "PENDING"
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:284:44)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:308:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should handle stale pending orders (> 1 hour old)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:329:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately if webhook processed before first poll

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:352:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should handle webhook arriving during polling

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: "PENDING"
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:368:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Security and Error Handling should return 404 for non-existent order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:460:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Security and Error Handling should prevent user from verifying another user's order

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:478:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Performance and Reliability should handle concurrent polling requests

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:502:33
    at Array.forEach (<anonymous>)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:501:17)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### UPI Payment End-to-End Flow Integration Tests Performance and Reliability should respond within acceptable time limit

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts:523:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/services/__tests__/cloudinaryService.test.ts

### CloudinaryService uploadVideo should upload video and return correct metadata structure

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should extract thumbnail from eager transformation (CRITICAL IMPROVEMENT 2)

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should fallback to transformation API when eager transformation fails

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should fallback to transformation API when eager has no thumbnail

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should handle upload with custom folder and publicId options

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should handle missing duration in upload result

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should handle error during upload

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService uploadVideo should handle null result from upload

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService deleteVideo should delete both video and thumbnail successfully

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService deleteVideo should succeed even if thumbnail deletion fails

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService deleteVideo should return error when video deletion fails

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService deleteVideo should handle publicId with file extension

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService getVideoMetadata should retrieve video metadata successfully

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService getVideoMetadata should handle missing duration in metadata

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService getVideoMetadata should return null when video not found

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService getVideoMetadata should return null on API error

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService Edge Cases should handle empty buffer upload

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService Edge Cases should handle very long publicId

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### CloudinaryService Edge Cases should handle special characters in publicId

```text
TypeError: cloudinaryService_1.CloudinaryService is not a constructor
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/services/__tests__/cloudinaryService.test.ts:49:15)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:246:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

## backend/tests/integration/versionControl.test.ts

### Integration Tests: Version Control API GET /api/admin/products/:id/versions should return paginated version history

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions should respect pagination limits

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions should cap limit at 100 to prevent DB load spike

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 404 for invalid product ID

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 401 without authentication

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return specific version snapshot

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 404 for non-existent version

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for invalid version number

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for negative version number

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 401 without authentication

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for non-existent version

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for invalid version number

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for negative version number

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 401 without authentication

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for invalid product ID

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should attempt rollback and return success or transaction error

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API Product Update Integration should create version on product update

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API Product Update Integration should NOT create version for no-op update

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API Product Publish Integration should create version on product publish

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API Concurrency Tests should handle concurrent version creation safely

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Integration Tests: Version Control API Archival Tests should archive old versions beyond 50

```text
TypeError: (0 , testApp_1.createTestApp) is not a function
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/versionControl.test.ts:43:30)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusHook (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:281:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:95:7)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

## backend/tests/unit/notification/pushGateway.test.ts

### PushGateway processTickets (_processTickets) should cleanup token and resolve on DeviceNotRegistered error

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: {"token": "ExponentPushToken[test]"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushGateway.test.ts:171:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### PushGateway sendBatchWithRetry (_sendBatchWithRetry) should handle mixed ticket results (some ok, some errors)

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: {"token": "ExponentPushToken[test]"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushGateway.test.ts:348:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/fullOrderLifecycle.test.ts

### Full Order Lifecycle - Integration should complete entire order lifecycle safely

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/fullOrderLifecycle.test.ts:196:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/src/models/__tests__/Product.video.test.ts

### Product Model - Video Validation Video field is optional should create a product without video field (null)

```text
Error: expect(received).toBeNull()

Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:25:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Product Model - Video Validation Video field is optional should create a product with complete video metadata

```text
Error: expect(received).toBeDefined()

Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:66:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Product Model - Video Validation Video URL validation should reject empty string for video URL

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc1f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.073Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.073Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:92:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video URL validation should reject whitespace-only string for video URL

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc24", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.129Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.129Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:111:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video thumbnail validation should reject empty string for video thumbnail

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc2a", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.163Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.163Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:132:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video thumbnail validation should reject whitespace-only string for video thumbnail

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc2f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.209Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.209Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:151:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video publicId validation should reject empty string for video publicId

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc33", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.227Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.227Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:172:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video publicId validation should reject whitespace-only string for video publicId

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc37", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.239Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.239Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:191:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video duration validation should reject negative duration

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc3b", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.256Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.256Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:213:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video duration validation should reject zero duration

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc3f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.270Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.270Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:233:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video duration validation should accept positive duration

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 15.5
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:255:39)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Product Model - Video Validation Video hash validation should reject empty string for video hash

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc4b", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.315Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.315Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:299:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video hash validation should reject whitespace-only string for video hash

```text
Error: expect(received).rejects.toThrow()

Received promise resolved instead of rejected
Resolved to value: {"__v": 0, "_id": "6b1594b1e528dda0349abc4f", "category": "chocolates", "createdAt": 2026-12-06T17:00:33.327Z, "deletedAt": null, "description": "Test Description", "embedding": [], "gstRate": 18, "images": [], "isActive": true, "isSellable": true, "name": "Test Product", "price": 100, "pricePerUnit": 100, "reservedStock": 0, "status": "published", "stock": 10, "tags": [], "updatedAt": 2026-12-06T17:00:33.327Z, "videos": [], "weight": 1}
    at expect (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/expect/build/index.js:113:15)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:319:13)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Product Model - Video Validation Video hash validation should accept valid hash string

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: "a3f5b2c1d4e6f7g8h9i0j1k2l3m4n5o6p7q8r9s0t1u2v3w4x5y6z7"
Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:363:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Product Model - Video Validation Backward compatibility should allow adding video field to existing products

```text
Error: expect(received).toBeDefined()

Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:434:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Product Model - Video Validation Backward compatibility should allow removing video field from products

```text
Error: expect(received).toBeDefined()

Received: undefined
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/models/__tests__/Product.video.test.ts:455:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/products.test.ts

### Products Endpoints POST /api/products (Admin only) should create product as admin

```text
Error: expected 201 "Created", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:209:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should support pricePerUnit field

```text
Error: expected 201 "Created", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:234:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should default pricePerUnit to price if not provided

```text
Error: expected 201 "Created", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:256:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should reject pricePerUnit > price

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:278:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should support decimal pricing (e.g. ₹1.5)

```text
Error: expected 201 "Created", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:297:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should not create product as regular user

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:316:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints POST /api/products (Admin only) should validate required fields

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:344:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints PUT /api/products/:id (Admin only) should update product as admin

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:372:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints PUT /api/products/:id (Admin only) should not update product with invalid ID

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:391:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints DELETE /api/products/:id (Admin only) should delete product as admin

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:412:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Products Endpoints DELETE /api/products/:id (Admin only) should not delete product with invalid ID

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/products.test.ts:428:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/property/httpStatusCodePreservation.property.test.ts

Suite setup message:

```text
  ● Test suite failed to run

    TypeError: (0 , testApp_1.createTestApp) is not a function

      27 | import Otp from "../../src/models/Otp";
      28 |
    > 29 | const app = createTestApp();
         |                          ^
      30 |
      31 | const numRuns = process.env.CI_NIGHTLY === "true" ? 1000 : 20;
      32 |

      at Object.<anonymous> (tests/property/httpStatusCodePreservation.property.test.ts:29:26)

```

## backend/tests/integration/orders.test.ts

### Orders Endpoints POST /api/orders/create should create order from cart

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:73:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Orders Endpoints POST /api/orders/create should not create order with empty cart

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:108:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints POST /api/orders/create should validate delivery address

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:126:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints POST /api/orders/create should check pincode serviceability

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:173:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders should get user orders

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:197:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders should filter orders by status

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:215:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id should get order by ID

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:244:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id should not get order of another user

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:261:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id should return 404 for non-existent order

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:270:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id should return 400 for invalid order ID

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:279:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints PUT /api/orders/:id/cancel should cancel pending order

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:308:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints PUT /api/orders/:id/cancel should cancel confirmed order

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:323:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints PUT /api/orders/:id/cancel should not cancel order of another user

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:335:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id/tracking returns HIDDEN when customer tracking is disabled (Phase 0)

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:372:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id/tracking returns OFFLINE contract when customer tracking is enabled (Phase 0)

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:383:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints GET /api/orders/:id/tracking should return 404 for non-existent order

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:395:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints Admin order action endpoints should confirm order as admin

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:418:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints Admin order action endpoints should not allow regular user to confirm order

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:428:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Orders Endpoints Admin order action endpoints should return 409 for invalid transition (pack before confirm)

```text
Error: expected 409 "Conflict", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orders.test.ts:437:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts

### DeliveryTracker Service updateLifecycleStatus should update lifecycle status for push channel with 'sent' status

```text
Error: expect(jest.fn()).toHaveBeenCalledTimes(expected)

Expected number of calls: 1
Received number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:50:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should update lifecycle status for socket channel with 'sent' status

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:63:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should update lifecycle status for inApp channel with 'delivered' status

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:73:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should include error field when status is 'failed'

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:82:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should clear error field when status is not 'failed'

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:92:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should warn when notification not found

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: "[DeliveryTracker] Notification not found for lifecycle update", ObjectContaining {"channel": "push", "notificationId": "6b1594c2319a8629c7c8fb45", "status": "sent"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:115:27)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should NOT throw when database update fails

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: "[DeliveryTracker] Failed to update lifecycle status", ObjectContaining {"error": "DB connection lost", "notificationId": "6b1594c2319a8629c7c8fb45"}
Received: "[DeliveryTracker] Failed to update lifecycle status", {"channel": "push", "error": "Notification_1.default.findOneAndUpdate is not a function", "notificationId": "6b1594c2319a8629c7c8fb45", "status": "sent"}

Number of calls: 1
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:132:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should log info on successful update

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: "[DeliveryTracker] Lifecycle status updated", ObjectContaining {"channel": "push", "notificationId": "6b1594c2319a8629c7c8fb45", "status": "delivered"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:146:27)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should handle 'opened' status for inApp channel

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:161:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### DeliveryTracker Service updateLifecycleStatus should handle 'clicked' status for push channel

```text
TypeError: undefined is not iterable (cannot read property Symbol(Symbol.iterator))
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/communication/services/__tests__/deliveryTracker.test.ts:170:29)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/domains/invoice/__tests__/invoice.test.ts

### Invoice System Invoice Number Generation should generate sequential invoice numbers

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Number Generation should format invoice numbers correctly

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Number Generation should include correct financial year

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Number Generation should not generate duplicate invoice numbers under concurrent load

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Eligibility should not allow invoice for unpaid order

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Eligibility should not allow invoice for failed order

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Eligibility should not allow duplicate invoice generation

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Eligibility should allow invoice for paid order without invoice

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Generation should generate invoice for paid order

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Generation should not generate invoice for unpaid order

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Generation should be idempotent - return same invoice number on repeated calls

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Generation should attach invoice items with correct GST breakdown

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Generation should use IGST for inter-state orders

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Data Retrieval should return null for order without invoice

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Invoice Data Retrieval should return complete invoice data for invoiced order

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Invoice System Currency Rounding should round all currency values to 2 decimal places

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

## backend/tests/unit/paymentRecoveryExecute.test.ts

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when feature flag is OFF

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:61:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when recovery execution kill switch is OFF

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:101:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks invalid FSM transition

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:138:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks non-admin

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:156:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) rejects missing or invalid confirmation

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:184:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks CAPTURED intent

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:219:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks when order is PAID

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:257:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) executes allowed transition and writes audit exactly once

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoveryExecute.test.ts:295:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/cart.test.ts

### Cart Endpoints POST /api/cart/add should add item to cart

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:32:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints POST /api/cart/add should use pricePerUnit for total calculation if available

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:54:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints POST /api/cart/add should update quantity if item already exists in cart

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:72:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints POST /api/cart/add should not add item with insufficient stock

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:89:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints POST /api/cart/add should not add item for non-existent product

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:105:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints POST /api/cart/add should validate required fields

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:129:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints GET /api/cart should get user cart

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:148:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints GET /api/cart should return empty cart for new user

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:164:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints PUT /api/cart/update should update item quantity

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:199:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints PUT /api/cart/update should remove item if quantity is 0

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:216:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints PUT /api/cart/update should not update quantity beyond stock

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:233:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints PUT /api/cart/update should not update non-existent item

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:249:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints DELETE /api/cart/remove should remove item from cart

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:283:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints DELETE /api/cart/remove should not remove non-existent item

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:295:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints DELETE /api/cart/remove should validate product ID

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:314:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints DELETE /api/cart/clear should clear entire cart

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:333:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints Cart with multiple items should handle multiple items correctly

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:375:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints Cart with multiple items should update one item without affecting others

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:391:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Cart Endpoints Cart with multiple items should remove one item without affecting others

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/cart.test.ts:402:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/payment/backend-polling.test.ts

Suite setup message:

```text
  ● Test suite failed to run

    TypeError: (0 , testApp_1.createTestApp) is not a function

      4 | import { mockRazorpayWebhook, mockPaymentIntent } from '../helpers/mocks';
      5 |
    > 6 | const app = createTestApp();
        |                          ^
      7 |
      8 | describe('Payment System - Backend Polling', () => {
      9 |   let authToken: string;

      at Object.<anonymous> (tests/payment/backend-polling.test.ts:6:26)

```

## backend/tests/address/manual-entry.test.ts

Suite setup message:

```text
  ● Test suite failed to run

    TypeError: (0 , testApp_1.createTestApp) is not a function

      4 | import { mockPincodeCheck, mockPincodeResolution } from '../helpers/mocks';
      5 |
    > 6 | const app = createTestApp();
        |                          ^
      7 |
      8 | describe('Address Management - Manual Pincode Entry', () => {
      9 |   let authToken: string;

      at Object.<anonymous> (tests/address/manual-entry.test.ts:6:26)

```

## backend/tests/property/adminProductsPreservationSimple.property.test.ts

### Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Route Existence Preservation should confirm POST /api/admin/products route does NOT exist (bug condition)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 404
Received: 401
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:131:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: API Products Routes Preservation should preserve GET /api/products/:id route existence

```text
Error: expect(received).not.toBe(expected) // Object.is equality

Expected: not 404
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:156:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Authentication Patterns Preservation should preserve valid token handling

```text
Error: expect(received).not.toBe(expected) // Object.is equality

Expected: not 401
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/adminProductsPreservationSimple.property.test.ts:236:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Property-Based Route Behavior Tests should preserve authentication token validation patterns

```text
Error: Property failed after 1 tests
{ seed: 528739696, path: "0", endOnFailure: true }
Counterexample: ["/api/products","invalid-token"]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/property/deliverySocket.property.test.ts

### Property 1: Emission targets all three rooms for every status change io.to() is called with delivery:{riderId}, admin_room, and order:{userId} for every valid order

```text
Error: Property failed after 1 tests
{ seed: -801469210, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true }
Counterexample: [{"_id":"a0000aaaa00000a00aa0a0aa","deliveryBoyId":"aa0aaa0a0a0aaaa000aaaa0a","userId":"a0000aa0aa0aa000a0a000a0","orderStatus":"ASSIGNED","deliveryStatus":"unassigned","paymentMethod":"cod","deliveryOtpGeneratedAt":null,"address":{"lat":0,"lng":0}},{"codCollected":false,"isNext":false,"riderHasLocation":false},"ASSIGNED"]
Shrunk 73 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/property/videoRegistry.property.test.ts

### Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video url

```text
Error: Property failed after 1 tests
{ seed: -1643639725, path: "0", endOnFailure: true }
Counterexample: ["  \t  \n  "]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video thumbnail

```text
Error: Property failed after 1 tests
{ seed: -678341489, path: "0", endOnFailure: true }
Counterexample: ["\n"]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video publicId

```text
Error: Property failed after 1 tests
{ seed: 1008151071, path: "0", endOnFailure: true }
Counterexample: ["\n"]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should reject non-positive duration values

```text
Error: Property failed after 1 tests
{ seed: 744731068, path: "0", endOnFailure: true }
Counterexample: [0]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video hash when provided

```text
Error: Property failed after 1 tests
{ seed: -1605762778, path: "0", endOnFailure: true }
Counterexample: ["\t"]
Shrunk 0 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata with all required fields

```text
Error: Property failed after 1 tests
{ seed: -1939408857, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true }
Counterexample: [{"url":"http://a.aa","thumbnail":"http://a.aa","publicId":"!","duration":0.10000000149011612,"hash":"0000000000000000000000000000000000000000000000000000000000000000"}]
Shrunk 77 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata without optional fields (duration and hash)

```text
Error: Property failed after 1 tests
{ seed: 1253617144, path: "0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0:0", endOnFailure: true }
Counterexample: [{"url":"http://a.aa","thumbnail":"http://a.aa","publicId":"!"}]
Shrunk 17 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Property-Based Tests: VideoRegistry Schema Validation should validate all string fields simultaneously with various invalid inputs

```text
Error: Property failed after 1 tests
{ seed: 315273296, path: "0:0:0:0:0", endOnFailure: true }
Counterexample: [{"urlValid":false,"thumbnailValid":false,"publicIdValid":false}]
Shrunk 4 time(s)

Hint: Enable verbose mode in order to have the list of all failing values encountered during the run
    at buildError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2449:16)
    at asyncThrowIfFailed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/fast-check/lib/cjs/fast-check.js:2461:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/property/networkBindingBugCondition.property.test.ts

### Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify server logs include .local hostname for mobile connection

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:105:41)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify os module is imported for hostname detection

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:123:27)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify EXPO_PUBLIC_API_URL uses .local hostname (not raw IP)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: false
Received: true
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:161:27)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify frontend API URL is stable across networks

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/networkBindingBugCondition.property.test.ts:198:33)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

## backend/tests/integration/deliveryReassignment.test.ts

### Delivery reassignment: ownership transfers atomically; old rider locked out after A→B reassignment, Rider A is locked out and Rider B owns the order

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:80:34)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Delivery reassignment: ownership transfers atomically; old rider locked out cannot reassign once the order is already PICKED_UP

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:117:34)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Delivery reassignment: ownership transfers atomically; old rider locked out after reassignment, the old rider can no longer inject customer-facing location

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at packedPaidOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:60:121)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryReassignment.test.ts:139:36)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/auth.test.ts

### Authentication Endpoints POST /api/auth/signup should signup a new user successfully

```text
Error: expected 201 "Created", got 409 "Conflict"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:22:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/signup should not signup user with duplicate email

```text
Error: expected 400 "Bad Request", got 409 "Conflict"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:43:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/signup should not signup user with duplicate phone

```text
Error: expected 400 "Bad Request", got 409 "Conflict"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:61:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/refresh should refresh tokens with valid refresh token

```text
Error: expected 200 "OK", got 401 "Unauthorized"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:147:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/logout should logout authenticated user

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:185:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/complete-profile should complete user profile

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Authentication Endpoints POST /api/auth/complete-profile should not complete profile without authentication

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Authentication Endpoints POST /api/auth/complete-profile should validate phone number format

```text
ValidationError: User validation failed: phone: Path `phone` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Authentication Endpoints POST /api/auth/change-password should change password with correct current password

```text
Error: expected 401 "Unauthorized", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:279:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints POST /api/auth/change-password should not change password with incorrect current password

```text
Error: expected 401 "Unauthorized", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:294:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints GET /api/auth/me should get current user profile

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:327:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Authentication Endpoints DELETE /api/auth/delete-account should delete user account

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auth.test.ts:356:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/unit/paymentRecovery.test.ts

### Internal payments manual recovery hooks rejects non-admin users

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:17:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks rejects invalid paymentIntentId

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:29:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks rejects short reason

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:55:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks does not allow modifying CAPTURED intents

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:82:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks does not allow modifying intents when order is PAID

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:113:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks MARK_VERIFYING allowed only from PAYMENT_PROCESSING or PAYMENT_RECOVERABLE

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:143:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks MARK_RECOVERABLE allowed only from CREATED, GATEWAY_ORDER_CREATED, PAYMENT_PROCESSING

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:188:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments manual recovery hooks locked intents cannot be modified (except LOCK_PERMANENTLY idempotent ok)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 409
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecovery.test.ts:233:28)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts

### Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify authorization works correctly

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts:173:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify request payload compatibility

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 500]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminOrderApiCompatibilityFinal.test.ts:213:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts

### Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for each order item after order creation

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: "6b159520eb060ce692bab88d", Any<Number>

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:163:54)
```

### Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for multiple items in order

```text
Error: expect(jest.fn()).toHaveBeenCalledTimes(expected)

Expected number of calls: 2
Received number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:240:54)
```

### Stock Monitoring Integration with Order Placement Stock monitoring after order placement should pass updated stock level to evaluateStockLevel

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: "6b159521eb060ce692bab933", 8

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts:342:54)
    at runNextTicks (node:internal/process/task_queues:65:5)
    at listOnTimeout (node:internal/timers:575:9)
    at processTimers (node:internal/timers:549:7)
```

## backend/tests/integration/otp.test.ts

### OTP Endpoints POST /api/otp/verification/generate should generate verification OTP for authenticated user

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:20:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/generate should generate payment OTP for valid order

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:116:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/generate should not generate payment OTP for unauthorized order

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:145:10)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/generate should validate required fields

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:155:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/generate should validate card details

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:174:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/verify should verify payment OTP with correct OTP

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:205:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/verify should not verify payment OTP with incorrect OTP

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:216:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/verify should validate required fields

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:236:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/resend should resend payment OTP

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:266:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/resend should not resend OTP without payment ID

```text
Error: expected 400 "Bad Request", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:283:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### OTP Endpoints POST /api/otp/payment/resend should not resend OTP for non-existent payment

```text
Error: expected 404 "Not Found", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/otp.test.ts:293:10)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/unit/notification/notificationHealthService.test.ts

### NotificationHealthService history aggregates avg/min/max and deltas over the window

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 2
Received: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/notificationHealthService.test.ts:199:32)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/address/gps-detection.test.ts

Suite setup message:

```text
  ● Test suite failed to run

    TypeError: (0 , testApp_1.createTestApp) is not a function

      4 | import { mockGPSLocation, mockReverseGeocode, resetMocks, mockPincodeResolution } from '../helpers/mocks';
      5 |
    > 6 | const app = createTestApp();
        |                          ^
      7 |
      8 | describe('Address Management - GPS Detection', () => {
      9 |   let authToken: string;

      at Object.<anonymous> (tests/address/gps-detection.test.ts:6:26)

```

## backend/tests/integration/notification/pushGateway.test.ts

### PushGateway Integration Token cleanup on DeviceNotRegistered should remove expoPushToken from user document when Expo returns DeviceNotRegistered

```text
Error: expect(received).toBeUndefined()

Received: "ExponentPushToken[invalid-token]"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/notification/pushGateway.test.ts:189:42)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/unit/paymentRecoverySuggestion.test.ts

### GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects non-admin

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:39:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects missing params or both params

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:48:22)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/recovery-suggestion (STEP 3B.3) WEBHOOK_MISSING -> MARK_VERIFYING (HIGH), and no Razorpay client invocation

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:91:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/recovery-suggestion (STEP 3B.3) canAutoExecute=true only when feature flag enabled and FSM allows action

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:136:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/recovery-suggestion (STEP 3B.3) locked intents always return NO_ACTION

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:167:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/recovery-suggestion (STEP 3B.3) CONSISTENT_PAID -> NO_ACTION

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentRecoverySuggestion.test.ts:210:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/deliveryLifecycleEarnings.test.ts

### Delivery lifecycle: completion credits earnings exactly once delivers via OTP, credits exactly one earning, and rejects duplicate completion

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at setupDeliveredReadyOrder (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryLifecycleEarnings.test.ts:60:121)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryLifecycleEarnings.test.ts:102:60)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/unit/orderEventBroadcaster.test.ts

### OrderEventBroadcaster broadcastOrderStatusChanged emits to all three rooms via DeliverySocketEmitter when both IDs are present

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: Anything

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:101:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### OrderEventBroadcaster broadcastOrderStatusChanged handles null deliveryBoyId gracefully — does not throw

```text
Error: expect(jest.fn()).toHaveBeenCalledTimes(expected)

Expected number of calls: 1
Received number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:134:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### OrderEventBroadcaster broadcastOrderStatusChanged handles null userId gracefully — does not throw

```text
Error: expect(jest.fn()).toHaveBeenCalledTimes(expected)

Expected number of calls: 1
Received number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:154:37)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### OrderEventBroadcaster broadcastOrderStatusChanged passes previousStatus as the 'from' OrderStatus value

```text
TypeError: Cannot read properties of undefined (reading '0')
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/orderEventBroadcaster.test.ts:214:58)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/routes/__tests__/adminSocketStats.test.ts

Suite setup message:

```text
  ● Test suite failed to run

    Route.delete() requires a callback function but got a [object Undefined]

      332 |   }
      333 | );
    > 334 | router.delete(
          |              ^
      335 |   "/products/:id",
      336 |   authenticateToken,
      337 |   requireRole(["admin"]),

      at Route.<computed> [as delete] (../node_modules/express/lib/router/route.js:216:15)
      at Function.proto.<computed> [as delete] (../node_modules/express/lib/router/index.js:521:19)
      at Object.<anonymous> (src/routes/admin.ts:334:14)
      at Object.<anonymous> (src/routes/__tests__/adminSocketStats.test.ts:8:1)

```

## backend/tests/unit/paymentsReconciliation.test.ts

### Internal payments reconciliation (read-only) rejects non-admin users

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:34:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments reconciliation (read-only) returns only non-terminal intents and excludes PAID orders

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:86:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments reconciliation (read-only) computes ageMinutes and sorts oldest first

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:135:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments reconciliation (read-only) applies filters and supports cursor pagination

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:197:25)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal payments reconciliation (read-only) returns empty for terminal-only status filter

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentsReconciliation.test.ts:235:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/unit/financeHealthService.test.ts

### financeHealthService flags duplicate ledger entries (same dedupeKey)

```text
MongoBulkWriteError: E11000 duplicate key error collection: vyaparasetu_test_cba7b64c26ee4adcb946b65f6442ad21.ledgerentries index: paymentIntentId_1_eventType_1 dup key: { paymentIntentId: ObjectId('6b159571ae7653ba7ed666e2'), eventType: "CAPTURE" }
    at OrderedBulkOperation.handleWriteError (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/bulk/common.ts:1207:13)
    at executeCommands (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/bulk/common.ts:590:19)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/bulk/common.ts:1190:16
    at MongoClient.withSession (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/mongo_client.ts:949:14)
    at OrderedBulkOperation.execute (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/bulk/common.ts:1189:14)
    at Collection.bulkWrite (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/collection.ts:391:12)
    at Collection.insertMany (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/collection.ts:324:19)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/financeHealthService.test.ts:196:5)
```

## backend/tests/property/httpStatusCodeBugCondition.property.test.ts

### Bug Condition: HTTP Status Code Verification Property 1: Change Password Returns HTTP 401 (not 410) should return HTTP 401 for password change attempts (with auth)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 401
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/property/httpStatusCodeBugCondition.property.test.ts:80:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/adminRoutes.cvrpRoutes.test.ts

### Admin CVRP routes operationalization compute -> persist -> assign -> delivery current route -> complete -> route status

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminRoutes.cvrpRoutes.test.ts:76:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/generated/permutations.generated.test.ts

### Generated endpoint permutations GET /api/cart customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/cart valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/cart customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/cart valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/orders customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/orders valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/orders customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/orders valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/user/profile customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/user/profile valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations PUT /api/user/profile customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:121:45)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations PUT /api/user/profile valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/admin/orders customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/admin/orders valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/admin/users customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations GET /api/admin/users valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [200, 201, 400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:144:50)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/admin/products customer token on admin path returns 403

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:118:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Generated endpoint permutations POST /api/admin/products valid token + missing required body returns 400

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [400, 401, 403, 404]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/generated/permutations.generated.test.ts:141:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/deliveryKyc.test.ts

### Delivery Partner KYC returns NOT_STARTED for a fresh delivery partner

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:41:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Delivery Partner KYC rejects submit until all required documents are uploaded

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:60:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Delivery Partner KYC completes the full flow: upload → submit → admin verify

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:75:25)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Delivery Partner KYC admin can reject with a reason, and re-upload resets to NOT_STARTED

```text
TypeError: Cannot read properties of null (reading '_id')
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/deliveryKyc.test.ts:136:57)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/unit/paymentVerification.test.ts

### GET /internal/payments/verify (STEP 3B.2) rejects non-admin

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:32:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/verify (STEP 3B.2) rejects missing params

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:42:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/verify (STEP 3B.2) WEBHOOK_MISSING when gateway captured but internal not PAID; no DB mutation

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:86:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### GET /internal/payments/verify (STEP 3B.2) discrepancy classifications: AWAITING_CAPTURE / GATEWAY_FAILED / NO_GATEWAY_PAYMENT / CONSISTENT_PAID

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/paymentVerification.test.ts:114:22)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/domains/operations/services/__tests__/stockMonitoring.unit.test.ts

### Stock Monitoring Integration Logic Integration verification should verify stock monitoring is imported in orderBuilder

```text
Error: expect(received).toContain(expected) // indexOf

Expected substring: "import { stockMonitorService }"
Received string:    "import { logger } from '../../../utils/logger';
import mongoose from \"mongoose\";
import crypto from \"crypto\";
import { Cart } from \"../../../models/Cart\";
import { Order } from \"../../../models/Order\";
import { Product } from \"../../../models/Product\";
import { User } from \"../../../models/User\";
import { OrderStatus } from \"../../orders/enums/OrderStatus\";
import { publish } from \"../../events/eventBus\";
import { stableEventId } from \"../../events/eventId\";
import { createOrderCreatedEvent } from \"../../events/order.events\";
import { inventoryReservationService } from \"../../orders/services/inventoryReservationService\";
import { calculateDeliveryFee } from \"../../../utils/deliveryFeeCalculator\";
import { calculateProductPricingContext } from \"./deliveryPricingService\";
import {
  applyDistrictOverride,
  resolvePincodeDetails,
} from \"../../../utils/pincodeResolver\";
import { isPincodeServiceable } from \"../../../config/serviceablePincodes\";
import { checkDeliveryAvailability } from \"../../../services/deliveryService\";
import { createRazorpayPaymentIntent } from \"../../payments/services/paymentIntentService\";
import { PaymentIntent } from \"../../payments/models/PaymentIntent\";
import { paymentMetricsService } from \"../../payments/services/paymentMetricsService\";
// Default GST rate (18%) - can be overridden via environment variable
const DEFAULT_GST_RATE = Number(process.env.DEFAULT_GST_RATE || 18);·
// Round to 2 decimal places for currency
const round2 = (n: number): number => Math.round(n * 100) / 100;·
const SELLABLE_PRODUCT_FILTER: any = {
  deletedAt: null,
  isSellable: { $ne: false },
};·
type PaymentMethod = \"cod\" | \"upi\" | \"razorpay\";·
export type CreateOrderFromCartResult = {
  order: any;
  created: boolean;
};·
const isValidIndianMobile = (phone: string): boolean => {
  const cleaned = String(phone || \"\").trim();
  return /^[6-9]\\d{9}$/.test(cleaned);
};·
const hasValidCoordinates = (addr: any): boolean => {
  const lat = addr?.lat;
  const lng = addr?.lng;
  // STRICT validation: must be finite numbers
  // null, undefined, NaN, Infinity are all rejected
  // Note: 0 is valid (equator/prime meridian)
  return (
    typeof lat === \"number\" &&
    typeof lng === \"number\" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
};·
/**
 * Calculate GST for order items
 * For intra-state supply: CGST + SGST (each half of GST rate)
 * For inter-state supply: IGST (full GST rate)
 *·
 * @param items - Order items with price and quantity
 * @param sellerState - Seller's state (from env or config)
 * @param buyerState - Buyer's state from address
 * @returns GST breakdown and total
 */
function calculateGst(
  items: Array<{ subtotal: number; gstRate: number }>,
  sellerState: string,
  buyerState: string
): { gstAmount: number; breakdown: { type: 'CGST_SGST' | 'IGST'; cgst?: number; sgst?: number; igst?: number; totalGst: number } } {
  let totalGst = 0;···
  for (const item of items) {
    const gstRate = Number(item.gstRate) || DEFAULT_GST_RATE;
    const gstOnItem = round2(item.subtotal * (gstRate / 100));
    totalGst += gstOnItem;
  }···
  totalGst = round2(totalGst);···
  // Determine if intra-state or inter-state supply
  const isIntraState = sellerState.toLowerCase() === buyerState.toLowerCase();···
  if (isIntraState) {
    // CGST + SGST (each half of total GST)
    const halfGst = round2(totalGst / 2);
    return {
      gstAmount: totalGst,
      breakdown: {
        type: 'CGST_SGST',
        cgst: halfGst,
        sgst: halfGst,
        totalGst,
      },
    };
  } else {
    // IGST (full GST amount)
    return {
      gstAmount: totalGst,
      breakdown: {
        type: 'IGST',
        igst: totalGst,
        totalGst,
      },
    };
  }
}·
/**
 * Generate deterministic hash of cart contents
 * Used for content-based deduplication (Amazon-style)
 *·
 * Normalization ensures same cart produces same hash regardless of:
 * - Item order (sorted by productId)
 * - Floating point precision (rounded to 6 decimal places for coordinates, 2 for prices)
 *·
 * @param cartItems - Normalized cart items
 * @param address - Delivery address
 * @param total - Order total
 * @returns SHA-256 hash (hex string)
 */
function generateCartHash(
  cartItems: Array<{ productId: string; qty: number; price: number }>,
  address: { pincode: string; lat: number; lng: number },
  total: number
): string {
  // Normalize payload for consistent hashing
  const payload = JSON.stringify({
    items: cartItems
      .map(i => ({
        productId: i.productId.toString(),
        qty: i.qty,
        price: i.price,
      }))
      .sort((a, b) => a.productId.localeCompare(b.productId)), // Sort for consistency
    address: {
      pincode: address.pincode,
      lat: Math.round(address.lat * 1000000) / 1000000, // 6 decimal places
      lng: Math.round(address.lng * 1000000) / 1000000,
    },
    total: Math.round(total * 100) / 100, // 2 decimal places
  });···
  return crypto.createHash('sha256').update(payload).digest('hex');
}·
export async function createOrderFromCart(params: {
  userId: mongoose.Types.ObjectId;
  paymentMethod: PaymentMethod;
  upiVpa?: string;
  couponCode?: string;
  idempotencyKey: string; // PHASE 5: Now required (no longer optional)
}): Promise<CreateOrderFromCartResult> {
  const { userId, paymentMethod, upiVpa, couponCode, idempotencyKey } = params;·
  // Track order creation attempt (Task 8.2)
  paymentMetricsService.trackOrderCreationAttempt({
    userId: String(userId),
    idempotencyKey,
  });·
  // ============================================================
  // PHASE 1: VALIDATION (NO TRANSACTION NEEDED)
  // All validation happens BEFORE starting transaction
  // This ensures validation errors return 400, not 500
  // ============================================================·
  // 1. Validate UPI VPA if payment method is UPI
  // NOTE: UPI VPA is optional - it's only needed for \"Other UPI App\" option
  // For Google Pay, PhonePe, etc., the payment happens through the app
  // and we don't need to collect the user's UPI ID
  if (paymentMethod === \"upi\" && upiVpa) {
    const vpa = String(upiVpa).trim();
    // If UPI VPA is provided, validate it's not empty
    if (!vpa) {
      const err: any = new Error(\"UPI ID cannot be empty\");
      err.statusCode = 400;
      throw err;
    }
  }·
  // 2. Fetch user and validate default address
  const user = await User.findById(userId);
  if (!user) {
    const err: any = new Error(\"User not found\");
    err.statusCode = 404;
    throw err;
  }·
  const defaultAddress = (user.addresses || []).find((a: any) => a.isDefault);·
  if (!defaultAddress) {
    const err: any = new Error(\"Default address is required\");
    err.statusCode = 400;
    throw err;
  }·
  // Convert mongoose subdocument to plain object to ensure proper spread behavior
  const addr = (defaultAddress as any).toObject ? (defaultAddress as any).toObject() : defaultAddress;·
  // 3. Validate address fields
  const requiredStrings = [
    { key: \"name\", value: addr.name },
    { key: \"phone\", value: addr.phone },
    { key: \"pincode\", value: addr.pincode },
    { key: \"city\", value: addr.city },
    { key: \"state\", value: addr.state },
    { key: \"addressLine\", value: addr.addressLine },
  ];·
  for (const entry of requiredStrings) {
    if (!entry.value || !String(entry.value).trim()) {
      const err: any = new Error(`Address field '${entry.key}' is required`);
      err.statusCode = 400;
      throw err;
    }
  }·
  // 4. Validate phone number
  if (!isValidIndianMobile(String(addr.phone))) {
    const err: any = new Error(\"Invalid phone number\");
    err.statusCode = 400;
    throw err;
  }·
  // 5. Validate pincode format
  if (!/^\\d{6}$/.test(String(addr.pincode))) {
    const err: any = new Error(\"Invalid pincode\");
    err.statusCode = 400;
    throw err;
  }·
  // 5a. Validate pincode is in serviceable area (ADDR-007)
  // This check prevents orders from outside our delivery zone
  if (!isPincodeServiceable(String(addr.pincode))) {
    const err: any = new Error(\"Delivery not available to this pincode\");
    err.statusCode = 400;
    throw err;
  }·
  // 6. Validate coordinates
  if (!hasValidCoordinates(addr)) {
    const err: any = new Error(\"Address coordinates are missing\");
    err.statusCode = 400;
    throw err;
  }·
  // 7. Validate pincode serviceability
  const resolved = await resolvePincodeDetails(String(addr.pincode));·
  const isTest = process.env.NODE_ENV === \"test\";
  const testFallbackResolved = isTest
    ? (() => {
        const fallbackPostal = String((addr as any).postal_district || \"Hyderabad\").trim() || \"Hyderabad\";
        const fallbackAdmin = String((addr as any).admin_district || fallbackPostal).trim() || fallbackPostal;
        return {
          state: String((addr as any).state || process.env.SELLER_STATE || \"Telangana\"),
          postal_district: fallbackPostal,
          admin_district: fallbackAdmin,
          cities: [],
          single_city: null,
        };
      })()
    : null;·
  if (!resolved) {
    if (!isTest) {
      const err: any = new Error(\"Pincode not serviceable\");
      err.statusCode = 400;
      throw err;
    }
  }·
  const effectiveResolved: any = isTest ? (resolved || testFallbackResolved) : resolved;·
  // Check deliverability using the delivery service (separate from location data)
  const deliverable = effectiveResolved?.state ? checkDeliveryAvailability(effectiveResolved.state) : false;···
  if (!deliverable && !isTest) {
    const err: any = new Error(\"Delivery not available to this location\");
    err.statusCode = 400;
    throw err;
  }·
  const postal_district = String(effectiveResolved.postal_district || \"\").trim();
  const admin_district = String(effectiveResolved.admin_district || \"\").trim() || applyDistrictOverride(
    String(effectiveResolved.state || \"\").trim(),
    postal_district
  );·
  if (!postal_district || !admin_district) {
    const err: any = new Error(\"Unable to resolve district for pincode\");
    err.statusCode = 400;
    throw err;
  }·
  // 8. Validate cart
  const cart = await Cart.findOne({ userId });
  const cartItems = cart?.items || [];·
  if (!cart || !Array.isArray(cartItems) || cartItems.length === 0) {
    const err: any = new Error(\"Cart is empty\");
    err.statusCode = 400;
    throw err;
  }·
  // 9. Validate cart items and build order items
  const orderItems: any[] = [];
  for (const item of cartItems) {
    const productId = (item as any).productId;
    const quantity = Number((item as any).quantity) || 0;·
    if (!productId || quantity <= 0) {
      const err: any = new Error(\"Invalid cart item\");
      err.statusCode = 400;
      throw err;
    }·
    const product = await Product.findOne({ _id: productId, ...SELLABLE_PRODUCT_FILTER });
    if (!product) {
      // Check if product exists but is not available
      const rawProduct = await Product.findById(productId);
      if (rawProduct) {
        if (rawProduct.deletedAt) {
          const err: any = new Error(\"Product has been removed\");
          err.statusCode = 400;
          throw err;
        }
        if (rawProduct.isSellable === false) {
          const err: any = new Error(\"Product is currently unavailable\");
          err.statusCode = 400;
          throw err;
        }
        if (rawProduct.isActive === false) {
          const err: any = new Error(\"Product is currently inactive\");
          err.statusCode = 400;
          throw err;
        }
      }
      const err: any = new Error(\"Product not found\");
      err.statusCode = 400;
      throw err;
    }·
    const priceAtOrderTime = Number(product.pricePerUnit || product.price) || 0;
    const gstRate = Number((product as any).gstRate) || DEFAULT_GST_RATE;
    const subtotal = round2(priceAtOrderTime * quantity);·
    orderItems.push({
      productId: product._id,
      name: product.name,
      price: priceAtOrderTime,
      qty: quantity,
      productName: product.name,
      priceAtOrderTime,
      quantity,
      subtotal,
      gstRate, // Store GST rate per item for invoice
    });
  }·
  // 10. Calculate totals
  const subtotalBeforeTax = round2(orderItems.reduce((sum, it) => sum + Number(it.subtotal || 0), 0));
  const pricingContext = await calculateProductPricingContext(
    orderItems.map((item) => ({ subtotal: item.subtotal, gstRate: item.gstRate })),
    couponCode,
  );·
  // Calculate GST
  // Seller state from environment (defaults to 'Telangana' for this business)
  const sellerState = String(process.env.SELLER_STATE || 'Telangana').toLowerCase();
  const buyerState = process.env.NODE_ENV === \"test\"
    ? String((globalThis as any).__testBuyerStateLower || sellerState)
    : String((effectiveResolved as any)?.state || '').toLowerCase();·
  const gstResult = calculateGst(
    orderItems.map(it => ({ subtotal: it.subtotal, gstRate: it.gstRate })),
    sellerState,
    buyerState
  );·
  const gstAmount = pricingContext.gstAmount;
  const gstBreakdown = gstResult.breakdown;
  const totalTax = gstAmount;·
  const discount = pricingContext.discount;·
  // Calculate delivery fee using the same post-tax, post-discount product
  // amount used by quote; delivery itself never qualifies for free delivery.
  let deliveryFeeDetails;
  try {
    deliveryFeeDetails = await calculateDeliveryFee(
      {
        ...addr,
        state: effectiveResolved.state,
        postal_district,
        admin_district,
      } as any,
      pricingContext.qualifyingSubtotal
    );
  } catch (feeError: any) {
    const err: any = new Error(feeError.message || 'Failed to calculate delivery fee');
    err.statusCode = feeError.statusCode || 400;
    throw err;
  }·
  if (!deliveryFeeDetails) {
    const err: any = new Error('Failed to calculate delivery fee');
    err.statusCode = 503;
    throw err;
  }·
  const deliveryFee = Number((deliveryFeeDetails as any).finalFee || 0);
  const grandTotal = round2(pricingContext.qualifyingSubtotal + deliveryFee);·
  const addressSnapshot = {
    name: String(addr.name).trim(),
    phone: String(addr.phone).trim(),
    label: String(addr.label || \"HOME\").trim(),
    addressLine: String(addr.addressLine).trim(),
    city: String(addr.city).trim(),
    state: String((effectiveResolved as any)?.state || '').trim(),
    pincode: String(addr.pincode).trim(),
    postal_district,
    admin_district,
    // CRITICAL: Do NOT use Number() wrapper - it converts null to 0
    // Use direct assignment since validation already confirmed these are valid numbers
    lat: addr.lat as number,
    lng: addr.lng as number,
  };·
  // HARD KILL-SWITCH: Final validation right before transaction
  // This catches any edge case where coordinates might have been modified
  if (
    typeof addressSnapshot.lat !== \"number\" ||
    typeof addressSnapshot.lng !== \"number\" ||
    !Number.isFinite(addressSnapshot.lat) ||
    !Number.isFinite(addressSnapshot.lng)
  ) {
    const err: any = new Error(\"Address coordinates are missing\");
    err.statusCode = 400;
    throw err;
  }·
  // ============================================================
  // PHASE 1.5: CART HASH GENERATION (BEFORE TRANSACTION)
  // Generate cart hash for content-based deduplication (Amazon-style)
  // This provides a second layer of idempotency even when idempotency keys differ
  // ============================================================
  const cartHash = generateCartHash(
    orderItems.map(it => ({
      productId: it.productId.toString(),
      qty: it.qty,
      price: it.priceAtOrderTime,
    })),
    {
      pincode: addressSnapshot.pincode,
      lat: addressSnapshot.lat,
      lng: addressSnapshot.lng,
    },
    grandTotal
  );·
  logger.info(\"[OrderBuilder] Cart hash generated\", {
    userId: String(userId),
    cartHash,
    itemCount: orderItems.length,
    total: grandTotal,
  });·
  // ============================================================
  // PHASE 2: TRANSACTION (ONLY FOR DB PERSISTENCE)
  // Idempotency is enforced by the unique index on { userId, idempotencyKey }.
  // We do NOT pre-check outside the transaction — that creates a race window
  // where two concurrent requests both see no existing order and both create one.
  // Instead: attempt the save, catch E11000, and return the winner's order.
  // ============================================================·
  const session = await mongoose.startSession();·
  const run = async (s: mongoose.ClientSession): Promise<CreateOrderFromCartResult> => {
    const orderStatus = OrderStatus.CREATED;
    const paymentStatus = \"PENDING\";·
    // Fast-path idempotency check inside the transaction with session lock.
    // This catches the common case (retry of a completed request) cheaply,
    // before doing any order construction work.
    // PHASE 5: idempotencyKey is now always present (required parameter)
    const existing = await Order.findOne({ userId, idempotencyKey }, null, { session: s });
    if (existing) {
      // Track idempotent return (Task 8.2)
      paymentMetricsService.trackOrderCreationIdempotentReturn({
        orderId: String(existing._id),
        userId: String(userId),
        idempotencyKey,
        reason: 'idempotency_key',
      });
      return { order: existing, created: false } as any;
    }·
    // FINAL KILL-SWITCH: Right before Order creation
    // This is the last line of defense - no order should ever be created with invalid coordinates
    if (
      typeof addressSnapshot.lat !== \"number\" ||
      typeof addressSnapshot.lng !== \"number\" ||
      !Number.isFinite(addressSnapshot.lat) ||
      !Number.isFinite(addressSnapshot.lng)
    ) {
      const err: any = new Error(\"Address coordinates are missing\");
      err.statusCode = 400;
      throw err;
    }·
    const order = new Order({
      userId,
      items: orderItems,
      itemsTotal: subtotalBeforeTax,
      subtotalBeforeTax,
      gstAmount,
      gstBreakdown,
      totalTax,
      deliveryFee,
      distanceKm: deliveryFeeDetails.distance,
      coordsSource: deliveryFeeDetails.coordsSource,
      discount,
      grandTotal,
      totalAmount: grandTotal,
      address: addressSnapshot,
      paymentMethod,
      paymentStatus,
      orderStatus,
      // razorpayOrderId set after transaction via createRazorpayPaymentIntent
      idempotencyKey, // PHASE 5: Now always present (required)
      cartHash, // NEW: Content-based deduplication
      earnings: {
        deliveryFee,
        tip: 0,
        commission: 0,
      },
    });·
    if (paymentMethod === \"upi\") {
      order.upi = {
        amount: grandTotal,
      };·······
      // Only set VPA if provided (for \"Other UPI App\" option)
      // For Razorpay UPI Intent, VPA comes later via webhook
      if (upiVpa && upiVpa.trim()) {
        order.upi.vpa = upiVpa.trim();
      }
    }·
    logger.info('📦 [OrderBuilder] Order object before save:', {
      distanceKm: order.distanceKm,
      coordsSource: order.coordsSource,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
    });·
    try {
      await order.save({ session: s });
    } catch (saveError: any) {
      logger.error('❌ [OrderBuilder] Order save failed:', {
        errorName: saveError?.name || 'Error',
        errorCode: saveError?.code,
      });
      throw saveError;
    }·
    // PaymentIntent + Razorpay order are created AFTER the transaction commits
    // via createRazorpayPaymentIntent (called in the outer scope below).
    // PHASE 1 ATOMICITY: Create the PI row (status=CREATED) inside this transaction
    // so Order and PaymentIntent always exist together or not at all.
    // The Razorpay API call (Phase 2) happens outside the transaction — calling
    // an external HTTP API inside a MongoDB transaction causes retry-on-abort to
    // create duplicate gateway orders.
    let piIdempotencyKeyForTx: string | undefined;
    if (paymentMethod === 'upi') {
      piIdempotencyKeyForTx = `pi_${String((order as any)._id)}_${idempotencyKey}`;
      const existingCount = await PaymentIntent.countDocuments(
        { orderId: (order as any)._id },
        { session: s }
      );
      const attemptNo = existingCount + 1;
      if (attemptNo <= 3) {
        try {
          await PaymentIntent.create([{
            orderId: (order as any)._id,
            attemptNo,
            idempotencyKey: piIdempotencyKeyForTx,
            gateway: 'RAZORPAY',
            paymentState: 'CREATED',
            status: 'CREATED',
            amount: grandTotal,
            currency: 'INR',
            expiresAt: new Date(Date.now() + 20 * 60_000),
          }], { session: s });
          logger.info('[OrderBuilder] PaymentIntent row created atomically with order', {
            orderId: String((order as any)._id),
            attemptNo,
          });
        } catch (piErr: any) {
          // E11000 = duplicate idempotency key (concurrent retry) — safe to ignore,
          // the existing row will be picked up by createRazorpayPaymentIntent below.
          if (piErr?.code !== 11000 && !String(piErr?.message || '').includes('E11000')) {
            throw piErr; // real error — abort the transaction
          }
        }
      }
    }·
    const ttlMs = paymentMethod === \"cod\" ? 48 * 60 * 60_000 : 20 * 60_000;
    await inventoryReservationService.reserveForOrder({
      session: s,
      orderId: (order as any)._id,
      ttlMs,
      items: (orderItems || []).map((it: any) => ({
        productId: it.productId,
        qty: Number(it.qty ?? it.quantity ?? 0),
      })),
    });·
    if (paymentMethod === \"cod\") {
      await Cart.findOneAndUpdate(
        { userId },
        { items: [], total: 0, itemCount: 0 },
        { new: true, session: s }
      );
    }·
    try {
      const orderId = String((order as any)._id);
      const occurredAt = (order as any).createdAt
        ? new Date((order as any).createdAt).toISOString()
        : new Date().toISOString();·
      const items = Array.isArray((order as any).items) ? (order as any).items : [];
      const itemCount = items.reduce(
        (sum: number, it: any) => sum + Number(it?.qty ?? it?.quantity ?? 0),
        0
      );
      const primaryProductName =
        typeof items?.[0]?.name === \"string\" && items[0].name.trim()
          ? String(items[0].name)
          : undefined;
      const totalAmount = Number((order as any).totalAmount ?? (order as any).grandTotal ?? 0);·
      await publish(
        createOrderCreatedEvent({
          source: \"operations\",
          actor: { type: \"user\", id: String(userId) },
          eventId: stableEventId(`order:${orderId}:created`),
          occurredAt,
          userId: String(userId),
          orderId,
          title: \"Order placed successfully\",
          itemCount: Number.isFinite(itemCount) ? itemCount : undefined,
          totalAmount: Number.isFinite(totalAmount) ? totalAmount : undefined,
          primaryProductName,
        }),
        { session: s }
      );
    } catch (e: any) {
      // E11000 on eventId unique index = duplicate event (transaction retry or concurrent request).
      // stableEventId guarantees the same orderId always maps to the same eventId,
      // so the first publish already stored the event. Swallow to avoid aborting the transaction.
      if (e?.code === 11000 || String(e?.message || \"\").includes(\"E11000\")) {
        const orderId = String((order as any)._id);
        logger.debug(\"[OrderBuilder] Duplicate ORDER_CREATED event suppressed (idempotent)\", {
          orderId,
          eventId: stableEventId(`order:${orderId}:created`),
        });
      } else {
        logger.error(\"[OrderBuilder] failed to publish ORDER_CREATED\", e);
      }
    }·
    return { order, created: true, piIdempotencyKeyForTx } as any;
  };·
  try {
    const result = await session.withTransaction(async () => run(session));
    const { order, created, piIdempotencyKeyForTx: resolvedPiKey } = result as CreateOrderFromCartResult & { piIdempotencyKeyForTx?: string };·
    // ============================================================
    // PHASE 2+3: PAYMENT INTENT CREATION (UPI ONLY, POST-TRANSACTION)
    // Runs when:
    //   (a) order was just created (created=true), OR
    //   (b) order already existed but PI creation was interrupted
    //       (created=false but razorpayOrderId is missing — zombie order recovery)
    // This is the SINGLE authoritative path for all Razorpay order creation.
    // ============================================================
    const needsPiCreation =
      paymentMethod === 'upi' &&
      (created || !(order as any).razorpayOrderId);·
    if (needsPiCreation) {
      // Use the idempotency key that was used to pre-create the PI row inside the transaction.
      // createRazorpayPaymentIntent will find the existing CREATED row and only call Razorpay
      // to get the gatewayOrderId — it will not create a duplicate PI row.
      const piIdempotencyKey = resolvedPiKey || `pi_${String((order as any)._id)}_${idempotencyKey}`;
      const pi = await createRazorpayPaymentIntent({
        userId: userId.toString(),
        orderId: String((order as any)._id),
        idempotencyKey: piIdempotencyKey,
      });·
      // Write razorpayOrderId and activePaymentIntentId back to the order.
      await Order.findByIdAndUpdate(
        (order as any)._id,
        {
          $set: {
            razorpayOrderId: pi.razorpayOrderId,
            activePaymentIntentId: pi.paymentIntentId,
          },
        },
        { context: {} } as any // no paymentStatus change — bypass guard
      );
      (order as any).razorpayOrderId = pi.razorpayOrderId;
      (order as any).activePaymentIntentId = pi.paymentIntentId;·
      logger.info('[OrderBuilder] PaymentIntent created via service', {
        orderId: String((order as any)._id),
        razorpayOrderId: pi.razorpayOrderId,
        paymentIntentId: pi.paymentIntentId,
        wasRecovery: !created,
      });
    }·
    return { order, created } as CreateOrderFromCartResult;
  } catch (e: any) {
    // E11000 = unique index violation on { userId, idempotencyKey } or { userId, cartHash, createdAt }
    // Concurrent request won the race. The winning transaction may not have committed yet, so retry the fetch with backoff.
    // PHASE 5: idempotencyKey is now always present (required parameter)
    if (e?.code === 11000 || String(e?.message || \"\").includes(\"E11000\")) {
      // Determine which constraint was violated
      const errorMessage = String(e?.message || '');·······
      if (errorMessage.includes('idempotencyKey')) {
        // Idempotency key conflict - expected, return existing order
        let existing: any = null;
        for (let attempt = 0; attempt < 3; attempt++) {
          // Projection: only fetch fields needed for the response + PI recovery check
          existing = await Order.findOne(
            { userId, idempotencyKey },
            { _id: 1, razorpayOrderId: 1, paymentStatus: 1, activePaymentIntentId: 1, totalAmount: 1 }
          );
          if (existing) break;
          // Winning transaction hasn't committed yet — wait briefly and retry.
          // Jitter prevents thundering herd when many requests share the same idempotency key.
          await new Promise(r => setTimeout(r, 50 * (attempt + 1) + Math.random() * 25));
        }
        if (existing) {
          logger.debug(\"[OrderBuilder] Duplicate order creation recovered via idempotency key\", {
            userId: String(userId),
            idempotencyKey,
            orderId: String(existing._id),
          });
          // Track idempotent return (Task 8.2)
          paymentMetricsService.trackOrderCreationIdempotentReturn({
            orderId: String(existing._id),
            userId: String(userId),
            idempotencyKey,
            reason: 'idempotency_key',
          });
          return { order: existing, created: false };
        }
        // Still not found after retries — something unexpected happened
        const err: any = new Error(\"Order already exists but could not be fetched after concurrent creation\");
        err.statusCode = 409;
        throw err;
      }·······
      if (errorMessage.includes('cartHash')) {
        // Cart hash conflict - duplicate cart within time window (5 minutes)
        const existing = await Order.findOne({·
          userId,·
          cartHash,
          createdAt: { $gte: new Date(Date.now() - 5 * 60_000) } // Last 5 minutes
        });·········
        if (existing) {
          logger.warn('[OrderBuilder] Duplicate cart detected', {
            userId: String(userId),
            cartHash,
            existingOrderId: String(existing._id),
            newIdempotencyKey: idempotencyKey,
            reason: 'CART_HASH_CONFLICT',
          });···········
          // Track cart hash conflict (Task 8.2)
          paymentMetricsService.trackOrderCreationIdempotentReturn({
            orderId: String(existing._id),
            userId: String(userId),
            idempotencyKey,
            reason: 'cart_hash',
          });···········
          // Return existing order (idempotent behavior)
          return { order: existing, created: false };
        }·········
        // Cart hash conflict but no recent order found - might be outside time window
        logger.warn('[OrderBuilder] Cart hash conflict but no recent order found', {
          userId: String(userId),
          cartHash,
          timeWindow: '5 minutes',
        });
      }·······
      // Unknown E11000 conflict or couldn't find existing order
      const err: any = new Error(\"Order creation conflict - duplicate detected\");
      err.statusCode = 409;
      throw err;
    }·
    // Re-throw with context for transaction errors only
    throw new Error(
      \"Order creation requires MongoDB replica set (transactions enabled). Original error: \" + (e?.message || String(e))
    );
  } finally {
    await session.endSession();
  }
}
"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/operations/services/__tests__/stockMonitoring.unit.test.ts:164:35)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

## backend/tests/unit/notification/pushReceiptWorker.test.ts

### PushReceiptWorker DeviceNotRegistered receipt → cleans up the invalid token

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: {"token": "ExponentPushToken[DEAD]"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/notification/pushReceiptWorker.test.ts:135:33)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/chaos/notificationSelfHealing.chaos.test.ts

### Chaos: Notification self-healing Invalid token cleanup → only the dead device is removed DeviceNotRegistered removes exactly the offending token, not all devices

```text
Error: expect(jest.fn()).toHaveBeenCalledWith(...expected)

Expected: {"token": "ExponentPushToken[DEAD_DEVICE]"}

Number of calls: 0
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/chaos/notificationSelfHealing.chaos.test.ts:122:35)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/unit/trackingPhase0.test.ts

### Phase 0 live tracking GET /api/orders/:id/tracking returns HIDDEN when kill switch is OFF

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:28:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Phase 0 live tracking GET /api/orders/:id/tracking returns OFFLINE contract when customer read is enabled

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:43:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Phase 0 live tracking POST /internal/tracking/location rejects when kill switch is OFF

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:70:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Phase 0 live tracking POST /internal/tracking/location accepts when kill switch is INGEST_ONLY

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:99:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Phase 0 live tracking POST /internal/tracking/location rejects when rider does not own the order (403)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/trackingPhase0.test.ts:130:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/stockMonitoring.test.ts

### Stock Monitoring Integration Product Update with Stock Monitoring should trigger stock monitoring when stock is updated to low level

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:42:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Stock Monitoring Integration Product Update with Stock Monitoring should not create notification when stock is above threshold

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:70:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Stock Monitoring Integration Product Update with Stock Monitoring should handle stock monitoring errors gracefully without blocking product update

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/stockMonitoring.test.ts:103:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/paymentIntents.creation.test.ts

### PaymentIntent creation safety invariants (Phase 0) is idempotent: same idempotencyKey returns same PaymentIntent and does not create duplicates

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentIntents.creation.test.ts:53:25)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### PaymentIntent creation safety invariants (Phase 0) enforces attempt cap: allows attempts 1-3 and rejects attempt 4

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentIntents.creation.test.ts:103:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/paymentAuthority.falsePositives.test.ts

### Payment authority hardening (false positives) intent creation + order.paid webhook + frontend handler callback cannot mark PAID and cannot emit PAYMENT_SUCCESS

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/paymentAuthority.falsePositives.test.ts:60:26)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/adminTrackingPhase6Oncall.test.ts

### Phase 6 on-call & escalation admin APIs OPS_ADMIN can create policies/schedules, add notes, run escalation tick; OPS_VIEWER is read-only

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingPhase6Oncall.test.ts:24:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/trackingPhase1.test.ts

### Phase 1 tracking (stream + projection) ingestion -> stream -> projection -> customer API read (CUSTOMER_READ_ENABLED)

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase1.test.ts:60:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Phase 1 tracking (stream + projection) kill switch OFF blocks ingestion and prevents projection/customer read

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 403
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase1.test.ts:109:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/src/domains/operations/services/__tests__/adminAssignment.test.ts

### Admin Assignment Service assignOrderToAdmin should successfully assign order on first call

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Admin Assignment Service assignOrderToAdmin should return false on second call (idempotent)

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Admin Assignment Service assignOrderToAdmin should handle concurrent assignments (only one succeeds)

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Admin Assignment Service assignOrderToAdmin should use 'system' as default adminId

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Admin Assignment Service assignOrderToAdmin should return false for invalid orderId

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

### Admin Assignment Service assignOrderToAdmin should return false for non-existent order

```text
ValidationError: Order validation failed: totalAmount: Path `totalAmount` is required., paymentMethod: `RAZORPAY` is not a valid enum value for path `paymentMethod`., items.0.price: Path `price` is required., address.addressLine: Path `addressLine` is required., address.label: Path `label` is required.
    at model.Object.<anonymous>.Document.invalidate (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3381:32)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/document.js:3142:17
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/lib/schemaType.js:1446:9
    at processTicksAndRejections (node:internal/process/task_queues:85:11)
```

## backend/tests/integration/supportRequests.test.ts

### Support requests delivery partner raises a request → persists → admin lists → admin resolves

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 201
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:20:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Support requests rejects an empty request and requires authentication

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:66:31)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Support requests non-admin cannot read the support inbox

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/supportRequests.test.ts:81:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/trackingPhase3.test.ts

### Phase 3 ETA + SLA enrichment (internal-only) writes ETA/SLA fields in Redis projection but does not leak via customer API

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase3.test.ts:69:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/internalRefunds.test.ts

### Internal refunds (admin-only) creates an idempotent refund request and allows fetching refund history

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalRefunds.test.ts:54:25)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal refunds (admin-only) rejects non-admin users

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalRefunds.test.ts:98:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/orderRefundVisibility.test.ts

### Order details exposes refunds (customer-safe) GET /api/orders/:id includes refunds[] when RefundRequest exists

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orderRefundVisibility.test.ts:68:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Order details exposes refunds (customer-safe) GET /api/orders/:id returns refunds=[] when no refunds exist

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/orderRefundVisibility.test.ts:95:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/refundCompletedNotification.integration.test.ts

### M7 — REFUND_COMPLETED customer notification publishes exactly one REFUND_COMPLETED event addressed to the customer

```text
Error: OVER_REFUND
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/refunds/refundService.ts:332:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at ClientSession.withTransaction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/mongoose/node_modules/mongodb/src/sessions.ts:750:20)
    at markRefundCompleted (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/refunds/refundService.ts:308:5)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/refundCompletedNotification.integration.test.ts:98:17)
```

## backend/tests/integration/trackingPhase2.test.ts

### Phase 2 tracking enrichment (internal-only) writes Phase-2 enriched projection but does not leak via customer API

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/trackingPhase2.test.ts:60:30)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/unit/stuckPaymentScanner.test.ts

### stuckPaymentScanner Paid orders are never touched

```text
TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function
    at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts:65:49)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### stuckPaymentScanner Old PAYMENT_PROCESSING moves to VERIFYING

```text
TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function
    at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts:90:49)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

### stuckPaymentScanner Locked intents are skipped

```text
TypeError: PaymentIntent_1.PaymentIntent.find(...).select(...).sort is not a function
    at runStuckPaymentScanOnce (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/src/domains/payments/services/stuckPaymentScanner.ts:62:6)
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/unit/stuckPaymentScanner.test.ts:115:49)
    at Promise.then.completed (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:298:28)
    at new Promise (<anonymous>)
    at callAsyncCircusFn (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/utils.js:231:10)
    at _callCircusTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:316:40)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
    at _runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:252:3)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:126:9)
    at _runTestsForDescribeBlock (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:121:9)
    at run (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/run.js:71:3)
    at runAndTransformResultsToJestFormat (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapterInit.js:122:21)
    at jestAdapter (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-circus/build/legacy-code-todo-rewrite/jestAdapter.js:79:19)
    at runTestInternal (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:367:16)
    at runTest (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/runTest.js:444:34)
    at Object.worker (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/jest-runner/build/testWorker.js:106:12)
```

## backend/tests/integration/adminTrackingIncidents.test.ts

### Phase 5 admin incident APIs OPS_ADMIN can run detection and see incidents; OPS_VIEWER can read but cannot mutate

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingIncidents.test.ts:46:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/refundKillSwitch.test.ts

### Refund execution kill switch (REFUND_EXECUTION_ENABLED) blocks admin refund initiation when disabled (503)

```text
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 2

  Object {
-   "error": "REFUND_EXECUTION_DISABLED",
+   "code": "AUTH_VERIFICATION_UNAVAILABLE",
+   "message": "Authentication service temporarily unavailable",
  }
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/refundKillSwitch.test.ts:61:22)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Refund execution kill switch (REFUND_EXECUTION_ENABLED) allows refund history queries when disabled

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/refundKillSwitch.test.ts:77:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/adminTracking.test.ts

### Phase 4 admin tracking routes requires admin auth for overview

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:16:81)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Phase 4 admin tracking routes supports ETag polling with 304 when unchanged

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:23:87)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Phase 4 admin tracking routes allows OPS_ADMIN to toggle kill switch with reason and emits admin action metric

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:47:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Phase 4 admin tracking routes blocks OPS_VIEWER from toggling kill switch

```text
Error: expected 403 "Forbidden", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTracking.test.ts:66:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/auditLog.test.ts

### Audit logging hardening writes an audit record exactly once for refund creation

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auditLog.test.ts:52:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Audit logging hardening does not block the main request when audit persistence fails

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/auditLog.test.ts:76:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/security/idor.test.ts

### security: IDOR checks { name: 'customer-admin-check-0', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-1', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-2', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-3', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-4', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-5', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-6', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-7', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-8', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-9', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-10', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-11', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-12', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-13', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-14', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-15', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-16', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-17', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-18', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-19', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-20', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-21', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-22', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-23', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-24', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-25', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-26', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-27', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-28', path: '/api/admin/orders' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: IDOR checks { name: 'customer-admin-check-29', path: '/api/admin/users' } customer cannot access admin resources

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/idor.test.ts:57:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/internalFinanceHealth.test.ts

### Internal finance health (read-only) returns deterministic health output (snapshot)

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceHealth.test.ts:13:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

### Internal finance health (read-only) rejects non-admin users

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceHealth.test.ts:60:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/integration/internalFinanceReports.test.ts

### Internal finance reports (read-only) rejects non-admin users

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403]
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:19:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal finance reports (read-only) requires from/to range

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 400
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:30:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### Internal finance reports (read-only) returns stable CSV headers

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/internalFinanceReports.test.ts:45:8)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/adminTrackingPhase7Learning.test.ts

### Phase 7 learning admin APIs OPS_VIEWER can read learning insights; endpoints are read-only

```text
Error: expected 200 "OK", got 503 "Service Unavailable"
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/adminTrackingPhase7Learning.test.ts:16:89)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
----
    at Test._assertStatus (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:309:14)
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:365:13
    at Test._assertFunction (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:342:13)
    at Test.assert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:195:23)
    at localAssert (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:138:14)
    at Server.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/node_modules/supertest/lib/test.js:152:11)
    at Object.onceWrapper (node:events:621:28)
    at Server.emit (node:events:507:28)
    at Server.emit (node:domain:489:12)
    at emitCloseNT (node:net:2416:8)
    at processTicksAndRejections (node:internal/process/task_queues:89:21)
```

## backend/tests/integration/upiPaymentStatusTruth.test.ts

### UPI payment status update is not ledger-backed (documented exception) PUT /api/orders/:orderId/payment-status marks UPI order paid but does not create a CAPTURE ledger entry

```text
Error: expect(received).toBe(expected) // Object.is equality

Expected: 410
Received: 503
    at Object.<anonymous> (/Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/integration/upiPaymentStatusTruth.test.ts:31:24)
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

## backend/tests/security/authBypass.test.ts

### security: auth bypass attempts blocks bypass attempt: {
  name: 'future iat',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-10',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-17',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-24',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-31',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-38',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```

### security: auth bypass attempts blocks bypass attempt: {
  name: 'repeat-45',
  header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ'
}

```text
Error: expect(received).toContain(expected) // indexOf

Expected value: 503
Received array: [401, 403, 404]
    at /Users/gannavarapuchiranjeevisatyacharan/Desktop/Dream/backend/tests/security/authBypass.test.ts:34:29
    at processTicksAndRejections (node:internal/process/task_queues:105:5)
```
