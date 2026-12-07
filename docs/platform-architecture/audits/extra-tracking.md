# Tracking, ETA, privacy, incidents and escalation audit

Static source inspection only. Runtime stream transport, Redis behavior, Maps provider, multi-instance behavior and actual alert delivery were not exercised. Line numbers refer to the audited checkout. The companion `extra-tracking-coverage.json` records reviewed paths and unresolved activation details.

## End-to-end ingest and projection

### Current delivery app live-location path

The delivery app reports GPS through the existing `/api/delivery/location` endpoint into `deliveryOrderController.updateLocation` and `liveLocationStore` (described in the primary delivery audit). The API server’s `index.ts` listener receives `liveLocationEvents` and emits immediate Socket.IO events to `admin_room` and to customer order rooms. This is a direct process-local event path: it does not publish the Phase 1 versioned sample stream in `domains/tracking/stream/trackingEventStream.ts`.

For customer fanout, `index.ts` reads the current order and filters terminal order states, then calls `calculateETA` if both destination coordinates are truthy. It emits event `delivery_location_updated` to room `order:<orderId>`, using `buildCustomerLocationPayload`. That helper rounds latitude/longitude to 0.001 degrees (~111m) and includes heading, speed, ETA minutes, distance remaining and timestamp. The admin event `driver:location:update` gets exact rider coordinates. The realtime customer fanout does not use the projection worker’s `computeMarker` privacy transform. Mobile consumer contract is documented in `apps/customer-app/src/services/socketClient.ts`; the fanout helper and contract test are `domains/tracking/customerLocationFanout.ts` and its test.

The socket connection middleware in `index.ts` allows a connection through when no token is provided or auth lookup fails; it only sets `socket.data.userId/role` when token verification + Mongo `User.findById` succeeds. The customer tracking subscribe handler separately verifies authenticated user ownership before joining the order room, which is the key access guard. Public access to precise rider updates should therefore be reviewed at the subscription and room lifecycle boundary; source does not show an automatic leave on ownership change, only explicit unsubscribe/disconnect.

### Separate Phase 1 projection pipeline

`POST /api/internal/tracking/location` is mounted by `createApp.ts` at `/api/internal/tracking`; it requires `authenticateToken`, delivery role, and 120 requests/minute middleware. It gates on kill-switch mode, validates schema version 1, matches rider ID to authenticated user, validates timestamp skew (10 minutes), coordinates, sequence, accuracy and speed, then checks that the rider still owns the order (including legacy DeliveryBoy reference). GPS accuracy must be ≤500m. It applies the Kalman filter, a second per-rider Redis rate limiter (default 120/min), and sequence dedupe. Successful samples are published with server receive time to `tracking.location.samples.v1` when the Kafka driver is selected; publish failure returns 500 and does not advance last sequence. After publishing it advances sequence, updates process-local speed validation cache and runs geofence checks asynchronously.

The stream driver defaults to in-memory whenever `TRACKING_STREAM_DRIVER` is blank, `memory`, or test; unknown values silently fall back to memory. Memory transport is a Node `EventEmitter` singleton on `globalThis`, not cross-process or durable. Kafka mode uses a rider key, configured brokers/group/topic, `fromBeginning:false`, and `autoCommit:true`; invalid JSON is sent to a DLQ topic. A standalone worker entrypoint (`backend/src/workers/trackingProjectionWorker.ts`) connects to DB and subscribes, but its start is not imported by the main `backend/src/index.ts` path in the inspected startup. **If API and standalone worker run as separate processes while default in-memory mode is selected, they cannot exchange messages; Kafka configuration is needed for a cross-process projection.** No deployment process/config setting proving Kafka worker activation was found in this scope.

The worker validates samples again, sends invalid messages to DLQ, serializes processing per rider within the worker process, gates `OFF`, dedupes sequence by `(rider,order)`, computes freshness, movement, smoothing, semantic checkpoints, privacy marker, ETA and SLA risk, then writes Redis projection and last sequence. Redis projection write and last-sequence failures are swallowed. The projection TTL defaults to one hour and is clamped to 60 seconds–24 hours. If Redis writes fail, worker still increments processed metrics/logs success; replay/durability then depends on Kafka commit behavior, and current Kafka consumer uses auto-commit.

There is also `trackingHotStore.ts` with per-order latest samples and last sequences, but this store is not the one written by the main HTTP `updateLocation` path; internal tracking route uses it only for last sequence operations. The phase projection writes `trackingProjectionStore.ts`. Do not conflate these stores with delivery's process-local `liveLocationStore`.

