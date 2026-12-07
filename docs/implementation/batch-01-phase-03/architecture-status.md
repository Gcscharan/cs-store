# Phase 3 architecture status evidence

This crosswalk preserves the architecture registry's existing IDs. It records the status justified by Phase 3 evidence; it does not promote an entire subsystem to “Runtime verified” based on mocks, compilation, or a single provider request.

| Existing architecture ID | Current evidence | Status treatment |
|---|---|---|
| `BACKEND-APP-001` | Backend invariant scripts and TypeScript build passed. | Source/build verified; runtime integrations remain unverified. |
| `WEB-APP-001` | Frontend typecheck, production build and 420/420 Vitest tests passed. | Keep overall app status `Partially implemented`; the commands do not verify deployed workflows. |
| `MOBILE-APP-001` | Mobile TypeScript and Android Expo export passed. Focused address rerun passed coordinate 6/6 and screen 37/37. Latest root Jest rerun failed: 12/84 suites, 109/1,306 tests. No emulator connected and no emulator executable available. | Keep `Partially implemented`; emulator/runtime and broad-suite failures remain open. |
| `IDENTITY-AUTH-001` | Reconciliation and repository mock suites passed (10 + 5 tests); targeted TS passed per owner. | Keep `Partially implemented`/not runtime verified; no PostgreSQL-backed identity operation ran. Legacy reconciliation remains read-only and requires later review. |
| `CUSTOMER-ADDRESS-001` | Final focused mobile address rerun: coordinate suite 6/6; AddAddressScreen 37/37. The initial focused rerun had two test-only failures, subsequently corrected. The broad suite's address tests still timed out under the global suite run. | Do not upgrade. Focused screen/coordinate checks pass; the broad-suite timeout remains, and no live geocoder/API verification occurred. |
| `PRICING-DISTANCE-001` | Provider mock contracts pass; one authorized Google Routes sample succeeded (844 m, 194 s). | Keep source-connected/not runtime verified; a single route sample does not validate broad serviceability or outages. |
| `PRICING-DELIVERY-FEE-001` | Backend pricing/unit suites are included in the 122-test DB-free set; clients/builds pass. | Keep source-connected/not runtime verified against persisted production data; no end-to-end API/order run. |
| `INVENTORY-RESERVE-001` | Relevant focused DB-free unit tests pass within aggregate suite; earlier replica-set tests are separately documented in Phase 2. | Preserve prior status; this Phase 3 gate does not establish new live database behavior. |
| `PAYMENT-INTENT-001` | Transition invariant checks and two focused suites (49 tests) passed, plus TypeScript compilation. No gateway call or amount change was made. | Keep `Partially implemented`; guarded state transitions have test evidence, but live gateway/reconciliation behavior remains unverified. |
| `DATA-POSTGRES-001` | PostgreSQL guard tests pass 6/6; safe runner refuses to run without explicit URL. No `POSTGRES_URL`/`DATABASE_URL` was available. Fixed the `timingSafeEqual` Buffer typing mismatch and verified targeted TypeScript compilation. | Keep `Partially implemented`; live PostgreSQL integration remains unverified. |
| `DATA-REDIS-001` | Provider suite exercised app Redis client against temporary loopback Redis; deployment `REDIS_URL` absent. | Keep `Partially implemented`; local loopback behavior does not prove configured/deployed Redis connectivity. |
| `MEDIA-STORAGE-001` | Cloudinary adapter response mapping passed with mocked SDK; Cloudinary was not called live. | Keep `Partially implemented`; upload lifecycle and credentials were not exercised. |

Open verification blockers: safe loopback PostgreSQL URL not exposed; Android emulator binary/device absent; 74 mobile Jest test failures in the broad baseline; full app/service workflows and live Cloudinary remain unverified. The architecture explorer's source map should continue to distinguish source/build/test evidence from deployed runtime evidence.
