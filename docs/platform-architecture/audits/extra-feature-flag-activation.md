# Feature-flag and activation crosswalk

Static source review only. This report reconciles flag definitions with route/startup consumers found in the web, mobile, and backend source trees. It does not inspect deployed environment values or test live changes. Secret/config values are omitted.

## Summary

The repository has several unrelated control mechanisms called “feature flags”: app-construction options, process environment gates, a Redis-backed tracking mode, a process-local API flag map, and a Vite UI-only toggle. They are not one central registry. Activation confidence and semantics differ by subsystem.

The mobile `FeatureFlags` singleton is defined and fetches `/api/config/feature-flags`, but no production import or call to `init`, `refresh`, or `get` was found outside its own file. Therefore, those flags do not currently gate observed mobile features. The API’s flag map is in process memory and its updates are not persisted or broadcast between backend replicas. The web refunds setting only controls presentation.

## Activation crosswalk

| Control | Definition/default | Consumer and activation | Limits / finding |
|---|---|---|---|
| `createApp` `enableQueues` | Defaults `true`; production `backend/src/app.ts` passes `true`. | In `createApp.ts`, gates a grouped set of voice, correction, queue-admin, metrics, experiment, and semantic search route mounts; also affects `/health` details when combined with `enableRedis`. | This is route mounting, not a general business flag. One `try/catch` wraps requires and mounts, so a single import error skips the group. |
| `enableAuth` | Defaults `true`; `app.ts` passes `true`. | Gates OAuth initialization, Passport initialization, and `/api/auth` route mounting. | Other route modules are still mounted and retain their own auth middleware when this option is false; it does not globally disable auth. |
| `enableSentry` | Defaults `true`; `app.ts` passes `true`; initialization/middleware skipped in tests. | Gates Sentry initialization, request/tracing middleware and error middleware. | No dynamic change mechanism; app reconstruction/restart required. |
| `enableRedis` | Defaults `true`; `app.ts` passes `true`. | Used with `enableQueues` only to select detailed queue `/health` output. | It does not disable Redis clients, caches, socket adapter, or Redis-dependent services. |
| `enableExternalAPIs` | Defaults `true`; `app.ts` passes `true`. | No production consumer found in `backend/src`; only typed in `AppConfig` and destructured. | Setting false has no observed effect on external API routes/provider calls. |
| API `/api/config/feature-flags` | `backend/src/routes/featureFlagsApi.ts` hardcodes seven booleans true. GET is public. PUT is authenticated/admin-only. | Router is mounted at `/api` root from `createApp.ts`. Admin PUT changes only the local module variable. | Process-local, reset on restart, not shared across replicas, not backed by Redis/DB despite comment. No server business consumer of these keys was found. |
| Mobile `FeatureFlags` singleton | Same seven keys default true; cache TTL 5 minutes; fetch timeout 5 seconds; cached in AsyncStorage. | Fetches the public config endpoint when `refresh()` is invoked. | No production imports/call sites outside `apps/customer-app/src/config/featureFlags.ts` were found. It therefore does not presently gate socket, payment recovery, tracking, offline queue, KYC, UPI verification, or Sentry. |
| `VITE_REFUNDS_UI_ENABLED` | Web helper defaults true; accepts common boolean spellings. | `frontend/src/pages/OrderDetailsPage.tsx` calls `isRefundsUiEnabled()` once via `useMemo`; this gates refund UI visibility. | Presentation-only; it does not guard backend refund APIs or payment execution. Build-time Vite env requires rebuilding the web app to change. |
| `PAYMENTS_CREATE_INTENT_RAZORPAY_ENABLED` | Defaults true in `domains/payments/config/killSwitches.ts`. | `paymentIntents.controller.createPaymentIntent` checks it before invoking service. When disabled, an existing intent matching supplied idempotency key may still be returned; new creation returns 503. | Runtime process env; a restart/deployment change is needed. Does not disable legacy payment/UPI paths. |
| `PAYMENT_AUTO_RECOVERY_ENABLED` | Strict `process.env === "true"` checks; absent defaults off. | Recovery suggestion uses it to label recommended action; execute controller blocks unless true. | `PAYMENT_RECOVERY_EXECUTION_ENABLED` is a second required execution gate; default true. Both must be enabled for mutation. String parsing is stricter than shared `envBool`. |
| `PAYMENT_RECOVERY_EXECUTION_ENABLED` | `envBool`, default true. | `isRecoveryExecutionEnabled()` is checked by recovery execute controller after the `PAYMENT_AUTO_RECOVERY_ENABLED` strict gate. | Disabling blocks execute but not suggestion calculation. No central flag inventory or dynamic reload found. |
| `REFUND_EXECUTION_ENABLED` | `envBool`, default true. | Internal refund request and execute controllers reject when disabled; `refundService` only auto-executes a newly created REQUESTED refund when enabled. | Read-only history remains available. With flag off, request can be recorded without gateway execution; behavior depends on endpoint. Legacy refund routes may not use the same gate. |
| `PAYMENTS_LEGACY_ROUTES_BLOCKED` | Helper exists, default false. | `isLegacyPaymentsRoutesBlocked()` is not called anywhere in production source. | Ineffective control: no route is observed to be blocked by this setting. |
| `NOTIFICATION_ORCHESTRATOR_ENABLED` | Strict lowercase string equality to `"true"`; default off. | Orchestrator is initialized from `backend/src/index.ts` in non-test startup and subscribes; `handleEvent` checks the env gate per event. Order/delivery transition code also branches to avoid direct notification paths when true. | Changing env without restart changes event handling but not consumer subscription. The process-local/duplicate legacy notification writer setup is separate. Direct and orchestrated paths differ. |
| `TRACKING_KILL_SWITCH_MODE` | Redis key overrides env fallback; env default `OFF`; 1-second process cache (zero in tests). | Admin tracking route can set one of `OFF`, `INGEST_ONLY`, `CUSTOMER_READ_ENABLED`; order tracking API returns HIDDEN unless `CUSTOMER_READ_ENABLED`; projection worker drops input only in `OFF`. | `OFF` does not stop rider location ingest/hot-store writes. `INGEST_ONLY` and `CUSTOMER_READ_ENABLED` both permit projection; latter additionally exposes customer read. Redis error falls back to env. Redis-backed dynamic control is the exception among reviewed controls. |
| `SOCKET_REDIS_ADAPTER_ENABLED` | Explicit `true`/`false`; default true except tests. | `attachSocketRedisAdapter(io)` is invoked during non-test backend startup. | Disables cross-instance Socket.IO fanout only; local single-instance sockets remain. Setup failure logs and falls back to local mode. |
| `NODE_ENV` mount guards | `app.ts` sets production; tests/dev differ. | Controls dev notification routes, debug DB routes, Sentry, queue health, and startup workers. | These are environment guards, not per-feature rollout flags. Debug routes are not mounted in production. |

