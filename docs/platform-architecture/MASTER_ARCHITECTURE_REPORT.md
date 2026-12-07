# Vyaparasetu Master Architecture Report

**Audit type:** static source inspection; no API, database, gateway, or mobile runtime was invoked.  
**Repository:** `main` at `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb` at initial discovery. The working tree already contained unrelated edits; they were preserved.  
**Scope:** bounded multi-workstream review of customer web/mobile, admin clients, catalog/search, backend customer domains, orders/payments/finance, delivery/routing/tracking, security, infrastructure and realtime.  
**Generated:** timestamp is recorded in `data/audit-coverage.json`.

## Phase 5 verification update (2026-12-07)

This verification update records software test/build evidence after backend stabilization work; it does not change the curated architecture node/edge counts or imply production readiness. Backend `npm run build`, including all configured CI invariant scripts and TypeScript, passed. The final safe backend Jest run passed **2,633/2,640 tests**, with **zero failures, 5 skipped, and 2 todo** across 249 suites (248 passed, 1 skipped). The denominator increased by 59 meaningful tests relative to Phase 4, with no skip/todo increase. The final suite includes experiment baseline determinism, atomic refund ledger writes, stock-monitor triggers, admin API contract, and VideoRegistry property corrections. Frontend passed 420/420 tests, typecheck, and build; mobile passed 1,315/1,315 tests across 84 suites, TypeScript, Android Expo export, and 4/4 loopback API/socket contract tests. PostgreSQL runtime, physical-device testing, live provider checks, production deployment, and full application E2E remain deferred. See the [Phase 5 final test report](../implementation/batch-01-phase-05/07_BACKEND_FINAL_TEST_RESULTS.md) and [completion report](../implementation/batch-01-phase-05/14_FINAL_COMPLETION_REPORT.md).

## Architecture and audit counts

The current explorer contains **36 architecture nodes**, **36 directed connections**, **4 workflows**, **7 registered business rules**, and **4 state machines**. It maps 25 functionality/operation/rule nodes to some source evidence and marks 3 nodes as unmapped or requiring verification. These are counts of the curated explorer, not total platform feature counts. The 99 subagents delivered **105 audit coverage ledgers** across their overlapping scopes. Across those ledgers, **607 unique source paths** are marked manually inspected. Of the **1,186 TS/TSX/JS/JSX files** in `backend/src`, `frontend/src`, and `apps/customer-app/src`, **493** appear in inspected ledgers and **693** remain unreviewed. There are **777 overlapping review entries** and **160 explicit unresolved entries**; unresolved entries include cross-report overlap and are not a unique-file count. Unresolved entries include cross-report overlap and are not a unique-file count.

A separate repository discovery ledger lists 2,989 candidate text files and 41 excluded directories; source indexing is not semantic inspection. Across `frontend/src`, `apps/customer-app/src`, and `backend/src`, 1,186 TS/TSX/JS/JSX files were present at inventory time. Only 493 of those application files are present in reviewed ledgers; 693 remain pending. The audit does not claim complete semantic coverage.

## System boundaries

- **Web:** React customer and admin surfaces, shared RTK Query API client, route guards and local state.
- **Mobile:** one React Native application contains customer, admin, and delivery partner navigation and screens.
- **Backend:** Express route assembly, middleware, domain controllers/services, legacy routes, background workers, events and provider integrations.
- **Persistence:** MongoDB remains broad commerce/order/inventory authority; PostgreSQL owns identity and selected data domains; Redis supports cache, queues, blacklist, socket transport and tracking hot state. Migration ownership is incomplete or unresolved by subsystem.
- **Integrations:** Razorpay, Google Routes/Maps, Cloudinary, PostgreSQL media storage, Redis, Qdrant/vector search, email and push providers appear in source. Runtime activation is configuration dependent.

## Important traced flows

### Cart, checkout and order construction

The web and mobile clients maintain differing cart representations. Checkout invokes server quote/order paths, while the backend order builder recomputes item tax and delivery fee, checks serviceability, manages inventory reservation and payment intent branches. The service's persisted total is `round2(max(0, subtotalBeforeTax + GST + deliveryFee − discount))`. Mobile checkout audit found selected `addressId` omitted from COD and UPI request mapping. Client-side estimates do not consistently match server formulas.

### Delivery distance and fee

Backend saved coordinates must be finite numeric values within India bounds (latitude 6–37, longitude 68–98). The delivery-fee helper computes route distance before testing free-delivery eligibility. Google Routes is used when configured; fallback uses Haversine with Earth radius 6,371,000m, multiplied by 1.3. Free delivery applies at order amount ≥₹2,000. Otherwise: distance ≤2km costs ₹25; 2–6km interpolates ₹35 to ₹60 and rounds to a rupee; beyond 6km adds ₹8/km above ₹60, capped at ₹150. The fee helper itself does not reject out-of-service-range locations. A legacy helper uses a ₹500 threshold and ₹40+₹5/km, and client estimates differ. Route planning uses another warehouse origin and separate algorithms.

