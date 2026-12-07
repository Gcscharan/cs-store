# Phase 4 captured mobile baseline failures

Command: `cd apps/customer-app && npx jest --runInBand --silent --json --outputFile=/tmp/vyaparasetu-phase4/mobile-baseline.json`.

Result: 72 passed / 12 failed suites; 1,201 passed / 105 failed tests; 1,306 total tests; 229.529 seconds. Baseline captured before Phase 4 mobile edits.

Raw JSON/log: `/tmp/vyaparasetu-phase4/mobile-baseline.json` and `mobile-baseline.log`. Full assertion messages remain in those artifacts.

## apps/customer-app/src/hooks/__tests__/useConnectivityCheck.test.ts

- useConnectivityCheck should automatically retry in background when health check fails
- useConnectivityCheck should stop background retries after successful connection

## apps/customer-app/src/hooks/delivery/__tests__/useConnectivityState.test.ts

- useConnectivityState should auto-hide reconnected state after 3 seconds

## apps/customer-app/src/screens/address/__tests__/LocationStress.test.tsx

- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 0 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 1 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 2 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 3 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 4 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 5 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 6 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 7 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 8 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 9 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 10 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 11 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 12 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 13 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 14 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 15 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 16 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 17 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 18 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 19 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 20 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 21 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 22 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 23 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 24 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 25 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 26 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 27 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 28 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 29 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 30 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 31 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 32 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 33 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 34 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 35 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 36 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 37 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 38 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 39 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 40 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 41 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 42 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 43 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 44 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 45 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 46 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 47 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 48 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS: Handle location detection for 49 (Lat: $lat, Lng: $lng)
- 🌍 Location Stress Test (1000 Locations) TC-STRESS-ERRORS: Handle Failure Variants (Low Accuracy & No Address)

## apps/customer-app/src/__tests__/realTimeSynchronization.property.test.tsx

- Real-Time Synchronization Property-Based Tests Order State Update Properties Property: Single order state update preserves order structure
- Real-Time Synchronization Property-Based Tests Socket Event Processing Properties Property: Status change events always result in consistent order state
- Real-Time Synchronization Property-Based Tests Socket Event Processing Properties Property: Assignment events always include delivery partner information
- Real-Time Synchronization Property-Based Tests Data Consistency Properties Property: AllowedActions are consistent with order status

## apps/customer-app/src/components/delivery/GlobalConnectivityBanner/__tests__/GlobalConnectivityBanner.test.tsx

- GlobalConnectivityBanner State Display should hide when online with empty queue
- GlobalConnectivityBanner State Display should display "Offline" when offline
- GlobalConnectivityBanner State Display should display "Syncing X actions" when syncing
- GlobalConnectivityBanner State Display should display "Syncing 1 action" (singular) when syncing one action
- GlobalConnectivityBanner State Display should display "Reconnected" when reconnected
- GlobalConnectivityBanner State Display should display "Queue replaying" when replaying
- GlobalConnectivityBanner Force Sync Button should show Force Sync button when syncing and onForceSync is provided
- GlobalConnectivityBanner Force Sync Button should show Force Sync button when replaying and onForceSync is provided
- GlobalConnectivityBanner Force Sync Button should not show Force Sync button when onForceSync is not provided
- GlobalConnectivityBanner Force Sync Button should call onForceSync when Force Sync button is pressed
- GlobalConnectivityBanner Force Sync Button should not show Force Sync button for offline state
- GlobalConnectivityBanner Force Sync Button should not show Force Sync button for reconnected state
- GlobalConnectivityBanner Accessibility should have accessibility role "alert"
- GlobalConnectivityBanner Accessibility should have accessibility label matching the message
- GlobalConnectivityBanner Accessibility should have accessibility live region set to polite
- GlobalConnectivityBanner Accessibility should have accessible Force Sync button with label and hint
- GlobalConnectivityBanner Color Scheme should use red background for offline state
- GlobalConnectivityBanner Color Scheme should use yellow background for syncing state
- GlobalConnectivityBanner Color Scheme should use green background for reconnected state
- GlobalConnectivityBanner Color Scheme should use yellow background for replaying state