## Projection algorithms and internal-only enrichments

- Phase 1 movement compares raw new point to prior raw projection; threshold default 15m, configurable and clamped 1–500m. First sample uses speed ≥1m/s for MOVING, <1 for STATIONARY, or UNKNOWN.
- Freshness defaults: LIVE ≤60s, STALE ≤5m, otherwise OFFLINE. Invalid timestamp is OFFLINE. Projection reads recompute freshness at read time.
- Phase 2 smoothing classifies accuracy ≤15m HIGH, ≤40m MEDIUM, otherwise LOW. Alpha is 0.75 at ≤10m; 0.55 ≤25m; 0.35 ≤60m; otherwise 0.2. Speed limit defaults 55m/s (clamp 5–120); stationary threshold 12m; low-confidence suppression defaults true. Rejected point keeps previous smoothed coordinates as fallback, but worker still writes a projection using fallback.
- Semantic state derives AT_PICKUP, PICKED_UP, IN_TRANSIT, NEAR_DESTINATION or DELIVERED_CANDIDATE from order lifecycle, GPS, destination, stationary dwell. Near radius defaults 200m (clamp 25–5000), delivered candidate 60m (bounded to near radius), stationary dwell 45s (clamp 5s–30m). Checkpoint progression PICKED_UP→ON_THE_WAY→NEARBY→DELIVERED is monotonic. Code comment says pickup geofence coordinates are absent; default before known pickup is conservative AT_PICKUP.
- Privacy marker radius is `clamp(accuracy ×1.5 ×(nearDestination?2:1), min 25m, max 180m)` by default. Offset angle/distance are a deterministic hash of order ID; coordinates are quantized to 5 decimals. This transformed marker is stored in projection but not returned by the customer GET endpoint or used by immediate socket fanout.
- Phase 3 projection ETA uses Haversine remaining distance and EWMA speed. Defaults: recompute if moved ≥40m, route deviation ≥250m, idle ≥5m, or ETA age ≥60s; speed bounds 1.2–30m/s; alpha 0.35; default speed 6m/s; P90 buffer 25%/45%/80% for high/medium/low confidence, minimum 120s, and low confidence adds 240s. SLA risk defaults idle 6m and long distance 1,500m. ETA beyond promised window is HIGH; idle risk MEDIUM; low-confidence-long-distance and stale/offline are LOW. Previous risk rank/reasons are merged monotonically, so this projection does not visibly downgrade an existing risk level.

## Customer tracking read, kill switches and ETA variants

`GET /api/orders/:id/tracking` requires JWT and order ownership. It returns `HIDDEN` unless mode is `CUSTOMER_READ_ENABLED`; if no projection, returns `OFFLINE`; otherwise it returns only tracking state, updated time and freshness. It does not return rider coordinate or ETA fields. Live customer coordinates arrive through the separate socket event described above. This creates split semantics: REST projection can be hidden/offline while the push fanout still sends live updates unless its subscription or producer is otherwise disabled.

Kill-switch modes are `OFF`, `INGEST_ONLY`, `CUSTOMER_READ_ENABLED`; Redis key `tracking:killswitch:mode`, local cache TTL 1 second (zero in test), env fallback `TRACKING_KILL_SWITCH_MODE`, default `OFF`. Redis read failure falls back to env. `OFF` rejects HTTP ingest and causes projection worker to drop samples; `INGEST_ONLY` accepts ingestion and allows worker projection but hides REST customer tracking; `CUSTOMER_READ_ENABLED` enables REST. Immediate Socket.IO fanout in `index.ts` does not check kill-switch mode, so source indicates customer realtime can continue in `INGEST_ONLY` and potentially `OFF` for updates entering the separate legacy delivery live-store path. Admin can toggle via audited ops route.

There are two ETA implementations:

1. `domains/tracking/services/etaCalculator.ts`, used by immediate socket fanout, calls Google Directions with traffic (`best_guess`) when a Maps key is set. P50 uses traffic duration; P90 = floor(duration×1.25); ETA rounded up to whole minutes; cache key is only orderId with 60s TTL. Cache key excludes rider and destination coordinates, so reassignment/address change may reuse stale value for up to a minute. Fallback uses Haversine×1.3, average 25km/h, 20% buffer, then P90 another 25%. Accuracy confidence: ≤50m high, ≤200m medium, otherwise low; absent/zero accuracy low.
2. Phase 3 worker ETA uses its own EWMA/Haversine logic, stores p50/p90 in Redis, and is described as internal/ops-only. It does not call Google.

