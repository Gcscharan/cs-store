/**
 * Test App Configuration
 * 
 * This file provides a test-specific app instance with:
 * - Queues disabled (prevents setInterval hanging)
 * - Redis disabled (graceful fallback to in-memory)
 * - External APIs disabled (no real API calls)
 * - Sentry disabled (no error tracking in tests)
 * - Auth enabled (for authentication tests)
 * 
 * This prevents tests from hanging due to open handles from:
 * - Queue workers with setInterval
 * - Redis connections
 * - Background jobs
 */

import { createApp } from "../../src/createApp";

/** Build an isolated Express app for suites that own their own setup/teardown. */
export function createTestApp() {
  return createApp({
    enableQueues: false,
    enableRedis: false,
    enableExternalAPIs: false,
    enableSentry: false,
    enableAuth: true,
  });
}

// Retain the shared instance for older tests that import the default export.
const testApp = createTestApp();
export default testApp;