## apps/customer-app/src/__tests__/mobileClusterOrderFlow.preservation.test.tsx

- Preservation Property Tests: Non-PACKED Order Behavior Property 2: Preservation - Non-PACKED Order Behavior Property 2.3: Socket events should update non-PACKED orders correctly

## apps/customer-app/src/__tests__/mobileAssignWebSync.simple.test.ts

- Task 8.3: Mobile Assign → Web Updates (Simple) Assignment Event Processing should update order state correctly after assignment
- Task 8.3: Mobile Assign → Web Updates (Simple) Performance Requirements should process assignment events within timing requirements
- Task 8.3: Mobile Assign → Web Updates (Simple) Data Consistency should update allowedActions correctly after assignment
- Task 8.3: Mobile Assign → Web Updates (Simple) Data Consistency should preserve order metadata during assignment
- Task 8.3: Performance Benchmarks should meet 1-second total synchronization requirement simulation

## apps/customer-app/src/__tests__/concurrentActionsEdgeCases.test.ts

- Task 8.5 — Concurrent actions from both platforms last-write-wins: rapid socket events converge to final state
- Task 8.5 — Concurrent actions from both platforms processes 50 rapid concurrent events without data corruption
- Task 8.5 — Concurrent actions from both platforms detail screen handles concurrent updates correctly
- Task 8.5 — Network interruption scenarios state remains consistent when a socket event arrives after network recovery
- Task 8.5 — Socket reconnection during actions events received after reconnection update state correctly
- Task 8.5 — Error handling matches web admin exactly complete order object replacement preserves all fields
- Task 8.5 — Cross-platform state consistency full lifecycle state transitions are consistent across platforms

## apps/customer-app/src/__tests__/realTimeSynchronization.test.tsx

- Real-Time Synchronization Tests Socket Event Processing should process order status change events correctly
- Real-Time Synchronization Tests Socket Event Processing should process order assignment events correctly
- Real-Time Synchronization Tests Order State Management should update order list correctly when receiving socket events
- Real-Time Synchronization Tests Order State Management should update single order state correctly
- Real-Time Synchronization Tests Timing Requirements should process socket events within performance bounds
- Real-Time Synchronization Tests Error Handling should handle invalid socket events gracefully
- Real-Time Synchronization Tests Cross-Platform Consistency should maintain consistent order state across platforms
- Real-Time Synchronization Tests API Response Integration should handle API response format correctly

## apps/customer-app/src/__tests__/task8.1-webConfirmMobileUpdate.test.tsx

- Task 8.1: Web Confirm → Mobile Updates Instantly Web Admin Confirm Action → Mobile Update should update mobile order status within 1 second when web admin confirms
- Task 8.1: Web Confirm → Mobile Updates Instantly AllowedActions Update Verification should preserve allowedActions from backend response exactly
- Task 8.1: Web Confirm → Mobile Updates Instantly Cross-Platform Consistency should handle rapid web admin actions correctly on mobile
- Task 8.1: Web Confirm → Mobile Updates Instantly Error Handling and Edge Cases should handle malformed socket event data gracefully
- Task 8.1: Web Confirm → Mobile Updates Instantly Performance Requirements should process web admin confirm events within performance bounds

## apps/customer-app/src/__tests__/mobileClusterOrderFlow.bugCondition.test.tsx

- Bug Condition Exploration: Mobile Cluster Order Flow Property 1: Bug Condition - PACKED Orders Disappear from Mobile UI should verify socket event handler refreshes clusters for PACKED status

## apps/customer-app/src/__tests__/mobileAssignWebSync.test.tsx

Suite setup/transform failed; see raw JSON `message`.

