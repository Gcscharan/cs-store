# Backend full-suite failure ledger

Date: 2026-12-06. Full default test discovery, bounded workers (2), 512 MB idle worker recycling. PostgreSQL runtime explicitly skipped.

Command: `bash tests/run-full-suite-safe.sh --silent --json --outputFile=/tmp/vyaparasetu-phase4/backend-full.json` (the captured run used equivalent CLI worker options and identical preloaded guard).

**Result:** 174 passed, 74 failed, 1 skipped suites; 2,144 passed, 430 failed, 5 skipped, 2 todo tests; 2,581 total tests. Duration 706.38 seconds; exit 1.

Raw JSON/log: `/tmp/vyaparasetu-phase4/backend-full.json`, `/tmp/vyaparasetu-phase4/backend-full.log`. These temporary artifacts contain complete assertion diagnostics. This checked-in ledger retains exact failed suite and test names.

## Safety and scope

The inherited default config discovers tests under `src` and `tests`, and excludes `dist`, `coverage`, and `tests/stress`. Isolated in-memory Mongo replica sets are created per suite; Redis and external provider adapters are mocked by shared setup. A preloaded network guard blocks non-loopback sockets and fetch. PostgreSQL URLs are removed and `RUN_POSTGRES_INTEGRATION=false`; the live PostgreSQL suite is skipped. No development or production DB was selected.

The initial serial run exhausted the V8 heap before aggregate output (exit 134). The complete rerun used worker recycling and finished. No production source was modified before this capture. Broad failures establish an observed software/test baseline; they cannot prove absence of regressions relative to an unavailable earlier complete backend run.

## Observed failure groups

These are diagnostic examples, not a complete root-cause classification of all 430 failures:

- Legacy HTTP integration fixtures create Mongo users while authentication now reads the PostgreSQL identity repository. With PostgreSQL intentionally unavailable, requests return the expected fail-closed `503`, so downstream controller expectations fail. Production auth was not relaxed.
- Delivery socket integration expects `socketVersion` to persist, but the Order schema has no declared `socketVersion` field. Two socket integration assertions fail. This needs a separately scoped schema/protocol repair and regression run.
- Cloudinary tests construct an obsolete `CloudinaryService` class export and fail before exercising the current provider implementation. No live Cloudinary request was made.
- Existing product video model/registry expectations conflict with the current model and media policy; payment recovery/scanner mocks and notification token cleanup expectations also fail.
- Five suites fail during setup/module loading; exact diagnostic messages remain in the retained raw JSON. Tests aimed at preserved bug conditions and generated permutations also contribute failures.

All listed failures remain unresolved in this execution report. Because no preceding full backend passing baseline exists, the run does not establish whether every failure predates Phase 4. The standard backend build independently passes all invariants and TypeScript. No production source was changed by the backend execution agent.

## Exact failed suites and tests

### tests/integration/notification/analyticsController.test.ts

- Notification Analytics Controller Authentication and Authorization should return 403 when non-admin user requests analytics
- Notification Analytics Controller Authentication and Authorization should return 200 for admin users
- Notification Analytics Controller Aggregated Metrics by Time Period should return metrics grouped by daily period by default
- Notification Analytics Controller Aggregated Metrics by Time Period should return totals across all periods
- Notification Analytics Controller Aggregated Metrics by Time Period should support hourly period grouping
- Notification Analytics Controller Aggregated Metrics by Time Period should support weekly period grouping
- Notification Analytics Controller Aggregated Metrics by Time Period should reject invalid period values
- Notification Analytics Controller Top Notification Types should return top notification types sorted by volume
- Notification Analytics Controller Top Notification Types should limit top types to 10
- Notification Analytics Controller Top Failure Reasons should return top failure reasons with channel info
- Notification Analytics Controller Push Token Health should return push token health metrics
- Notification Analytics Controller Delivery Rate Warning Threshold should flag notification types with delivery rate below 80%
- Notification Analytics Controller Delivery Rate Warning Threshold should include delivery rate by type with warning flag
- Notification Analytics Controller Category and Priority Filters should filter by category
- Notification Analytics Controller Category and Priority Filters should filter by priority
- Notification Analytics Controller Category and Priority Filters should support combined category and priority filters
- Notification Analytics Controller Category and Priority Filters should reject invalid category values
- Notification Analytics Controller Category and Priority Filters should reject invalid priority values
- Notification Analytics Controller Date Range Filtering should default to last 7 days when no date range provided
- Notification Analytics Controller Date Range Filtering should support custom date range
- Notification Analytics Controller Date Range Filtering should reject invalid date formats
- Notification Analytics Controller Response Structure should return complete response structure with all expected fields
- Notification Analytics Controller Response Structure should handle empty database gracefully

### tests/integration/deliverySocket.integration.test.ts

- Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion from 0 to 1 after emitStatusChanged
- Delivery Socket Integration Tests 20.3 socketVersion is correctly incremented in Order document after emission increments socketVersion monotonically across multiple emissions

### src/__tests__/integration/security-verification.test.ts

- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should be permanently disabled (returns 410)
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) PUT /api/orders/:id/payment-status should not accept PAID even with valid auth
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) GET /api/payments/verify/:orderId should be read-only (does not update paymentStatus to PAID without Razorpay confirmation)
- Security Verification Tests (NFR-003, BR-006) 1. Frontend cannot update paymentStatus (NFR-003) verification endpoint enforces user ownership – cannot verify another user's order
- Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint validates order belongs to authenticated user (razorpayOrderId cannot be guessed)
- Security Verification Tests (NFR-003, BR-006) 3. Transaction reference (razorpayOrderId) validation (NFR-003) verification endpoint returns 404 for invalid ObjectId format
- Security Verification Tests (NFR-003, BR-006) 4. Only backend can mark order as PAID (BR-006) webhook with valid signature correctly marks order as PAID (authorized path)

### src/__tests__/integration/payment-flow.test.ts

- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PENDING on first poll before payment is captured (BR-002)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID after order is marked paid (simulating webhook capture) (BR-002)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID on first poll when webhook processed before polling starts (BR-005)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should return PAID consistently for an already-paid order (BR-002)
- Backend Payment Flow – Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should include verifiedAt timestamp in PAID response (BR-002)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return PENDING when polling before any payment event (BR-002)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when order is already marked FAILED (BR-002)
- Backend Payment Flow – Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED after payment failure is recorded (BR-002)
- Backend Payment Flow – Integration Tests Scenario 3: Create order → Timeout → Show timeout message should consistently return PENDING across 20 polling attempts (BR-003)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart (order still PENDING) (BR-004)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should return PAID on resume when payment completed during app downtime (BR-004)
- Backend Payment Flow – Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should still serve stale orders (> 1 hour old) – backend has no age restriction (BR-004)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should reflect PAID on next poll after webhook updates order mid-polling (BR-005)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately when webhook processed before first poll (BR-005)
- Backend Payment Flow – Integration Tests Scenario 5: Webhook updates order before polling completes should handle idempotent duplicate webhook: order stays PAID with same payment ID (BR-005)
- Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 when user tries to verify another user's order
- Backend Payment Flow – Integration Tests Verification Endpoint Security (BR-006) should return 404 for non-existent order ID
- Backend Payment Flow – Integration Tests Performance (NFR-001) should respond to verification poll within 500ms
- Backend Payment Flow – Integration Tests Performance (NFR-001) should handle concurrent polling requests without errors

### tests/property/networkBindingPreservation.property.test.ts

- Preservation Property: All Existing Functionality Property 2: Backend Preservation - Server Startup Logic should verify production mode uses PORT environment variable without fallback
- Preservation Property: All Existing Functionality Property 2: Backend Preservation - Environment Validation should verify environment validation is preserved
- Preservation Property: All Existing Functionality Property 2: Comprehensive Preservation with Property-Based Testing should verify all non-port-related code remains unchanged

### tests/integration/cancellationRefund.test.ts

- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PAID order → inventory restored, exactly one refund, ledger consistent
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency admin cancels a PACKED (paid) order → committed inventory restored exactly once
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency duplicate cancellation does NOT create a second refund or double-restore inventory
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency rejects impossible terminal transitions (CANCELLED → DELIVERED/PACKED) safely
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cannot cancel an already-DELIVERED order (no refund, stays DELIVERED)
- Journey 5: Cancellation → Inventory Restore → Refund → Ledger consistency cancelling an UNPAID order restores inventory but creates NO refund

### tests/integration/notification/bulkDispatcher.test.ts

- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should create a bulk job with valid data
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request without title
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid category
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject request with invalid target segment
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk should reject non-admin users
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return job status
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 404 for non-existent job
- Bulk Notification System API Endpoints GET /api/admin/notifications/bulk/:jobId should return 400 for invalid job ID
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should cancel a processing job via API
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should return error for already completed job
- Bulk Notification System API Endpoints POST /api/admin/notifications/bulk/:jobId/cancel should reject non-admin users

### src/__tests__/integration/performance-validation.test.ts

- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a PENDING order
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for an already-PAID order (fast path)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a FAILED order
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should respond within 500ms for a non-existent order (404 path)
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should maintain < 500ms response time across 10 sequential requests
- Performance Validation Tests (NFR-001) 1. API response time < 500ms for GET /api/payments/verify/:orderId (NFR-001) should handle 5 concurrent requests all within 500ms
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should serve all 20 polling attempts without error (backend supports full polling window)
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should complete verification before 40-second window when payment is captured mid-polling
- Performance Validation Tests (NFR-001) 3. Polling loop: 20 attempts × 2 seconds = 40 seconds total (NFR-001, BR-003) should confirm each poll response time stays within the 2-second interval budget
- Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent response shape across all polling attempts
- Performance Validation Tests (NFR-001) 4. Response shape consistency under load (NFR-001) should return consistent PAID response shape after verification

### src/domains/payments/__tests__/upiPaymentFlow.integration.test.ts

- UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should create order with Razorpay order ID and verify payment successfully
- UPI Payment End-to-End Flow Integration Tests Scenario 1: Create order → Open Razorpay → Poll → Verify → Success should handle polling before webhook arrives
- UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should handle failed payment via webhook
- UPI Payment End-to-End Flow Integration Tests Scenario 2: Create order → Payment fails → Show error should return FAILED status when polling after payment failure
- UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should return PENDING status after maximum polling attempts
- UPI Payment End-to-End Flow Integration Tests Scenario 3: Create order → Timeout → Show timeout message should handle timeout scenario gracefully
- UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should allow resuming verification after app restart
- UPI Payment End-to-End Flow Integration Tests Scenario 4: Create order → App kill → Restart → Resume polling should handle stale pending orders (> 1 hour old)
- UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should return PAID immediately if webhook processed before first poll
- UPI Payment End-to-End Flow Integration Tests Scenario 5: Webhook updates order before polling completes should handle webhook arriving during polling
- UPI Payment End-to-End Flow Integration Tests Security and Error Handling should return 404 for non-existent order
- UPI Payment End-to-End Flow Integration Tests Security and Error Handling should prevent user from verifying another user's order
- UPI Payment End-to-End Flow Integration Tests Performance and Reliability should handle concurrent polling requests
- UPI Payment End-to-End Flow Integration Tests Performance and Reliability should respond within acceptable time limit

### src/services/__tests__/cloudinaryService.test.ts

- CloudinaryService uploadVideo should upload video and return correct metadata structure
- CloudinaryService uploadVideo should extract thumbnail from eager transformation (CRITICAL IMPROVEMENT 2)
- CloudinaryService uploadVideo should fallback to transformation API when eager transformation fails
- CloudinaryService uploadVideo should fallback to transformation API when eager has no thumbnail
- CloudinaryService uploadVideo should handle upload with custom folder and publicId options
- CloudinaryService uploadVideo should handle missing duration in upload result
- CloudinaryService uploadVideo should handle error during upload
- CloudinaryService uploadVideo should handle null result from upload
- CloudinaryService deleteVideo should delete both video and thumbnail successfully
- CloudinaryService deleteVideo should succeed even if thumbnail deletion fails
- CloudinaryService deleteVideo should return error when video deletion fails
- CloudinaryService deleteVideo should handle publicId with file extension
- CloudinaryService getVideoMetadata should retrieve video metadata successfully
- CloudinaryService getVideoMetadata should handle missing duration in metadata
- CloudinaryService getVideoMetadata should return null when video not found
- CloudinaryService getVideoMetadata should return null on API error
- CloudinaryService Edge Cases should handle empty buffer upload
- CloudinaryService Edge Cases should handle very long publicId
- CloudinaryService Edge Cases should handle special characters in publicId

### tests/integration/versionControl.test.ts

- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return paginated version history
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should respect pagination limits
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should cap limit at 100 to prevent DB load spike
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 404 for invalid product ID
- Integration Tests: Version Control API GET /api/admin/products/:id/versions should return 401 without authentication
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return specific version snapshot
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 404 for non-existent version
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for invalid version number
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 400 for negative version number
- Integration Tests: Version Control API GET /api/admin/products/:id/versions/:version should return 401 without authentication
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for non-existent version
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for invalid version number
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 400 for negative version number
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 401 without authentication
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should return 404 for invalid product ID
- Integration Tests: Version Control API POST /api/admin/products/:id/rollback/:version should attempt rollback and return success or transaction error
- Integration Tests: Version Control API Product Update Integration should create version on product update
- Integration Tests: Version Control API Product Update Integration should NOT create version for no-op update
- Integration Tests: Version Control API Product Publish Integration should create version on product publish
- Integration Tests: Version Control API Concurrency Tests should handle concurrent version creation safely
- Integration Tests: Version Control API Archival Tests should archive old versions beyond 50

### tests/unit/notification/pushGateway.test.ts

- PushGateway processTickets (_processTickets) should cleanup token and resolve on DeviceNotRegistered error
- PushGateway sendBatchWithRetry (_sendBatchWithRetry) should handle mixed ticket results (some ok, some errors)

### tests/integration/fullOrderLifecycle.test.ts

- Full Order Lifecycle - Integration should complete entire order lifecycle safely

### src/models/__tests__/Product.video.test.ts

- Product Model - Video Validation Video field is optional should create a product without video field (null)
- Product Model - Video Validation Video field is optional should create a product with complete video metadata
- Product Model - Video Validation Video URL validation should reject empty string for video URL
- Product Model - Video Validation Video URL validation should reject whitespace-only string for video URL
- Product Model - Video Validation Video thumbnail validation should reject empty string for video thumbnail
- Product Model - Video Validation Video thumbnail validation should reject whitespace-only string for video thumbnail
- Product Model - Video Validation Video publicId validation should reject empty string for video publicId
- Product Model - Video Validation Video publicId validation should reject whitespace-only string for video publicId
- Product Model - Video Validation Video duration validation should reject negative duration
- Product Model - Video Validation Video duration validation should reject zero duration
- Product Model - Video Validation Video duration validation should accept positive duration
- Product Model - Video Validation Video hash validation should reject empty string for video hash
- Product Model - Video Validation Video hash validation should reject whitespace-only string for video hash
- Product Model - Video Validation Video hash validation should accept valid hash string
- Product Model - Video Validation Backward compatibility should allow adding video field to existing products
- Product Model - Video Validation Backward compatibility should allow removing video field from products

