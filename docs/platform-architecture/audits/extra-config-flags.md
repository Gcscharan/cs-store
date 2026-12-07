# Backend configuration, environment and feature flag audit

Static source inspection only. No environment values were emitted and no production configuration was changed. This is a source-focused configuration sub-audit, not a claim that every operational value is covered.

## Configuration loading and startup validation

- `backend/src/index.ts` imports `./config/env` before loading `.env` again from `backend/.env`. The env module resolves a different relative location (`config/env.ts` resolves `backend/.env`); both target the backend-level file in this checkout. `config/env.ts` calls dotenv at module evaluation and constructs an `ENV` object immediately.
- `config/env.ts` hard-requires Razorpay key ID/secret/webhook secret and both JWT secrets merely by importing the module. `safeRedis.ts` imports `IS_TEST` from this module, so some non-server code paths can acquire these import-time requirements.
- `index.ts` separately validates Mongo, JWT, Cloudinary, Redis, frontend URL, Razorpay and seller GST fields. In production, Mongo, JWT, Cloudinary and configured seller invoice values block startup; Redis/frontend/payment values are inconsistently warnings/recommendations at this stage, while Redis is later enforced by `ensureRedisConnection()`.
- `config/validateEnv.ts` contains a broader declared required set (including email, Google Maps and Bull Board), prefix/length/default checks, but no caller to `validateEnvironment()` was found in `backend/src`. Do not count it as active startup validation without separately confirming build entry/import behavior. It also contains literal comparisons against previously exposed credential strings; the literals are deliberately omitted here. Treat that source file as a credential hygiene issue and rotate/remove any embedded values through the established secret-management process.
- Validation logic is duplicated in `index.ts`, `config/env.ts`, `config/validateEnv.ts`, and feature-specific modules. Defaults and requiredness can therefore vary according to import/startup path.

## Runtime configuration inventory by subsystem

