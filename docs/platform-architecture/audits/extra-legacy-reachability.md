# Legacy, duplicate, and reachability cross-check

**Scope:** targeted static cross-reference of major candidate implementations and active import/mount/startup paths. This is not a full automated call graph.  
**Repository:** `main` at `92dc34c78b8a8b3c4da3ab71a9b838cfc07970fb`; no production files changed.

## Findings and evidence

| Candidate implementation | Reachability evidence | Classification |
|---|---|---|
| `backend/src/services/searchService.ts` | Exported stub returns no hits and message “Search disabled: Algolia not configured.” A repository-wide first-party import search found no production import. Active catalog `searchController.ts` imports `domains/search/services/SearchService.ts`, which invokes `services/searchFallbackService.ts`. | **Orphan/disabled legacy stub**; do not identify as active catalog search. |
| `backend/src/services/searchFallbackService.ts` | Imported by active `domains/search/services/SearchService.ts`; that service is instantiated in `domains/catalog/controllers/searchController.ts`, which is mounted through catalog products/search routes and `createApp.ts`. | **Active search fallback** for `/api/products/search`; separate semantic/hybrid search routes have their own flags and mounts. |
| `backend/src/services/routeAssignmentService.ts` | Exports `routeAssignmentService.assignPendingOrders()` and calls legacy CVRP `computeRoutes`. A first-party production-source reference search outside tests found no import/call site. | **Unreached service candidate** in current source graph; existence alone does not imply scheduled assignment. |
| `backend/src/services/routeAutoScheduler.ts` | `adminController.ts` dynamically imports only `getNextScheduledRecompute`; scheduler calls its own debounce/compute functions internally. Repository search found no production call to `scheduleRouteRecompute`, `forceRecomputeNow` or `computeAndPersistRoutes`. | **Partially reachable utility; recompute scheduler appears inactive** from inspected call sites. Admin status may report next recompute metadata without activating scheduling. |
| `backend/src/services/cvrpRouteAssignmentService.ts` | Imported by `adminController.ts` for preview and selected-cluster computations; also imported by `routeAssignmentService` and scheduler, plus standalone debug scripts. | **Active but multi-path**: Google-matrix preview and legacy `computeRoutes` are separate methods with different constraints. Do not treat the class as one canonical assignment flow. |
| `backend/src/services/routeOptimizer.ts` | Production-source import search found only `backend/src/scripts/testTrackingSimulation.ts`; no production caller found in the scanned tree. | **Script/test-oriented candidate**, not established as active route assignment. |
| `backend/src/controllers/deliveryController.ts` delivery fee function | Imported by active `routes/deliveryFee.ts`; controller contains its own distance/fee helper in addition to `utils/deliveryFeeCalculator.ts`. `createApp.ts` mounts `/delivery-fee` and `/delivery-fee-v2`; enhanced controller imports `services/deliveryFeeService.ts`. | **Multiple reachable pricing paths**, not a single deprecated implementation. Callers and source of truth must be evaluated per endpoint. |
| `backend/src/utils/priceCalculator.ts` | First-party production-source search found no call site beyond its own definition; it implements a ₹500 free-delivery threshold and ₹40+₹5/km. Order builder imports `utils/deliveryFeeCalculator.ts` instead. | **Unreached legacy calculator candidate**; formula conflicts with server order builder if a caller is later added. |
| `backend/src/domains/payments/services/paymentReconciliationService.ts` vs `paymentsReconciliationService.ts` | `backend/src/index.ts` imports `initializePaymentReconciliation` from the singular `paymentReconciliationService`; the plural file is imported by `domains/payments/controllers/paymentsReconciliation.controller.ts`. | **Two active, similarly named responsibilities**: initialization/scanner vs query/controller service. Names are easy to confuse; not proven duplicate logic. |
| Legacy and newer payment APIs | `createApp.ts` mounts `/upi`, `/payment`, `/payment-intents`, and `/payments` separately. Finance payment routes and UPI routes coexist with newer payment-intent/webhook/status routes. | **Parallel reachable stacks**, requiring endpoint-by-endpoint source-of-truth mapping; no blanket “legacy routes unused” claim is safe. |
| Mobile `AuthNavigator.tsx`, `MainNavigator.tsx` | Search of non-test TS/TSX imports found no references. `RootNavigator.tsx` is the observed active role selector and constructs its own stacks. | **Unreferenced navigator candidates** in current app source; platform entrypoint/runtime navigation was not launched for this check. |
| Mobile `ProductsListScreen.tsx` | Non-test import search found only its definition; `RootNavigator.tsx` instead registers `ProductsScreen` from a different implementation. | **Unregistered/unreferenced screen candidate**. |
| Mobile `NotificationPreferencesScreen.tsx` | Imported and registered by `RootNavigator.tsx` as `NotificationPreferences`. | **Reachable screen**, despite a separate Settings preferences UI; duplicate preference entry paths should be reconciled. |
| Mobile shared `socketClient` | `connect()` is called in `NotificationsScreen.tsx`; `init(dispatch)` occurrences found in test sources only. | **Partially reachable**: notification-driven connection can happen, but Redux-aware initialization was not found in production source. See dedicated socket audit for event-level detail. |
| Legacy cart controller vs domain cart | `createApp.ts` mounts `/cart` from `routes/cart.ts`; that router imports `domains/cart/controllers/CartController.ts`, which instantiates `domains/cart/services/CartService.ts`. No legacy `controllers/cartController.ts` import was found in production-source scan. | **Domain cart path active; legacy controller file candidate orphan**. |

## Duplicate and activation implications

- Router mount is stronger evidence than a file or component existing. `createApp.ts` mounts `/delivery-fee` and `/delivery-fee-v2` independently; callers can therefore receive different formulas and serviceability behavior.
- A scheduler method referenced only by another helper remains inactive until an application bootstrap, route, or job invokes its entry function. The route scheduler has an observed admin read-only helper call but no observed scheduling invocation.
- The CVRP class hosts both preview clustering and a separate legacy route generation method. Route assignment, persistence, and route preview should remain separate nodes in architecture data.
- Static search can miss reflective imports, generated registration, deployment-specific startup or dynamic package loading. Classifications above therefore use “no production call site found in inspected first-party TS/JS,” not a claim of runtime impossibility.

## Reviewed source paths

The companion JSON records 33 reviewed files. Important anchor files include `backend/src/createApp.ts`, `backend/src/index.ts`, the catalog search route/controller/services, delivery fee routers/controllers/services, route assignment/scheduler/CVRP files, payment reconciliation service files, mobile `RootNavigator.tsx`, and candidate mobile navigators/screens. Tests and scripts are included only when explicitly identified as non-production references; generated outputs and dependencies were excluded.

## Unresolved verification

1. Confirm deployed process entrypoints, feature flags and dynamic route import behavior for every environment.
2. Confirm whether any external worker or deployment script calls the route scheduler outside `backend/src`.
3. Reconcile the three delivery quote/pricing endpoints and their client consumers before retiring any implementation.
4. Confirm the operational owner for legacy `/upi` and `/payment` routes and migration/retirement plan.
5. Validate mobile navigator and socket reachability with a built device app; source imports alone do not prove shipped bundle inclusion.