### tests/integration/products.test.ts

- Products Endpoints POST /api/products (Admin only) should create product as admin
- Products Endpoints POST /api/products (Admin only) should support pricePerUnit field
- Products Endpoints POST /api/products (Admin only) should default pricePerUnit to price if not provided
- Products Endpoints POST /api/products (Admin only) should reject pricePerUnit > price
- Products Endpoints POST /api/products (Admin only) should support decimal pricing (e.g. ₹1.5)
- Products Endpoints POST /api/products (Admin only) should not create product as regular user
- Products Endpoints POST /api/products (Admin only) should validate required fields
- Products Endpoints PUT /api/products/:id (Admin only) should update product as admin
- Products Endpoints PUT /api/products/:id (Admin only) should not update product with invalid ID
- Products Endpoints DELETE /api/products/:id (Admin only) should delete product as admin
- Products Endpoints DELETE /api/products/:id (Admin only) should not delete product with invalid ID

### tests/property/httpStatusCodePreservation.property.test.ts

- Suite setup/load failed before assertions. See raw diagnostic artifact.

### tests/integration/orders.test.ts

- Orders Endpoints POST /api/orders/create should create order from cart
- Orders Endpoints POST /api/orders/create should not create order with empty cart
- Orders Endpoints POST /api/orders/create should validate delivery address
- Orders Endpoints POST /api/orders/create should check pincode serviceability
- Orders Endpoints GET /api/orders should get user orders
- Orders Endpoints GET /api/orders should filter orders by status
- Orders Endpoints GET /api/orders/:id should get order by ID
- Orders Endpoints GET /api/orders/:id should not get order of another user
- Orders Endpoints GET /api/orders/:id should return 404 for non-existent order
- Orders Endpoints GET /api/orders/:id should return 400 for invalid order ID
- Orders Endpoints PUT /api/orders/:id/cancel should cancel pending order
- Orders Endpoints PUT /api/orders/:id/cancel should cancel confirmed order
- Orders Endpoints PUT /api/orders/:id/cancel should not cancel order of another user
- Orders Endpoints GET /api/orders/:id/tracking returns HIDDEN when customer tracking is disabled (Phase 0)
- Orders Endpoints GET /api/orders/:id/tracking returns OFFLINE contract when customer tracking is enabled (Phase 0)
- Orders Endpoints GET /api/orders/:id/tracking should return 404 for non-existent order
- Orders Endpoints Admin order action endpoints should confirm order as admin
- Orders Endpoints Admin order action endpoints should not allow regular user to confirm order
- Orders Endpoints Admin order action endpoints should return 409 for invalid transition (pack before confirm)

### src/domains/communication/services/__tests__/deliveryTracker.test.ts

- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for push channel with 'sent' status
- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for socket channel with 'sent' status
- DeliveryTracker Service updateLifecycleStatus should update lifecycle status for inApp channel with 'delivered' status
- DeliveryTracker Service updateLifecycleStatus should include error field when status is 'failed'
- DeliveryTracker Service updateLifecycleStatus should clear error field when status is not 'failed'
- DeliveryTracker Service updateLifecycleStatus should warn when notification not found
- DeliveryTracker Service updateLifecycleStatus should NOT throw when database update fails
- DeliveryTracker Service updateLifecycleStatus should log info on successful update
- DeliveryTracker Service updateLifecycleStatus should handle 'opened' status for inApp channel
- DeliveryTracker Service updateLifecycleStatus should handle 'clicked' status for push channel

### src/domains/invoice/__tests__/invoice.test.ts

- Invoice System Invoice Number Generation should generate sequential invoice numbers
- Invoice System Invoice Number Generation should format invoice numbers correctly
- Invoice System Invoice Number Generation should include correct financial year
- Invoice System Invoice Number Generation should not generate duplicate invoice numbers under concurrent load
- Invoice System Invoice Eligibility should not allow invoice for unpaid order
- Invoice System Invoice Eligibility should not allow invoice for failed order
- Invoice System Invoice Eligibility should not allow duplicate invoice generation
- Invoice System Invoice Eligibility should allow invoice for paid order without invoice
- Invoice System Invoice Generation should generate invoice for paid order
- Invoice System Invoice Generation should not generate invoice for unpaid order
- Invoice System Invoice Generation should be idempotent - return same invoice number on repeated calls
- Invoice System Invoice Generation should attach invoice items with correct GST breakdown
- Invoice System Invoice Generation should use IGST for inter-state orders
- Invoice System Invoice Data Retrieval should return null for order without invoice
- Invoice System Invoice Data Retrieval should return complete invoice data for invoiced order
- Invoice System Currency Rounding should round all currency values to 2 decimal places

