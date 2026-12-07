# Delivery automation, scheduling and route assignment audit

**Method:** static TypeScript source tracing; no worker/server/database runtime calls. This report focuses on route scheduling, automatic candidate assignment and batch assignment activation.

## Activation and caller map

| Component | Source entry | Active caller found? | Behavior |
|---|---|---:|---|
| Debounced route recompute | `backend/src/services/routeAutoScheduler.ts` | No production scheduler call found | Exported functions only; default debounce 300,000ms. Admin route overview dynamically imports only `getNextScheduledRecompute()` to display a timestamp. |
| Per-order candidate auto-assignment | `backend/src/domains/delivery/services/autoAssignmentRunner.ts` | Import in `backend/src/routes/admin.ts`, but no invocation found | `enqueueAutoAssignment()` is exported; the router import is unused in the inspected source. No queue/job or order-packed caller was found. |
| Route-based batch assignment | `backend/src/services/routeAssignmentService.ts` | No production caller found | Singleton export exists but no imports outside its own file were found. It groups pending PACKED orders, calls legacy `computeRoutes`, selects riders, then assigns orders individually. |
| Admin preview and cluster assignment | `backend/src/routes/admin.ts` → admin controller | Yes, explicit admin API routes | `/routes/compute` is admin authenticated/authorized and uses preview-only computation; `/routes/assign` accepts a chosen cluster then recomputes and persists; `/routes/:routeId/assign` is another manual assignment path. |
| Admin pack action | `backend/src/routes/admin.ts` | Yes | Transitions order to PACKED; no invocation of imported `enqueueAutoAssignment` and no route scheduler trigger appears in the handler. |

The import of `enqueueAutoAssignment` without a call is a strong dead/unwired signal. A test mocks the import, but that does not make the runner live. `scheduleRouteRecompute()` likewise has no call site in non-test source. Therefore file existence and the display of a “next scheduled recompute” do not establish production automation.

## Per-order auto-assignment runner (currently unwired)

1. Load order by ID; return if missing, not PACKED (case-normalized), or already has `deliveryBoyId`.
2. Ask `autoAssignmentService.rankCandidatesForOrder()` for a ranked list.
3. If no candidates, retry with in-process `setTimeout` after 30 seconds, at most 3 attempts total; otherwise return.
4. Try candidates in score order through `assignPackedOrderToDeliveryBoy()`.
5. A 409, 400, 403, or 404 moves to the next candidate. Other errors stop the candidate loop. After exhausted candidates or a non-client error, schedule another delayed attempt if attempts remain.

Candidate filtering requires an active `DeliveryBoy`, populated user role `delivery`, user status `active`, finite current coordinates and coordinates with neither axis equal to zero. It does not filter on `availability`, online state, vehicle type, assigned pincode, explicit max load/capacity or active route. Candidate distance is straight-line Haversine with R=6371km. Score (ascending) is `distanceKm×0.6 + activeOrderCount×1.5 + rejectionsToday×2 + 3 if last assigned <10m ago`; `activeOrderCount` uses assignedOrders length or currentLoad. The zero-axis rejection conflicts with other backend coordinate validation where zero is permitted.

Retries are in-memory timers only: restart loses them; there is no persistent queue, durable retry record, backoff, dedupe key, or per-order in-flight lock. Parallel invocations can rank the same order; `assignPackedOrderToDeliveryBoy()` performs the final conditional order claim and reports conflict, which is the main race guard for this path. Retry callback catches and discards the final error.

## Debounced route recompute (currently unwired)

If called, `scheduleRouteRecompute(reason)` coalesces calls inside a process-local boolean/timer and waits `ROUTE_RECOMPUTE_DEBOUNCE_MS` (default 5 minutes). On timer it invokes `computeAndPersistRoutes()`. That function:

- Reads orders referenced by persisted routes in ASSIGNED or IN_PROGRESS and excludes those IDs.
- Selects all PACKED/packed orders; unlike `routeAssignmentService`, it does not filter `deliveryBoyId` in the query.
- Skips missing coordinate fields, but converts the rest with `Number()` and does not itself enforce finite/India bounds.
- Runs legacy `cvrpRouteAssignmentService.computeRoutes()` with vehicle AUTO.
- Creates route documents in CREATED status.
- Deletes **all** persisted routes with status CREATED, then inserts the new route docs.