### Route preview, assignment and delivery

Admin preview uses Google road matrix clustering with a 5-order preview capacity, 35km route cap, 3km customer-to-seed radius, and provider duration plus 5 minutes/order. It is preview-only. A legacy Haversine nearest-neighbor/2-opt flow exists separately, as do scheduler/batch and single-order assignment paths. Single-order conditional assignment is transaction-backed; concurrency guarantees differ elsewhere. The delivery app calls an accept endpoint whose server handler is frozen and throws. Location ingest has client/server accuracy and rate thresholds that differ. Rider delivery OTP guards transition; COD persistence is present, but atomicity with delivery completion is not established in the reviewed scope.

### Payment, refund and finance

Razorpay intent creation, signed webhook inbox, ledger capture, state CAS, inventory commit and order finalization are separate steps. Duplicate webhook handling uses an inbox key; a captured payment with stock conflict follows a compensation path. An expired-intent capture branch records capture but lacks an explicit refund path in reviewed code. Refund requests reserve captured amount; completion appends a negative ledger record. Partial-return amount calculation was not found in the refund service. Finance metrics combine capture ledger with collected COD and subtract completed refunds; GST reporting uses a different date/revenue basis that needs accounting direction.

## Confirmed code conflicts and risks

- Multiple route calculation and assignment mechanisms have different inputs, constraints and concurrency guarantees.
- Backend delivery-fee formula, legacy helper, web estimate and mobile estimate disagree.
- Route origin and delivery-fee origin differ.
- Mobile checkout drops selected address ID in COD/UPI payload mapping.
- Delivery partner accept client call maps to a frozen server handler.
- Payment intent expiry values differ (15-minute service versus 20-minute precreated intent).
- Order/payment status is represented across multiple fields/models.
- Inventory reservation refresh can change reservation quantity without an evident reserved-stock delta.
- Some notification, event, queue, refund and route failures are logged or compensated asynchronously; runtime recovery was not exercised.

## Coverage, exclusions, and limitations

Generated dependencies, compiled output, build products, vendored code, binaries, and third-party package sources are excluded from source-level business-flow mapping. Build/cache directories and node_modules are explicitly not treated as first-party implementation. The project contains 1,186 application TS/JS files in the scoped app/backend trees; only focused slices were deeply read. Detailed reports in `audits/` identify their reviewed files and unresolved work.

No claim is made that every route, screen, button, model, migration, feature flag, job, queue consumer, socket event, webhook type, configuration setting, validation or state transition has been mapped. In particular, complete support lifecycle, every notification consumer, settlement rules, all mobile screens, all admin controller actions, and runtime feature activation remain open. The portable HTML displays audit limitations and source reports rather than implying completeness.

## Validation performed

- All generated JSON files parse; all 36 node IDs are unique; all 36 edge endpoints resolve; and all source paths cited in the curated architecture exist.
- `node --check docs/platform-architecture/app.js` passed.
- The portable HTML embeds data, styles, and JavaScript and has no external CSS/scripts or JSON fetches. Safari opened it from a `file://` URL and displayed the overview, navigation, workflows, business rules, and node details.
- Full automated interaction checks for filters, tracker import/export, local persistence, CSV download, zoom/pan and layout are incomplete. Playwright was installed as a package, but its Chromium executable was unavailable. No app/backend runtime or test suite was run.

## Open questions

1. Which route assignment and optimization path is canonical in production, and what feature flags/schedulers activate each?
2. Does the free-delivery threshold use pre-discount subtotal, post-discount subtotal, or tax-inclusive order amount?
3. What is the approved partial return/refund calculation, including delivery charge and GST treatment?
4. Which PostgreSQL migration domains are authoritative versus staging/dual-write?
5. Which support, settlement, notification and background paths have active runtime consumers and operator-facing recovery controls?

## Implementation verification follow-up

The static audit above describes the initial source inspection. Subsequent implementation evidence is tracked separately in [Phase 3](../implementation/batch-01-phase-03/README.md) and [Phase 4](../implementation/batch-01-phase-04/README.md). Phase 4 verification now records mobile 84/84 suites and 1,315/1,315 tests passing, frontend 420/420 passing, standard backend/web builds and Android Expo export passing, plus the complete isolated backend run with 74 failed suites and 430 failed tests. Its verification matrix and deferred-runtime tracker distinguish build, isolated tests, local contracts, and live runtime evidence. Architecture IDs and original audit coverage counts remain unchanged.