### tests/unit/paymentRecoveryExecute.test.ts

- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when feature flag is OFF
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks execution when recovery execution kill switch is OFF
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks invalid FSM transition
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks non-admin
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) rejects missing or invalid confirmation
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks CAPTURED intent
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) blocks when order is PAID
- POST /internal/payments/recovery-execute/:paymentIntentId (STEP 4) executes allowed transition and writes audit exactly once

### tests/integration/cart.test.ts

- Cart Endpoints POST /api/cart/add should add item to cart
- Cart Endpoints POST /api/cart/add should use pricePerUnit for total calculation if available
- Cart Endpoints POST /api/cart/add should update quantity if item already exists in cart
- Cart Endpoints POST /api/cart/add should not add item with insufficient stock
- Cart Endpoints POST /api/cart/add should not add item for non-existent product
- Cart Endpoints POST /api/cart/add should validate required fields
- Cart Endpoints GET /api/cart should get user cart
- Cart Endpoints GET /api/cart should return empty cart for new user
- Cart Endpoints PUT /api/cart/update should update item quantity
- Cart Endpoints PUT /api/cart/update should remove item if quantity is 0
- Cart Endpoints PUT /api/cart/update should not update quantity beyond stock
- Cart Endpoints PUT /api/cart/update should not update non-existent item
- Cart Endpoints DELETE /api/cart/remove should remove item from cart
- Cart Endpoints DELETE /api/cart/remove should not remove non-existent item
- Cart Endpoints DELETE /api/cart/remove should validate product ID
- Cart Endpoints DELETE /api/cart/clear should clear entire cart
- Cart Endpoints Cart with multiple items should handle multiple items correctly
- Cart Endpoints Cart with multiple items should update one item without affecting others
- Cart Endpoints Cart with multiple items should remove one item without affecting others

### tests/payment/backend-polling.test.ts

- Suite setup/load failed before assertions. See raw diagnostic artifact.

### tests/address/manual-entry.test.ts

- Suite setup/load failed before assertions. See raw diagnostic artifact.

### tests/property/adminProductsPreservationSimple.property.test.ts

- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Route Existence Preservation should confirm POST /api/admin/products route does NOT exist (bug condition)
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: API Products Routes Preservation should preserve GET /api/products/:id route existence
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Authentication Patterns Preservation should preserve valid token handling
- Preservation Property Tests: Existing Admin and API Routes Behavior (Simplified) Property 2: Property-Based Route Behavior Tests should preserve authentication token validation patterns

### tests/property/deliverySocket.property.test.ts

- Property 1: Emission targets all three rooms for every status change io.to() is called with delivery:{riderId}, admin_room, and order:{userId} for every valid order

### tests/property/videoRegistry.property.test.ts

- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video url
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video thumbnail
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video publicId
- Property-Based Tests: VideoRegistry Schema Validation should reject non-positive duration values
- Property-Based Tests: VideoRegistry Schema Validation should reject empty or whitespace-only strings for video hash when provided
- Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata with all required fields
- Property-Based Tests: VideoRegistry Schema Validation should accept valid video metadata without optional fields (duration and hash)
- Property-Based Tests: VideoRegistry Schema Validation should validate all string fields simultaneously with various invalid inputs

### tests/property/networkBindingBugCondition.property.test.ts

- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify server logs include .local hostname for mobile connection
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Backend .local Hostname Logging Issue should verify os module is imported for hostname detection
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify EXPO_PUBLIC_API_URL uses .local hostname (not raw IP)
- Bug Condition: Comprehensive LAN Connectivity Issues Property 1: Frontend IP Instability Issue should verify frontend API URL is stable across networks

### tests/integration/deliveryReassignment.test.ts

- Delivery reassignment: ownership transfers atomically; old rider locked out after A→B reassignment, Rider A is locked out and Rider B owns the order
- Delivery reassignment: ownership transfers atomically; old rider locked out cannot reassign once the order is already PICKED_UP
- Delivery reassignment: ownership transfers atomically; old rider locked out after reassignment, the old rider can no longer inject customer-facing location

### tests/integration/auth.test.ts

- Authentication Endpoints POST /api/auth/signup should signup a new user successfully
- Authentication Endpoints POST /api/auth/signup should not signup user with duplicate email
- Authentication Endpoints POST /api/auth/signup should not signup user with duplicate phone
- Authentication Endpoints POST /api/auth/refresh should refresh tokens with valid refresh token
- Authentication Endpoints POST /api/auth/logout should logout authenticated user
- Authentication Endpoints POST /api/auth/complete-profile should complete user profile
- Authentication Endpoints POST /api/auth/complete-profile should not complete profile without authentication
- Authentication Endpoints POST /api/auth/complete-profile should validate phone number format
- Authentication Endpoints POST /api/auth/change-password should change password with correct current password
- Authentication Endpoints POST /api/auth/change-password should not change password with incorrect current password
- Authentication Endpoints GET /api/auth/me should get current user profile
- Authentication Endpoints DELETE /api/auth/delete-account should delete user account

