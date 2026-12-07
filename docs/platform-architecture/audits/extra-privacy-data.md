# Privacy and PII data-flow audit

Static source inspection only. This review follows personal data, account deletion, live location, OTP/auth logs, voice/search telemetry, and export surfaces. It does not reproduce credential values or any real customer data. Runtime log sinks, production retention settings, and external provider contracts were not inspected.

## Data inventory and flows

| Data | Collection / source | Persistence or transport | Consumers / exposure | Evidence |
|---|---|---|---|---|
| Name, email, phone, OAuth identity | Signup, OTP, password/OAuth login, profile | Mongo `User`; PostgreSQL identity lookup; notification and auth paths | Customer/admin profile, messages, auth logs | `backend/src/domains/identity/controllers/authController.ts`; `backend/src/domains/identity/controllers/userController.ts`; `backend/src/middleware/auth.ts` |
| Address and exact coordinates | Address entry/geocoding and GPS | User address and order address in Mongo; delivery quote, routing and location computations | Admin/rider route screens, ETA/map routing, third-party Google Maps URL | `backend/src/domains/identity/controllers/userController.ts`; `backend/src/domains/operations/controllers/deliveryOrderController.ts`; `apps/customer-app/src/components/delivery/StateCard/ActiveOrderCard.tsx` |
| Rider GPS, accuracy, speed, heading, timestamps | Expo foreground/background location task | Sent over authenticated HTTP; Redis live-location store; in-memory event; Socket.IO fan-out | Admin receives exact lat/lng; customer receives rounded coordinates in order room | `apps/customer-app/src/tasks/backgroundLocationTask.ts`; `backend/src/domains/operations/controllers/deliveryOrderController.ts`; `backend/src/index.ts`; `backend/src/domains/tracking/customerLocationFanout.ts` |
| OTPs | Auth and delivery verification | Auth OTP persisted in Mongo; delivery OTP stored on order; sent via SMS/email/in-app notification | Debug/error logs currently include OTP values in inspected paths | `backend/src/domains/identity/controllers/authController.ts`; `backend/src/domains/operations/controllers/deliveryOrderController.ts`; `backend/src/models/Order.ts` |
| Voice search query and correction | Voice/search APIs and metric route | Mongo `VoiceMetrics` stores query, corrected query, product IDs, userId/sessionId and experiment fields | Metrics APIs/dashboards; voice text is logged | `backend/src/routes/voiceMetricsLog.ts`; `backend/src/services/metricsService.ts`; `backend/src/models/VoiceMetrics.ts` |
| Push token and notification content | Mobile registration and server sends | User device-token fields and notification records; provider transport | Push providers and app; token/value logging exists in scoped reports | `backend/src/domains/identity/controllers/userController.ts`; `backend/src/domains/communication/services/pushGateway.ts`; mobile push services |
| Payment/contact context | Checkout, payment callbacks and support | Order/payment records, analytics events and support message text | Payment gateway and analytics; a separate analytics audit found a Firebase checkout event includes raw UPI VPA | `frontend/src/pages/CheckoutPage.tsx`; `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx`; see `extra-analytics-metrics.md` |

## High-risk source findings

### OTP and authentication values are written to logs

- `sendAuthOTP` logs the full request body, phone number, generated OTP, and persisted OTP metadata; mock mode prints the OTP again. Development response can include OTP. This handler is mounted at `/api/auth/send-otp` (`backend/src/domains/identity/routes/auth.ts`). See `backend/src/domains/identity/controllers/authController.ts:967-1077`.
- OTP verification logs both the provided OTP and stored expected OTP on invalid attempts, plus phone number on several paths (`authController.ts:1121-1185`).
- Delivery OTP resend logging includes OTP, order ID, customer name, email and phone in `deliveryOrderController.ts:2093-2125`. These are sensitive authentication factors and direct identifiers; logs must not be treated as a safe delivery channel.
- Other auth/profile code logs request bodies, email, phone, user objects and safe-user payloads (`authController.ts:334-392, 673-677, 800-864, 1314+, 1483-1522`). A source review cannot establish whether production log redaction is configured.

### Account deletion has two materially different behaviors

- `DELETE /api/auth/delete-account` calls `authController.deleteAccount`, which deletes only the Mongo `User` document (`backend/src/domains/identity/routes/auth.ts:64`, `authController.ts:1532-1558`). It does not invoke associated cart/order/payment/OTP/notification cleanup in that handler.
- `DELETE /api/user/delete-account` calls a different `userController.deleteAccount`. It runs a Mongo transaction, deletes cart, payment, OTP and notification records, anonymizes orders, then deletes the user (`backend/src/domains/identity/routes/user.ts:60`, `userController.ts:915-1020`).
- The latter preserves order records and address structure while replacing only address name and phone and unsetting selected customer fields. Address lines, pincode, city/state and precise coordinates are not removed in the shown update. Payment deletion targets the legacy `Payment` model; retention/deletion of `PaymentIntent`, ledger, COD, refund and audit records is not shown in this handler. Thus the response claim “All personal data has been removed” is broader than the visible cleanup.
- It logs user ID, email/name and record counts during deletion. The handler comments that token invalidation is client logout; no server-side token revocation is performed in this code path. Compare this with `authController.deleteAccount`, which simply deletes the user.
- Web/mobile account deletion clients call `/user/delete-account`; other integrations may call `/auth/delete-account`. There is no single canonical deletion/anonymization contract established by this review.

