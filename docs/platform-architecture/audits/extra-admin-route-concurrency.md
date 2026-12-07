# Admin route preview and assignment concurrency audit

Static source trace of the web admin preview flow, mounted admin route endpoints, route persistence, order-state transitions, and the single-order assignment helper. No database, HTTP, or browser runtime was exercised. This is a bounded cross-check; see `extra-admin-route-concurrency-coverage.json` for reviewed line spans.

## Observed request flow

1. `AdminRoutesPreviewPage` loads `POST /api/admin/routes/compute?mode=preview` using the current bearer token. The route is registered behind `authenticateToken`, admin role guard and `auditLog` in `backend/src/routes/admin.ts`.
2. `computeRoutes` requires preview mode, selects PACKED orders, excludes orders in ASSIGNED/IN_PROGRESS routes, validates coordinates, then calls Google-road-distance `computeCustomerClusters`. Preview is read-only.
3. The page fetches delivery partners and filters candidates in the browser by vehicle type, active user, `isActive` and `availability === available`. It posts the selected `deliveryBoyId`, displayed cluster `orderIds`, and `routePath` to `POST /api/admin/routes/assign`.
4. `assignComputedCluster` independently refetches orders, rechecks PACKED/unassigned, validates coordinates and recomputes the cluster. It ignores the client `routePath`, persists a route as ASSIGNED, then transitions and updates each order sequentially.

## Findings

### AROUTE-01 — Cluster assignment is not one transaction

`assignComputedCluster` creates the persisted route first, then loops over orders and calls `orderStateService.transition` and `Order.updateOne` separately. No session or encompassing Mongo transaction is passed to the route creation, loop, or field update. If a transition or update fails partway through, the handler returns 500 while the route remains ASSIGNED and earlier orders may be assigned while later orders remain PACKED/unassigned. The response does not provide a recovery/reconciliation identifier beyond the stable route ID unless the operator inspects the route list.

### AROUTE-02 — Driver capacity/active-route check is a read-then-write race

Both cluster and manual route assignment query for an existing active route for the driver, then later create/save the new route. There is no conditional route claim, distributed lock, transaction covering the check and write, or schema uniqueness constraint limiting a driver to one active route. Two concurrent admin requests can both observe no active route and then persist two active routes for the same driver. The existing `{deliveryBoyId,status}` index is non-unique and cannot prevent that race.

### AROUTE-03 — Order eligibility check and route persistence are also separated

Cluster assignment reads requested orders and checks `PACKED` and no `deliveryBoyId` before route creation. Those checks are not atomically coupled with route persistence. The state service may reject a later transition if another request changed an order, but the route has already been created. There is no route membership uniqueness constraint on `orderIds`; the schema allows the same order to appear in multiple routes.

### AROUTE-04 — Stable route key only deduplicates one ordered representation

The route ID is `AUTO-` plus the first 12 hex characters of SHA-1 over `matching.orders.join(',')`. The schema enforces unique `routeId`, which can reject a repeated identical ordered cluster at insert time, but this is not an idempotent assignment response: the caught duplicate-key error becomes generic HTTP 500. The digest input is order-sensitive, so the same set in a different optimized order can yield a different route ID. It does not prevent duplicate active assignments of overlapping orders under a different sequence.

### AROUTE-05 — Route assignment bypasses rider availability and active identity validation

The cluster endpoint fetches only the DeliveryBoy record, logs `isActive` and availability, and does not reject inactive/unavailable partners or validate the linked User role/status. The web candidate filter is advisory and can be stale or bypassed by a direct API caller. The separate single-order helper checks linked active delivery User and `isActive`; this stronger check is not shared by the cluster route endpoint. Manual `assignRoute` checks whether the driver already has an active route but similarly only logs `isActive` and does not check current availability/linked User status.

### AROUTE-06 — Route and order assignment side effects are not consistent

The cluster endpoint creates the Route and updates each Order but does not update DeliveryBoy `assignedOrders`, `currentLoad`, or `availability` in the reviewed function. Manual route assignment has the same route-first, per-order loop and no driver-load update. By contrast, `assignPackedOrderToDeliveryBoy` updates rider assignment list/load/availability in the same order transaction. These assignment paths can therefore expose different rider-side state after route assignment.

### AROUTE-07 — Manual assignment marks route and orders in transit immediately

`assignRoute` saves route status `ASSIGNED`, then for each order transitions to `ASSIGNED` and separately sets `deliveryStatus: "in_transit"` and `outForDeliveryAt: now`. The cluster endpoint sets `deliveryStatus: "in_transit"` similarly, while route status is already `ASSIGNED`. This creates a source-level mismatch between assigned-to-rider and delivery-in-progress semantics. Runtime consumers of route lifecycle and order UI should be reconciled before treating these fields as synchronized.

### AROUTE-08 — Client route-path field is intentionally ignored

The preview UI sends `routePath`, but `assignComputedCluster` recomputes the selected cluster server-side and uses the server route ordering. This is a useful integrity boundary: the browser cannot choose the persisted stop order through the submitted path. UI messaging says road distance and stop order come from Google Routes.

### AROUTE-09 — Single-order assignment is materially safer but fallback weakens atomicity

`assignPackedOrderToDeliveryBoy` conditionally claims a PACKED order (or ASSIGNED order for an allowed reassignment), transitions through `orderStateService` with the same session, and changes rider load/state in the same transaction. It also returns early for same-rider retries and increments a conflict metric when CAS fails. If Mongo transactions are unsupported, it remembers that in process-local `transactionsSupported` and reruns without a transaction; the conditional order claim still limits duplicate claims, but order/rider counter consistency is no longer transactionally guaranteed. This safety should not be generalized to cluster or persisted-route assignment.

## Concurrency scenarios to verify

| Scenario | Source behavior | Risk / evidence needed |
|---|---|---|
| Two admins assign different clusters to the same rider concurrently | Both can pass `existingActive` read before either route insert | Two active routes can be created; no unique active-driver guard |
| Two requests assign same order set concurrently | Both can pass read checks; route unique digest may reject only identical ordered result | Duplicate key surfaces as 500; alternate order gives different digest |
| Another order mutation happens after eligibility fetch | Route is written before per-order transition | Partial orphan route remains after transition conflict |
| Driver becomes offline/suspended after UI candidate fetch | Cluster endpoint does not revalidate these fields | Assignment can proceed despite stale selection |
| Failure in the middle of order loop | Earlier order changes and route write persist | Partial assignment; no aggregate rollback or route compensation |
| Retry after ambiguous 500 | Route may already exist and/or some orders transitioned | Client may show failure despite partial success; stable route key is not a completed idempotency protocol |

## Source references

- `frontend/src/pages/AdminRoutesPreviewPage.tsx`: fetch preview, UI driver filter, assignment request.
- `backend/src/routes/admin.ts`: admin-protected compute/assign/manual route endpoints.
- `backend/src/controllers/adminController.ts`: preview query, manual route assignment, cluster recompute, route persistence and sequential order mutation.
- `backend/src/controllers/orderAssignmentController.ts`: CAS-backed single-order path and non-transaction fallback.
- `backend/src/models/Route.ts`: unique routeId; non-unique driver/status index; no orderIds membership uniqueness index.

## Limits

This report does not assert actual production index deployment or reproduce races. Route paths, model schema and service code are statically inspected. The `*.json` ignore pattern hides the coverage ledger from ordinary Git status; file is present on disk.