### tests/unit/paymentRecovery.test.ts

- Internal payments manual recovery hooks rejects non-admin users
- Internal payments manual recovery hooks rejects invalid paymentIntentId
- Internal payments manual recovery hooks rejects short reason
- Internal payments manual recovery hooks does not allow modifying CAPTURED intents
- Internal payments manual recovery hooks does not allow modifying intents when order is PAID
- Internal payments manual recovery hooks MARK_VERIFYING allowed only from PAYMENT_PROCESSING or PAYMENT_RECOVERABLE
- Internal payments manual recovery hooks MARK_RECOVERABLE allowed only from CREATED, GATEWAY_ORDER_CREATED, PAYMENT_PROCESSING
- Internal payments manual recovery hooks locked intents cannot be modified (except LOCK_PERMANENTLY idempotent ok)

### tests/integration/adminOrderApiCompatibilityFinal.test.ts

- Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify authorization works correctly
- Admin Order API Compatibility Verification - Task 3.3 ✅ API Endpoint Compatibility Verification should verify request payload compatibility

### src/domains/operations/services/__tests__/stockMonitoring.integration.test.ts

- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for each order item after order creation
- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should call evaluateStockLevel for multiple items in order
- Stock Monitoring Integration with Order Placement Stock monitoring after order placement should pass updated stock level to evaluateStockLevel

### tests/integration/otp.test.ts

- OTP Endpoints POST /api/otp/verification/generate should generate verification OTP for authenticated user
- OTP Endpoints POST /api/otp/payment/generate should generate payment OTP for valid order
- OTP Endpoints POST /api/otp/payment/generate should not generate payment OTP for unauthorized order
- OTP Endpoints POST /api/otp/payment/generate should validate required fields
- OTP Endpoints POST /api/otp/payment/generate should validate card details
- OTP Endpoints POST /api/otp/payment/verify should verify payment OTP with correct OTP
- OTP Endpoints POST /api/otp/payment/verify should not verify payment OTP with incorrect OTP
- OTP Endpoints POST /api/otp/payment/verify should validate required fields
- OTP Endpoints POST /api/otp/payment/resend should resend payment OTP
- OTP Endpoints POST /api/otp/payment/resend should not resend OTP without payment ID
- OTP Endpoints POST /api/otp/payment/resend should not resend OTP for non-existent payment

### tests/unit/notification/notificationHealthService.test.ts

- NotificationHealthService history aggregates avg/min/max and deltas over the window

### tests/address/gps-detection.test.ts

- Suite setup/load failed before assertions. See raw diagnostic artifact.

### tests/integration/notification/pushGateway.test.ts

- PushGateway Integration Token cleanup on DeviceNotRegistered should remove expoPushToken from user document when Expo returns DeviceNotRegistered

### tests/unit/paymentRecoverySuggestion.test.ts

- GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects non-admin
- GET /internal/payments/recovery-suggestion (STEP 3B.3) rejects missing params or both params
- GET /internal/payments/recovery-suggestion (STEP 3B.3) WEBHOOK_MISSING -> MARK_VERIFYING (HIGH), and no Razorpay client invocation
- GET /internal/payments/recovery-suggestion (STEP 3B.3) canAutoExecute=true only when feature flag enabled and FSM allows action
- GET /internal/payments/recovery-suggestion (STEP 3B.3) locked intents always return NO_ACTION
- GET /internal/payments/recovery-suggestion (STEP 3B.3) CONSISTENT_PAID -> NO_ACTION

### tests/integration/deliveryLifecycleEarnings.test.ts

- Delivery lifecycle: completion credits earnings exactly once delivers via OTP, credits exactly one earning, and rejects duplicate completion

### tests/unit/orderEventBroadcaster.test.ts

- OrderEventBroadcaster broadcastOrderStatusChanged emits to all three rooms via DeliverySocketEmitter when both IDs are present
- OrderEventBroadcaster broadcastOrderStatusChanged handles null deliveryBoyId gracefully — does not throw
- OrderEventBroadcaster broadcastOrderStatusChanged handles null userId gracefully — does not throw
- OrderEventBroadcaster broadcastOrderStatusChanged passes previousStatus as the 'from' OrderStatus value

### src/routes/__tests__/adminSocketStats.test.ts

- Suite setup/load failed before assertions. See raw diagnostic artifact.

### tests/unit/paymentsReconciliation.test.ts

- Internal payments reconciliation (read-only) rejects non-admin users
- Internal payments reconciliation (read-only) returns only non-terminal intents and excludes PAID orders
- Internal payments reconciliation (read-only) computes ageMinutes and sorts oldest first
- Internal payments reconciliation (read-only) applies filters and supports cursor pagination
- Internal payments reconciliation (read-only) returns empty for terminal-only status filter

### tests/unit/financeHealthService.test.ts

- financeHealthService flags duplicate ledger entries (same dedupeKey)

### tests/property/httpStatusCodeBugCondition.property.test.ts

- Bug Condition: HTTP Status Code Verification Property 1: Change Password Returns HTTP 401 (not 410) should return HTTP 401 for password change attempts (with auth)

