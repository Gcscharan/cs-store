# Integration Test Results

| Workflow | Result | Evidence / boundary |
|---|---|---|
| Auth signup/OTP/refresh/logout/role/deletion | Pass, 26/26 | Isolated Mongo; PostgreSQL mocked |
| Product lifecycle/search rating | Pass, 17 tests | Mongo lifecycle fixture; Cloudinary mocked |
| Inventory concurrency | Pass, 6/6 | In-memory replica set; no deployed Mongo |
| Payment + reservation | Pass, 3/3 | In-memory replica set; payment provider mocked |
| Address CRUD/default/ownership/order snapshot/quote refresh | Pass, 8/8 | In-memory replica set; external services mocked |
| Delivery quote/order/pricing | Focused suites pass, 35/35 combined | Google Routes/Redis/data mocked |
| Backend DB-free unit set | Pass, 116/116 | 15 suites under isolated mock-only Jest config |
| Frontend complete Vitest run | Partial: 370 pass, 5 failures | 2 unresolved suite load errors + 3 legacy timeline assertions |
| Mobile complete Jest run | Not completed | Broad suite was stopped after exposing network-dependent preservation specs and missing dependencies. Targeted address screen suite ran: 24/37 pass, 13 assertions fail on pincode mocks, busy-button text, and ambiguous selectors; coordinate suite is 6/6. |

See [build/typecheck outcomes](11_BUILD_AND_TYPECHECK_RESULTS.md) and [blockers](12_REMAINING_BLOCKERS.md).