Socket fanout checks coordinates using JavaScript truthiness; valid zero coordinate is treated as missing. Google ETA Redis calls can fail before/after provider fallback because cache operations are not wrapped in catch at helper level; the index handler catches calculation failure and emits ETA zeros.

## Incidents, on-call and learning

Incident detection (`phase5/incidents/detect.ts`) detects order stale tracking (default 120s, min 30s), ETA P90 drift past promised end + default 5m tolerance, high SLA risk, rider offline (default 3m), GPS anomaly (accuracy default ≥300m and LOW movement confidence), global kill switch not customer-enabled, stream lag default ≥90s, projection consumer backlog, and hot-store error delta threshold. Definitions and severities live in taxonomy/playbooks.

Detection is initiated by admin `POST /api/admin/tracking/incidents/run-detection`, not a proven periodic scheduler. It checks at most 300 recently updated active orders, plus global detections; detection can miss older active orders outside that recent limit. Incidents are idempotently keyed by type/scope/entity and stored in Redis (global index max 2,000 IDs, individual records have no TTL in inspected store). The upsert/read-index/write-index sequence is not atomic; concurrent detectors can race on index maintenance. Admin list/get/ack/close actions use `OPS_VIEWER`/`OPS_ADMIN` role lookup from Redis, with audit on mutations. Ops role defaults to viewer if Redis contains no admin role entry.

Escalation policies and on-call schedules are stored in Redis. `POST /api/admin/tracking/escalations/run` is manually invoked by an ops admin. Runner scans up to 500 OPEN incidents and policy/schedule limits 200; checks age-based steps; dedupes by incident/policy/step for seven days and sets policy suppression TTL. **The reviewed runner records an “escalated” timeline entry and returns an EMITTED decision/counters, but does not call email, push, SMS, pager, webhook, or another delivery provider. “Emitted” is bookkeeping, not evidence of an actual alert.** Policy `target` resolves to a user field for on-call target types but no outbound delivery occurs here. It selects `OPS_MANAGER` with no user.

Phase 6 timeline, policies, schedules and SLO snapshots use Redis keys. Notes dedupe by derived note ID, but timeline is read-modify-write JSON arrays and may lose concurrent updates. Phase 7 learning store/generator are recommendation-only, computes ETA average error, closed incident false-positive ratio and escalation fatigue; caller activation was not found in inspected paths. Admin learning routes expose recorded insights, but no production tuning side effect was found.

## State / integration map

`Delivery partner app GPS → POST /api/delivery/location → process-local liveLocationStore → liveLocationEvents → index.ts Socket.IO admin + customer fanout → Google/fallback ETA → delivery_location_updated`

Separate path:

`Delivery/system tracking client → POST /api/internal/tracking/location → ownership + validation + Kalman + rate/dedupe → Kafka or memory stream → standalone projection worker → Redis phase-1/2/3 projection → admin tracking APIs and GET /api/orders/:id/tracking`

`Admin run-detection → Redis incident records → admin ACK/close/timeline → Admin run-escalation → Redis decisions/timeline (no external notification evidence)`

## Main findings / follow-up

1. Determine whether production config connects the internal HTTP producer and standalone projection worker through Kafka; default memory is process-local and main API does not start worker.
2. Confirm kill switch is intended to gate all customer channels; immediate Socket.IO producer does not consult it.
3. Decide whether customer socket should use the Phase 2 privacy marker; current 0.001 rounding is materially coarser than stored marker contract (roughly 111m grid versus bounded jitter radius).
4. Check socket room cleanup/reassignment and customer payload authorization under route ownership changes.
5. Establish whether “EMITTED” means an actual alert; no delivery adapter is called by escalation runner.
6. Add/verify scheduled incident detection, escalation and Phase 7 learning execution; source shows admin-triggered endpoints and an unused offline runner in reviewed paths.
7. Reconcile duplicate ingest paths (delivery live store vs internal tracking stream), their independent sequence/rate limits, persistence and status gates.
8. Define projection TTL and stale semantics, and handle silent Redis write failures/auto-commit replay gap.
9. Validate ETA cache invalidation on rider reassignment/address change; cache key only order ID.
10. Verify customer REST ownership and projection data model when payment/delivery terminal states race with live fanout.