### tests/integration/adminRoutes.cvrpRoutes.test.ts

- Admin CVRP routes operationalization compute -> persist -> assign -> delivery current route -> complete -> route status

### tests/generated/permutations.generated.test.ts

- Generated endpoint permutations GET /api/cart customer token on admin path returns 403
- Generated endpoint permutations GET /api/cart valid token + missing required body returns 400
- Generated endpoint permutations POST /api/cart customer token on admin path returns 403
- Generated endpoint permutations POST /api/cart valid token + missing required body returns 400
- Generated endpoint permutations GET /api/orders customer token on admin path returns 403
- Generated endpoint permutations GET /api/orders valid token + missing required body returns 400
- Generated endpoint permutations POST /api/orders customer token on admin path returns 403
- Generated endpoint permutations POST /api/orders valid token + missing required body returns 400
- Generated endpoint permutations GET /api/user/profile customer token on admin path returns 403
- Generated endpoint permutations GET /api/user/profile valid token + missing required body returns 400
- Generated endpoint permutations PUT /api/user/profile customer token on admin path returns 403
- Generated endpoint permutations PUT /api/user/profile valid token + missing required body returns 400
- Generated endpoint permutations GET /api/admin/orders customer token on admin path returns 403
- Generated endpoint permutations GET /api/admin/orders valid token + missing required body returns 400
- Generated endpoint permutations GET /api/admin/users customer token on admin path returns 403
- Generated endpoint permutations GET /api/admin/users valid token + missing required body returns 400
- Generated endpoint permutations POST /api/admin/products customer token on admin path returns 403
- Generated endpoint permutations POST /api/admin/products valid token + missing required body returns 400

### tests/integration/deliveryKyc.test.ts

- Delivery Partner KYC returns NOT_STARTED for a fresh delivery partner
- Delivery Partner KYC rejects submit until all required documents are uploaded
- Delivery Partner KYC completes the full flow: upload → submit → admin verify
- Delivery Partner KYC admin can reject with a reason, and re-upload resets to NOT_STARTED

### tests/unit/paymentVerification.test.ts

- GET /internal/payments/verify (STEP 3B.2) rejects non-admin
- GET /internal/payments/verify (STEP 3B.2) rejects missing params
- GET /internal/payments/verify (STEP 3B.2) WEBHOOK_MISSING when gateway captured but internal not PAID; no DB mutation
- GET /internal/payments/verify (STEP 3B.2) discrepancy classifications: AWAITING_CAPTURE / GATEWAY_FAILED / NO_GATEWAY_PAYMENT / CONSISTENT_PAID

### src/domains/operations/services/__tests__/stockMonitoring.unit.test.ts

- Stock Monitoring Integration Logic Integration verification should verify stock monitoring is imported in orderBuilder

### tests/unit/notification/pushReceiptWorker.test.ts

- PushReceiptWorker DeviceNotRegistered receipt → cleans up the invalid token

### tests/chaos/notificationSelfHealing.chaos.test.ts

- Chaos: Notification self-healing Invalid token cleanup → only the dead device is removed DeviceNotRegistered removes exactly the offending token, not all devices

### tests/unit/trackingPhase0.test.ts

- Phase 0 live tracking GET /api/orders/:id/tracking returns HIDDEN when kill switch is OFF
- Phase 0 live tracking GET /api/orders/:id/tracking returns OFFLINE contract when customer read is enabled
- Phase 0 live tracking POST /internal/tracking/location rejects when kill switch is OFF
- Phase 0 live tracking POST /internal/tracking/location accepts when kill switch is INGEST_ONLY
- Phase 0 live tracking POST /internal/tracking/location rejects when rider does not own the order (403)

### tests/integration/stockMonitoring.test.ts

- Stock Monitoring Integration Product Update with Stock Monitoring should trigger stock monitoring when stock is updated to low level
- Stock Monitoring Integration Product Update with Stock Monitoring should not create notification when stock is above threshold
- Stock Monitoring Integration Product Update with Stock Monitoring should handle stock monitoring errors gracefully without blocking product update

### tests/integration/paymentIntents.creation.test.ts

- PaymentIntent creation safety invariants (Phase 0) is idempotent: same idempotencyKey returns same PaymentIntent and does not create duplicates
- PaymentIntent creation safety invariants (Phase 0) enforces attempt cap: allows attempts 1-3 and rejects attempt 4

### tests/integration/paymentAuthority.falsePositives.test.ts

- Payment authority hardening (false positives) intent creation + order.paid webhook + frontend handler callback cannot mark PAID and cannot emit PAYMENT_SUCCESS

### tests/integration/adminTrackingPhase6Oncall.test.ts

- Phase 6 on-call & escalation admin APIs OPS_ADMIN can create policies/schedules, add notes, run escalation tick; OPS_VIEWER is read-only

### tests/integration/trackingPhase1.test.ts