| Subsystem | Observed names/defaults | Consumer and effect | Validation / caveat |
|---|---|---|---|
| Core process | `NODE_ENV` defaults to `development`; `PORT` defaults to 5002; `DEV_LOW_POWER` true disables verbose logs | `index.ts`, `createApp.ts` alter logging, security, dev routes | NODE_ENV is validated in two different implementations; `validateEnv.ts` is not found as invoked |
| Mongo | `MONGODB_URI` required; scripts also accept legacy `MONGO_URI`; optional `MONGODB_DATABASE` | app bootstrap, models, migration/reconcile scripts | Runtime URL scheme checked in startup; scripts differ in aliases and safety mode |
| JWT | `JWT_SECRET`, `JWT_REFRESH_SECRET` required; access expiry defaults `24h`, refresh expiry `7d` | auth controllers, delivery auth, middleware | Startup checks ≥32 chars in inline validator, but secret separation/default checks differ across validators |
| Redis | `REDIS_URL`; development falls back to local Redis URL in redis and queue config | node-redis, independent IORedis queue connection, socket adapter, blacklist/cache | `ensureRedisConnection()` considers Redis mandatory when called; env validator only warns. Other consumers use fail-open/fallback behavior |
| PostgreSQL | `POSTGRES_URL`; pool max 10, idle timeout 30s, connect timeout 5s; SSL only for exact `POSTGRES_SSL=true`, certificate verification on unless explicitly false | `postgres/pool.ts` | Numeric values are converted without bounds checks; required only when pool is first used, not validated uniformly by startup validator |
| Payments | Razorpay key ID/secret/webhook secret; test-only payment-intent defaults; max attempts/expiry are service constants | old finance payment module and new `domains/payments` services/routes | `config/env.ts` import-time required; startup inline recommends in dev and requires in prod. Test-only branches synthesize values |
| Email / SMS / push | `RESEND_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `EMAIL_*`, `FAST2SMS_*`; provider configuration is per service | email adapters, OTP and communication channel routing | `validateEnv.ts` requires Resend + Gmail simultaneously though service-level providers can be optional/fallback; config ownership varies |
| Maps / distance | `GOOGLE_MAPS_API_KEY`, Routes API key variants in distance calculator; warehouse defaults and route tunables | fee service, route clustering, address tools | `deliveryFeeConfig.ts` hardcodes API enabled and reads the Maps key; another `utils/deliveryFeeCalculator.ts` has a separate hardcoded fee/origin/config and uses another distance utility |
| Delivery config | static `DELIVERY_CONFIG` free threshold ₹2,000; min ₹40, max ₹1,000; distance cache on, TTL 60m; Haversine fallback on; weight, peak, express constants; warehouse records | `services/deliveryFeeService.ts`, admin settings/enhanced fee controller | These static values differ from active `utils/deliveryFeeCalculator.ts` fee slabs/cap. Actual caller path determines effective behavior; do not show one “global delivery config” |
| Routing | warehouse default `17.094,80.598`, pincode 521235; speed 30km/h, stop 5m; compute timeout 8s, 2-opt 80; capacity 20–30; max distance 35km; locality 0.5km, cluster radius 3km; debounce 5m | CVRP service, route assignment, cancellation and scheduler | Parsed with `parseInt/parseFloat` at module load; malformed strings can become NaN and no common schema/bounds is visible. Preview overrides some limits |
| Tracking | `TRACKING_KILL_SWITCH_MODE` defaults OFF; numerous TRACKING_P2/P3/P5, projection TTL, sample TTL and rate-limit settings | tracking state machine, ETA, incident/escalation and projection services | Mode validated against `OFF`, `INGEST_ONLY`, `CUSTOMER_READ_ENABLED`; invalid env falls back OFF; Redis value takes precedence and is cached one second |
| Search/vector | `QDRANT_URL` defaults localhost:6333; embedding service URL defaults localhost:8001; translate key optional | Qdrant, embedding, semantic search and translation services | Service availability and route flags require startup/runtime tracing; defaults do not prove active semantic search |
| Media | Cloudinary keys and PostgreSQL media paths | Cloudinary providers and media storage services | Startup inline requires Cloudinary; Postgres env is lazy-required. Two storage implementations coexist |
| Other operations | `PINCODE_STORAGE_PROVIDER` defaults `mongodb`, accepts mongodb/postgres; `AUTO_MIGRATE` false unless exact string `true`; `DRY_RUN` defaults safe unless exact `false`; route/admin scripts also accept `FORCE` | pincode store and manually invoked maintenance scripts | Script env gates are not the same as runtime feature flags; review destructive scripts and explicit opt-in before invocation |
| Alerts | Slack/PagerDuty webhook/key names | queue alert dispatch | Optional; source references only, no secret values included |

## Feature flags and kill switches

### In-memory mobile feature flag API

`routes/featureFlagsApi.ts` is mounted via `createApp.ts`. Public `GET /api/config/feature-flags` returns an in-memory object with socket, payment recovery, realtime tracking, offline queue, KYC, UPI verification and Sentry defaults all set true. Admin-only `PUT /api/admin/feature-flags` mutates only existing boolean keys and stores changes in the module variable. There is no persistence, versioning, environment merge, cross-instance broadcast, expiry, or audit record beyond a log. A restart resets the map and each backend instance may diverge. Unknown keys and non-booleans are silently ignored.

These values are mobile/client hints, not proven enforcement switches. Several do not match server enforcement:

- `paymentRecovery=true` in the public map contrasts with server `PAYMENT_AUTO_RECOVERY_ENABLED`, whose absent value means disabled. Recovery execute and suggestion controllers read the environment directly.
- `realtimeTracking=true` contrasts with server tracking kill switch env default `OFF`; customer reads require `CUSTOMER_READ_ENABLED` in Redis/env mode.
- `socketEnabled`, `offlineQueue`, `kycEnabled`, `upiVerificationRequired`, and `sentryEnabled` are returned but no complete set of consumers was found in this focused trace. Do not assume they change server behavior.

### Server environment gates

- `PAYMENT_AUTO_RECOVERY_ENABLED` is checked case-insensitively by recovery suggestion and execution controllers; default false. Execution is additionally gated by role and operation guards. A response carries a literal flag-version label, not a dynamic config revision.
- `NOTIFICATION_ORCHESTRATOR_ENABLED` requires exact lowercase `true` in order and delivery status paths and in the orchestrator itself. It suppresses direct-push paths while orchestrated processing is expected. No centralized validated flag registry was found.
- `SOCKET_REDIS_ADAPTER_ENABLED`: exact `false` disables, exact `true` enables, otherwise defaults enabled outside tests. Setup failure logs and falls back to single-process Socket.IO; multi-instance fanout is then not available.
- `TRACKING_KILL_SWITCH_MODE`: Redis-backed runtime mode supersedes env default; allowed modes are OFF / INGEST_ONLY / CUSTOMER_READ_ENABLED. Read failures fall back to env (invalid -> OFF). A one-second local cache can temporarily preserve prior value.

## Material configuration conflicts and risks

1. **Multiple required-variable authorities.** `validateEnv.ts` declares email, maps, queue secret etc. mandatory but its validator was not found called. `config/env.ts` immediately requires auth/payment fields; inline startup treats various service fields differently. This makes “required env” documentation unreliable.
2. **Configuration vs business helper split.** Static delivery config is not a single source of truth: there are at least two delivery-fee implementations with different minimum/cap/slabs/cache/warehouse settings. Admin settings can expose one set while order creation uses another.
3. **Client flags are process-local and can lie about enforcement.** The feature flag endpoint's defaults do not align with server gates and changes are lost on restart and not distributed across instances.
4. **Boolean parsing is inconsistent.** Some gates require exact `true`; socket flag treats `false`/`true` exactly then uses environment-based default; other modules use lowercase normalization. Deployment value casing changes behavior.
5. **Numeric parsing lacks shared safety.** Route and Postgres pool settings are parsed or `Number()` converted without a common finite/range validation. Invalid values can poison distance/route/capacity calculations or pool initialization.
6. **Production logging/config hygiene.** Startup logs presence rather than value for secrets in relevant sections, but other legacy auth logs dump flag state and there are embedded comparisons against exposed credentials in `validateEnv.ts`. Do not copy secrets to docs.
7. **Config existence is not activation.** Jobs/services/routes may be gated by separate `createApp` queue toggles, startup imports and environment values. A variable in `process.env` search is not enough to assert the consumer runs.

## Reviewed-file ledger

Focused files reviewed: `backend/src/config/{env.ts,validateEnv.ts,redis.ts,queueRedis.ts,socketRedisAdapter.ts,razorpay.ts,deliveryFeeConfig.ts,serviceablePincodes.ts}`, `backend/src/index.ts`, `backend/src/createApp.ts`, `backend/src/routes/featureFlagsApi.ts`, `backend/src/postgres/pool.ts`, `backend/src/services/{cvrpRouteAssignmentService.ts,routeAutoScheduler.ts,pincodeStore.ts,deliveryFeeService.ts}`, `backend/src/domains/{tracking/services/trackingKillSwitch.ts,communication/services/notificationOrchestrator.ts,payments/controllers/paymentRecoveryExecute.controller.ts,payments/controllers/paymentRecoverySuggestion.controller.ts,operations/services/orderBuilder.ts}`, plus targeted `rg` searches of backend TypeScript consumers.

## Unresolved verification

- Verify whether `validateEnv.ts` is invoked outside the searched source tree (build/start scripts, deployment entrypoint, worker entrypoint).
- Reconcile and document exact active delivery fee service/controller/order-builder route paths and which admin “settings” are descriptive versus authoritative.
- Establish a validated centralized schema for numeric/boolean environment values and deploy-time documentation; no code change made in this audit.
- Trace every tracking tunable to its exact unit/default/boundary and each `enableQueues` derivation to its queue/worker consumer.
- Confirm runtime behavior across multiple backend instances for in-memory feature flags and Redis kill switches.
