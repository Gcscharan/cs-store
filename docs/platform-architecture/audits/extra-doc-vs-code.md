# High-claim architecture documentation versus current source

**Review type:** static comparison of selected architecture/status documents against the current checkout at `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`. No runtime claim was independently exercised. This is a bounded discrepancy audit, not a review of every Markdown file. The repository has a dirty working tree; source line references describe the inspected checkout including its visible local edits.

## Material discrepancies

### 1. Delivery launch readiness overstates implemented and verified behavior

`DELIVERY_LAUNCH_READINESS.md` (June 21, 2026) labels the module “92% / LAUNCH READY,” says all P0/P1/P2 defects are resolved, and claims rider can accept, deliver, and finish OTP verification. Current `deliveryOrderController.acceptOrder` throws the frozen-mutation error directly (`backend/src/domains/operations/controllers/deliveryOrderController.ts:621-632`); the mounted `completeDelivery` endpoint always returns 404 (`:1966-1982`); and the mobile API still calls `/delivery/orders/:id/accept` (`apps/customer-app/src/api/deliveryApi.ts:12-20`). The delivery screen’s offline drain explicitly contains a comment where the delivery API call “would go here,” then removes the queue item and reports it synced (`apps/customer-app/src/screens/delivery/DeliveryRouteScreen.tsx:240-299`). The online flow calls `deliverAttempt` and advances the screen after success (`:517-537`), while backend docs direct completion through `/verify-otp`. These are implementation contradictions, not missing optional features.

The readiness doc also claims the reset cron starts on boot. That job does start in `backend/src/index.ts:800-803`; however, this evidence does not support the broader “all operational hardening done” claim. For example, `startDailySettlementJob` is defined but has no observed caller (`backend/src/jobs/dailySettlementJob.ts:12-18`; `rg` over `backend/src` finds only its declaration). Keep each scheduled job’s activation status separate.

### 2. “Live API-level end-to-end verification” artifact is not auditable evidence

`DELIVERY_LIFECYCLE_RESULTS.md:2` contains the literal `$(date ...)` rather than a recorded timestamp, and its visible body is only a two-row PASS table (`:7-10`). It does not identify request/response evidence, environment, build/commit, or the rest of the claimed lifecycle. Treat the file as an incomplete result stub; it cannot substantiate the current source contract. The live backend was not contacted during this documentation comparison.

### 3. Architecture overview describes intended layering as if it were current architecture

`ARCHITECTURE_OVERVIEW.md:27-32` says controllers use services only and have no DB/model logic; services use repositories and make no direct DB calls. The actual catalog controller imports and uses the Mongoose `Product` model (`backend/src/domains/catalog/controllers/productController.ts:1-4`, with direct query paths beginning around `:87`); the delivery-order controller directly calls `Order.find` (`backend/src/domains/operations/controllers/deliveryOrderController.ts:486-513`). The document may describe a target rule, but it is not an accurate as-is dependency boundary.

The same overview says the main search is disabled (`:25`). The disabled `backend/src/services/searchService.ts:1-12` is a legacy stub, while mounted `/api/products/search` routes use the catalog `searchController` and Mongo fallback (`backend/src/domains/catalog/routes/products.ts:20-30`; `backend/src/domains/catalog/controllers/searchController.ts:20-61`). The overview conflates a disabled implementation with the active search path.

### 4. Search “bug closed” claim is contradicted by the response contract

`CURRENT_STATUS.md:27-28` says web SearchResultsPage add-to-cart was implemented and BUG-015 closed; that handler is present (`frontend/src/pages/SearchResultsPage.tsx:65-94`). But the screen reads `data.products` (`:35-43`) while the web API returns the backend payload unchanged (`frontend/src/store/api.ts:354-366`) and the backend search handler responds with `{ data: [...], total, page, limit, ... }` (`backend/src/domains/catalog/controllers/searchController.ts:53-61`). The add-to-cart handler can be implemented while search results still fail to hydrate; “bug closed” overstates the scope if it refers to the whole search experience.

### 5. Delivery fee consolidation remains unresolved in source and documentation

`ARCHITECTURE_OVERVIEW.md` is not a pricing authority. Current server fee code uses a ₹2,000 free threshold and distance slabs capped at ₹150 (`backend/src/utils/deliveryFeeCalculator.ts:25-35, 166-215`), whereas legacy `backend/src/utils/priceCalculator.ts:21-38` uses ₹500 and ₹40 + ₹5/km. The order builder calls the former (`backend/src/domains/operations/services/orderBuilder.ts:433-449`). A document that calls pricing “fixed” or “complete” without naming the consuming call path is misleading; the code still contains contradictory helpers.

### 6. PostgreSQL migration status is explicitly partial, despite broad migration language elsewhere

`POSTGRESQL_MIGRATION_STATUS.md` explicitly says it is in progress, says Mongo remains default for several providers, and states identity/OTP cutover remains pending (intro and “In progress / pending” section). The active backend also refuses startup without `MONGODB_URI` (`backend/src/index.ts:13-15`) and verifies Mongo replica-set transaction support (`:708-735`). Thus PostgreSQL migrations, staging reconciliation, or a local PostgreSQL test do not establish a completed commerce migration or Mongo retirement. Use the explicit status report rather than older “migration complete” summaries as the current boundary.

### 7. `CURRENT_STATUS.md` contradicts itself on push status and launch gate

`CURRENT_STATUS.md:20-24` claims push transport is wired and device token persistence works; later it lists push send as an open P0 and push notifications as remaining Tier-1 work (`:44-50`) and asks whether to implement push (`:69`). These statements cannot all describe one verified state. The doc also says no module is frozen and no launch-ready declaration is made (`:39-42, 78-80`), which directly conflicts with `DELIVERY_LAUNCH_READINESS.md`’s launch-ready claim. Preserve this distinction: one module readiness assertion is stale/unsupported; repository-wide launch certification is explicitly pending.

## Documentation use

- Use source route mounts, actual caller/import reachability, and current request/response shapes to decide whether code is active.
- Label prose documents as target, historical snapshot, implementation note, or verified result; avoid promoting percentage scores without an evidence ledger and date/commit.
- Several discrepancies are already represented in the architecture explorer; the explorer’s evidence status remains static and not runtime-verified.

## Reviewed paths

See `extra-doc-vs-code-coverage.json` for exact documents, source paths, and scope notes.