- Phase 1 tracking (stream + projection) ingestion -> stream -> projection -> customer API read (CUSTOMER_READ_ENABLED)
- Phase 1 tracking (stream + projection) kill switch OFF blocks ingestion and prevents projection/customer read

### src/domains/operations/services/__tests__/adminAssignment.test.ts

- Admin Assignment Service assignOrderToAdmin should successfully assign order on first call
- Admin Assignment Service assignOrderToAdmin should return false on second call (idempotent)
- Admin Assignment Service assignOrderToAdmin should handle concurrent assignments (only one succeeds)
- Admin Assignment Service assignOrderToAdmin should use 'system' as default adminId
- Admin Assignment Service assignOrderToAdmin should return false for invalid orderId
- Admin Assignment Service assignOrderToAdmin should return false for non-existent order

### tests/integration/supportRequests.test.ts

- Support requests delivery partner raises a request → persists → admin lists → admin resolves
- Support requests rejects an empty request and requires authentication
- Support requests non-admin cannot read the support inbox

### tests/integration/trackingPhase3.test.ts

- Phase 3 ETA + SLA enrichment (internal-only) writes ETA/SLA fields in Redis projection but does not leak via customer API

### tests/integration/internalRefunds.test.ts

- Internal refunds (admin-only) creates an idempotent refund request and allows fetching refund history
- Internal refunds (admin-only) rejects non-admin users

### tests/integration/orderRefundVisibility.test.ts

- Order details exposes refunds (customer-safe) GET /api/orders/:id includes refunds[] when RefundRequest exists
- Order details exposes refunds (customer-safe) GET /api/orders/:id returns refunds=[] when no refunds exist

### tests/integration/refundCompletedNotification.integration.test.ts

- M7 — REFUND_COMPLETED customer notification publishes exactly one REFUND_COMPLETED event addressed to the customer

### tests/integration/trackingPhase2.test.ts

- Phase 2 tracking enrichment (internal-only) writes Phase-2 enriched projection but does not leak via customer API

### tests/unit/stuckPaymentScanner.test.ts

- stuckPaymentScanner Paid orders are never touched
- stuckPaymentScanner Old PAYMENT_PROCESSING moves to VERIFYING
- stuckPaymentScanner Locked intents are skipped

### tests/integration/adminTrackingIncidents.test.ts

- Phase 5 admin incident APIs OPS_ADMIN can run detection and see incidents; OPS_VIEWER can read but cannot mutate

### tests/integration/refundKillSwitch.test.ts

- Refund execution kill switch (REFUND_EXECUTION_ENABLED) blocks admin refund initiation when disabled (503)
- Refund execution kill switch (REFUND_EXECUTION_ENABLED) allows refund history queries when disabled

### tests/integration/adminTracking.test.ts

- Phase 4 admin tracking routes requires admin auth for overview
- Phase 4 admin tracking routes supports ETag polling with 304 when unchanged
- Phase 4 admin tracking routes allows OPS_ADMIN to toggle kill switch with reason and emits admin action metric
- Phase 4 admin tracking routes blocks OPS_VIEWER from toggling kill switch

### tests/integration/auditLog.test.ts

- Audit logging hardening writes an audit record exactly once for refund creation
- Audit logging hardening does not block the main request when audit persistence fails

### tests/security/idor.test.ts

- security: IDOR checks { name: 'customer-admin-check-0', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-1', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-2', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-3', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-4', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-5', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-6', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-7', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-8', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-9', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-10', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-11', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-12', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-13', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-14', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-15', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-16', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-17', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-18', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-19', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-20', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-21', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-22', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-23', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-24', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-25', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-26', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-27', path: '/api/admin/users' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-28', path: '/api/admin/orders' } customer cannot access admin resources
- security: IDOR checks { name: 'customer-admin-check-29', path: '/api/admin/users' } customer cannot access admin resources

### tests/integration/internalFinanceHealth.test.ts

- Internal finance health (read-only) returns deterministic health output (snapshot)
- Internal finance health (read-only) rejects non-admin users

### tests/integration/internalFinanceReports.test.ts

- Internal finance reports (read-only) rejects non-admin users
- Internal finance reports (read-only) requires from/to range
- Internal finance reports (read-only) returns stable CSV headers

### tests/integration/adminTrackingPhase7Learning.test.ts

- Phase 7 learning admin APIs OPS_VIEWER can read learning insights; endpoints are read-only

### tests/integration/upiPaymentStatusTruth.test.ts

- UPI payment status update is not ledger-backed (documented exception) PUT /api/orders/:orderId/payment-status marks UPI order paid but does not create a CAPTURE ledger entry

### tests/security/authBypass.test.ts

- security: auth bypass attempts blocks bypass attempt: {   name: 'future iat',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-10',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-17',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-24',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-31',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-38',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }
- security: auth bypass attempts blocks bypass attempt: {   name: 'repeat-45',   header: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6ImN1c3RvbWVyIiwiaWF0IjoxNzk2NTgwNTU5LCJleHAiOjE3OTY1ODQxNTl9.UrSzZSBInCiR9__MftYPPTTRHjCDXLWmOGl5Mhtm5zQ' }