There is no transaction, distributed/DB lock, route version, route ownership, or check that a CREATED route was concurrently being selected/assigned before deletion. Debounce is process-local, so multiple application replicas can recompute concurrently. A computation with no eligible/input orders returns success with zero routes before the delete step, leaving stale CREATED routes in place. The timer logs result counts; `lastComputedAt` is updated even when the returned result has `success:false` (the computation catches its own errors and returns a failure object instead of throwing). `getNextScheduledRecompute()` approximates due time as now + full debounce, not the timer’s actual due timestamp.

`forceRecomputeNow()` cancels that process's pending timer then calls the same recompute function; no active non-test caller was found.

## Route-based batch assignment service (currently unwired)

`assignPendingOrders()` attempts to start one Mongo session/transaction; on unsupported transaction startup it proceeds without the outer transaction. It fetches PACKED/packed orders with absent/null `deliveryBoyId`, converts coordinates, runs legacy `computeRoutes()`, then selects a rider by route size and pincode. Default `ROUTE_CAPACITY_MIN` is 20: routes >=20 prefer car/auto/scooter; smaller routes select bikes. Auto route rider selection tries assigned pincode then lowest-load vehicle; bike uses least-load/fallback Mongo query. The helper paths do not consistently filter user active status or rider availability.

Although a session is passed into lookup helpers, `assignOrdersToDeliveryBoy()` calls `assignPackedOrderToDeliveryBoy()` without forwarding that session. Each order therefore uses its own assignment session/transaction when possible, outside the batch's outer transaction. The service can return partial success across routes and does not create persisted `Route` records. After assigning each rider batch, it calls `deliveryPartnerLoadService.incrementLoad()` with a DeliveryBoy document ID; that helper looks up `DeliveryBoy.userId`, while `assignPackedOrderToDeliveryBoy()` already increments `currentLoad` by DeliveryBoy `_id`. The extra compatibility update is likely a no-op due to identifier mismatch; confirm with data/runtime before treating it as load accounting.

## Active manual route paths and consistency boundaries

- `/api/admin/routes/compute` requires JWT and admin role; controller accepts only preview mode. It excludes active-route orders and returns clusters without persistence.
- `/api/admin/routes/assign` requires JWT/admin, validates selected IDs/status/address, recomputes selected cluster server-side, derives stable route ID from SHA1 of joined order IDs, creates an ASSIGNED route, then transitions orders one-by-one and writes assignment fields separately. The inspected sequence has no Mongo transaction; failures can leave route plus partially transitioned orders. Existing active-route and unassigned-order checks are separate reads and can race concurrent admins. It checks active route for the selected rider but helper comment states admin may assign any rider; status/availability/load eligibility is not enforced there.
- `/api/admin/routes/:routeId/assign` is a separate manual route assignment controller path. It must not be conflated with preview-cluster assignment or the unwired batch service.
- `/api/admin/orders/:id/pack` performs only order state transition; despite the router import, no auto-assignment enqueue is called.

## Concurrency and retry summary

| Path | Claim / transaction evidence | Retry |
|---|---|---|
| `assignPackedOrderToDeliveryBoy` (per-order runner) | Conditional order claim and transaction when Mongo supports it; explicit idempotent same-rider retry and 409 for different existing rider | Runner retries up to 3 times, 30s fixed interval, in-memory only |
| Route auto scheduler | No lock/transaction around route recompute or delete/insert; per-process debounce only | Debounce after trigger; errors logged, no automatic retry |
| Batch `assignPendingOrders` | Tries outer transaction but actual per-order assignment does not receive it; partial outcomes possible | No explicit retry loop |
| Admin cluster assignment | Multiple standalone reads/writes; route is created before per-order transitions | Request caller must retry manually; deterministic route ID can conflict on repeat |

## Source ledger

Detailed source paths and reviewed line spans are in `extra-delivery-automation-coverage.json`. Static findings should be verified against deployed flags, process bootstrap, API logs and Mongo transaction topology before changing runtime behavior.