### Precise rider location and privacy controls

- The mobile background task sends exact GPS latitude/longitude, accuracy, speed, heading, client timestamp and active route ID to `/delivery/location`, and queues the same exact payload on retry (`backgroundLocationTask.ts:40-97`). The server checks the driver, active assigned/in-progress route, timestamp, accuracy and speed before Redis ingestion (`deliveryOrderController.ts`, `updateLocation`).
- The active location fan-out in `backend/src/index.ts:348-408` sends exact coordinates to `admin_room`. That room join checks JWT and reloads the user role from Mongo, requiring `admin` (`index.ts:427-466`).
- The same fan-out sends customers coordinates rounded to three decimal places, documented by `customerLocationFanout.ts` as approximately 111m resolution (`roundCoordinate`). The room subscription checks that the authenticated user owns the order (`index.ts:575-625`). This is location obfuscation, not anonymization; ETA and remaining distance are still included.
- `trackingKillSwitch.ts` defines OFF, INGEST_ONLY and CUSTOMER_READ_ENABLED and gates selected HTTP paths. The active `index.ts` Socket.IO location fan-out shown above does not consult the tracking kill switch, so pausing REST customer reads does not by itself establish that socket location delivery is paused. Confirm the intended emergency-stop boundary.
- Rider navigation opens a Google Maps URL containing the order’s destination coordinates (`ActiveOrderCard.tsx:119-132`); this transfers destination location to Google when the rider activates navigation. Current URL construction was observed; provider-side processing/retention is outside source scope.
- User/order address models retain exact coordinates. No general coordinate-retention limit was identified in this scoped pass.

### Search/voice telemetry can include identifying or sensitive text

- The voice metrics route accepts caller-supplied query, corrected text, product IDs, user ID and session ID and calls `logVoiceSearch` (`backend/src/routes/voiceMetricsLog.ts:15-63`). No authentication middleware was found in that route file during this review; verify router mount/authorization before relying on userId attribution.
- `VoiceMetrics` stores both raw and normalized query text, corrected query, IDs, confidence and timestamps (`backend/src/models/VoiceMetrics.ts`). Queries can contain arbitrary user-entered text. The metrics service also logs raw query text (`metricsService.ts:329-378`). No retention/deletion policy for these records was found in the reviewed model/service.
- A separate scoped analytics review found checkout instrumentation emits raw UPI VPA to Firebase. Confirmed in `extra-analytics-metrics.md`; review event payload minimization and analytics provider access/retention.

## Access, exports, and unresolved controls

- Address reads/writes in user routes use `authenticateToken`; address ownership is enforced in controller paths inspected. Delivery/admin views require operational authorization in route/socket layers, but broader admin exports and every resource projection were not exhaustively audited here.
- No end-user personal-data export/download route was identified in the inspected identity/API slices. Admin report/CSV affordances exist in separate flows, but authorization, field minimization and whether export buttons actually invoke downloads require the admin-specific audit.
- Push, SMS, email, maps and payment/analytics providers receive appropriate subsets of phone, email, OTP, precise location, payment or event context. Provider retention and contractual safeguards cannot be inferred from application code.
- Mongo TTL indexes and cleanup jobs are subsystem-specific. A TTL field on one collection does not demonstrate retention for user/order/address, GPS projections, voice queries, notification payloads or logs.
- No global privacy classification, consent/retention registry, DSAR export orchestration or central log redaction layer was verified in this bounded review.

## Follow-up verification

1. Remove OTP and request-body logging from active production paths; mask or omit contact identifiers and tokens from remaining operational logs.
2. Establish one account-deletion endpoint and enumerate every user-linked record, external processor, order address, payment/ledger audit, push token and backup-retention exception. Correct response copy to match actual anonymization.
3. Test that location kill switches gate every transport (REST, Socket.IO and projection consumers) and that room membership is revalidated when role/account state changes.
4. Decide retention periods and deletion/anonymization semantics for precise locations, voice search text, notification contents, payment logs and analytics events.
5. Minimize or hash analytics identifiers and remove raw UPI VPA/search content unless necessary and approved.
6. Verify export/download routes are authenticated, role-gated, audited, bounded, and exclude fields not needed by the recipient.

## Review scope

Reviewed source references are listed in `extra-privacy-data-coverage.json`. Other audit reports provide deeper work on auth, delivery, push, account deletion, metrics and finance. This report is a bounded static review, not a compliance conclusion or runtime verification.
