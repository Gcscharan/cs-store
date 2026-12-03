# Backend API Contract Boundary

The Express backend owns the contracts consumed by web and mobile. Client repositories may contain transport adapters and UI-facing types, but the backend remains the source of truth for endpoint behavior, authorization, payment/order transitions, and socket event semantics.

## REST

- Runtime OpenAPI document: `GET /openapi.json`.
- Generator: `backend/src/config/autoOpenApi.ts`.
- Route registration: `backend/src/createApp.ts`.
- Health checks: `GET /health` and `GET /api/health`.
- Current draft baseline: `backend/contracts/openapi-v0.0.0.json` (269 paths, 301 operations; development-only `/api/debug/*` and `/api/dev/*` routes excluded; Express path parameters are normalized to OpenAPI templates).

Capture a new versioned baseline from a running backend with `OPENAPI_SNAPSHOT_VERSION=1.0.0 npm run contract:capture:openapi`, then check it with `OPENAPI_URL=https://<backend>/openapi.json npm run contract:check:openapi`. The checker compares path operations and their full OpenAPI definitions, including declared response schemas when present. The runtime generator currently supplies generic status placeholders only.

Read-only JSON response checks for health, product listing, and categories are defined in `backend/contracts/responses-v1.json`; run them with `CONTRACT_BASE_URL=https://<backend> npm run contract:check:responses`. For the full release check against one staging backend, run `OPENAPI_URL="$BASE_URL/openapi.json" CONTRACT_BASE_URL="$BASE_URL" npm run contract:check`. These schemas are client-critical initial coverage, not an exhaustive API contract. Add checks for auth, cart, order/tracking, and payment response flows before claiming broad response compatibility.

## Socket.IO

Socket.IO is hosted with the backend HTTP server in `backend/src/index.ts`. Event emission and room ownership are distributed across backend services/controllers; clients subscribe through their own adapters. Initial source locations include:

- `backend/src/services/socketService.ts`
- `backend/src/domains/orders/services/orderEventBroadcaster.ts`
- `backend/src/domains/delivery/services/deliverySocketEmitter.ts`
- `backend/src/domains/communication/services/socketEmitter.ts`
- `backend/src/domains/products/services/productSocketEmitter.ts`
- `backend/src/services/lowStockSocketService.ts`

Observed client-facing event families include order status/assignment/cancellation, delivery location/status, payment status, product changes, OTP verification, and notifications. Names include both colon-delimited and legacy underscore forms. Do not rename or remove events during repository separation without checking both clients and backend emitters.

The source-derived event inventory is in `backend/contracts/socket-events.md`; regenerate it with `npm run contract:inventory:socket` after reviewing changes. The `contract:check:socket` command compares event names, producer locations, room/payload evidence, and client listeners against the reviewed `socket-event-contract-v1.json` baseline. Payloads passed as untyped values and released-client compatibility still require explicit contract types and release policy.

The initial source scan flags review items: web and mobile listen for `order:location:update`, while the backend emits `delivery_location_updated`; web listens for `order:statusUpdate`, while backend source emits the colon-delimited `order:status:update`; and some legacy/mobile listeners have no matching literal producer in the current scan. These are reported for investigation; this migration does not rename them.

## Compatibility requirement

Repository separation does not change deployed URLs, auth/token behavior, CORS policy, REST schemas, or Socket.IO event names. Validate critical customer, admin, delivery, checkout, and notification flows against the backend after each client is isolated.