## Source locations

- App options and route gates: `backend/src/createApp.ts:14-29,31-33,91-99,123-129,235-260,318-325`; production option values: `backend/src/app.ts:14-22`.
- Server flag endpoint and in-memory storage: `backend/src/routes/featureFlagsApi.ts:21-70`.
- Mobile singleton: `apps/customer-app/src/config/featureFlags.ts:16-120`; no other imports/call sites were found with a source-wide `rg` search.
- Web presentation flag: `frontend/src/config/featureFlags.ts:1-12`, consumed by `frontend/src/pages/OrderDetailsPage.tsx:10,155`.
- Payment switches: `backend/src/domains/payments/config/killSwitches.ts:1-30`; controller consumers in `paymentIntents.controller.ts`, `paymentRecoveryExecute.controller.ts`, `internalRefunds.controller.ts`, plus `refundService.ts`.
- Tracking mode: `backend/src/domains/tracking/services/trackingKillSwitch.ts:4-75`, customer read gate in `backend/src/routes/orders.ts:53+`, projection-worker gate in `backend/src/domains/tracking/workers/trackingProjectionWorker.ts:45-58`, admin setter in `backend/src/routes/adminTracking.ts:590-650`.
- Notification orchestration: `backend/src/domains/communication/services/notificationOrchestrator.ts:50-52,421-424,498-511`; initialized in `backend/src/index.ts:750+`.
- Socket adapter: `backend/src/config/socketRedisAdapter.ts:28-40`, bootstrap in `backend/src/index.ts`.

## Unresolved / verification items

1. Confirm deployed environment values and startup order without exposing secrets; repository env files are not treated as authoritative runtime configuration.
2. Decide whether API/mobile feature flags are intended to be central controls. If so, wire mobile initialization and consumers, then replace process-local API storage with shared persistence and define replica consistency.
3. Clarify whether recovery execution intentionally requires both payment recovery flags; remove or document the unused legacy-route block setting.
4. Clarify tracking `OFF` semantics: current source stops projection, not ingestion/hot storage. Confirm that is the intended incident control.
5. Trace every legacy payment/refund path and align kill-switch scope. This report only states which guards were observed in the new payment controllers/service.
6. Verify web and backend refund visibility/authorization separately; the Vite setting only hides UI.
7. No live toggle, route, provider, or multi-replica test was performed.
