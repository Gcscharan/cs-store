# Email, OTP delivery, and mail integration audit

Static source inspection only; no SMTP/Resend delivery or OTP endpoint was invoked. Secret literals are intentionally redacted.

## Implementations and wiring

| Path | Behavior / caller | Evidence status |
|---|---|---|
| `backend/src/utils/sendEmailOTP.ts` | Gmail SMTP first; Resend fallback; final fallback logs email and OTP. Imported by identity auth controller and delivery controller. | Source connected in delivery resend path; identity controller import has no call in inspected file. |
| `backend/src/utils/sendEmailSMTP.ts` | Separate Gmail SMTP-only OTP implementation; logs a partial password prefix and has console fallback. No active non-test caller found. | Legacy/unused in scoped search. |
| `backend/src/utils/sendDeliveryOtpEmail.ts` | Development always logs OTP then returns; non-development sends through Resend; provider error logs email/order/OTP and returns normally. Used by delivery attempt and resend endpoints. | Source connected, not runtime verified. |
| `backend/src/domains/communication/services/mailService.ts` | Environment-configured SMTP transport; `sendEmail`, `sendOTPEmail`, `sendWelcomeEmail`; missing SMTP config returns without throwing. | `sendEmail` used by notification service. `sendOTPEmail` and `sendWelcomeEmail` have no caller found outside this file. |
| `backend/src/domains/communication/services/notificationService.ts` | Preference-gated event template to email; optionally attaches invoice PDF on `PAYMENT_SUCCESS`; invokes `mailService.sendEmail`. | Caller found from notification controller and same-file reminder utilities; domain payment/order event subscription not found in scoped repo search. |

## OTP and email flows

### Account verification OTP

Mounted route assembly places `otpRoutes` under `/api/otp` (`backend/src/createApp.ts:210-211,286`). `POST /verification/generate` is optionally authenticated; invalid bearer authentication is ignored and request continues as anonymous. Controller validates phone, creates a six-digit OTP model with 10-minute expiry, then sends it through SMS (`backend/src/domains/security/routes/otpRoutes.ts:13-31`; `backend/src/domains/security/controllers/otpController.ts:51-124`). This route does not call an email sender. It returns an OTP in response only in test mode when `MOCK_OTP=true`. Payment OTP routes require authentication.

`authController.ts` imports the older `utils/sendEmailOTP`, but the inspected auth controller contains no call to it; current verification OTP path is SMS. The identity signup handler states phone verification occurs before signup. Do not infer active email OTP onboarding from the import.

### Delivery OTP

`deliveryOrderController.ts` creates a four-digit OTP using `Math.random`, stores it on the order with a five-minute expiry and issuing rider, then attempts SMS, email and an in-app Notification record (`:1505-1555`). The response reports `sms` and `email` booleans. Email helper failures are swallowed by helper fallback and return normally, so `emailSent` can become `true` even when Resend reports an error and only console logging occurred. In development the helper intentionally logs the OTP and returns. Resend path also logs OTP on provider error (`sendDeliveryOtpEmail.ts:13-28,92-115`).

A second legacy delivery resend path (`deliveryOrderController.ts:2090-2123`) logs the new OTP and customer name, email and phone before sending through the legacy `sendEmailOTP`; its email template advertises 10-minute validity while this controller's user-facing SMS text claims 30 minutes. Current resend path stores five-minute expiry. These validity messages disagree with actual state.

### Notification email

`NotificationService.dispatchNotification` loads user preferences/contact, checks category/subcategory permission, and only sends email when email is enabled, category is allowed and an address exists (`notificationService.ts:76-138,211-249`). It builds event-specific HTML, attaches generated invoice PDF for PAYMENT_SUCCESS if invoice retrieval and PDF generation succeed, and deliberately sends without the PDF if generation fails (`:251-309`). SMTP `sendEmail` verifies connection on every send and logs recipient/message IDs. Failure is caught/logged and does not propagate to the caller.

The communication routes mount under `/api/notifications` (`createApp.ts:211-213`). In inspected search, direct dispatch callers outside the notification service were controller test-notification endpoint and operational reminder utilities; no event-bus subscriber from payment/order events to `dispatchNotification` was found. Payment templates and event names exist, but automatic production trigger wiring remains unresolved. Notification dispatch can therefore be invoked through the authenticated test route and reminders; source existence alone does not establish automatic lifecycle notices.

## Provider configuration, fallbacks, and retry behavior

- `sendEmailOTP.ts` and `sendDeliveryOtpEmail.ts` instantiate Resend with a hard-coded fallback credential when `RESEND_API_KEY` is unset. Their development/testing console fallbacks print bearer OTPs. The values are omitted from this report.
- Two Gmail-specific senders contain hard-coded account credentials. `sendEmailSMTP.ts` masks only part of its password in its setup log; credentials remain in source configuration. `sendEmailOTP.ts` logs OTP at start and after successful send, and then again in console fallback.
- `validateEnv.ts:23-26,57-73` requires `RESEND_API_KEY`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`; `:126-143` explicitly rejects known exposed values. The hard-coded sender implementations do not consistently consume those configured variables. Deployment can fail validation even though code has fallbacks, while alternate helper paths bypass the intended env-only secret boundary.
- `mailService.ts` uses `EMAIL_HOST`, `EMAIL_PORT` (default 587), `EMAIL_USER`, `EMAIL_PASS`; missing values cause logged skip and successful `void` return. SMTP `verify()` is performed before each send; failure is logged and swallowed. No retry/backoff or durable email queue is implemented in this service.
- Email helpers generally catch provider errors and log OTP/email/recipient data instead of raising a delivery failure. Upstream callers may report success even when no email was sent. No provider delivery receipt reconciliation was found for these helper paths.
- Resend sender identity uses `onboarding@resend.dev`; production domain verification/deliverability was not checked.

## Security and correctness findings

1. **Credential exposure:** hard-coded Resend and Gmail credentials are present in source (`sendEmailOTP.ts:5-8,22-27`; `sendEmailSMTP.ts:4-25`; `sendDeliveryOtpEmail.ts:4-6`). `validateEnv.ts` confirms some values are recognized as exposed. This report intentionally contains no literal values. Credential rotation/revocation state is external and unknown.
2. **OTP disclosure in logs:** auth/delivery email helpers log OTPs and sometimes contact data. Delivery in-app notification body also stores OTP in notification text (`deliveryOrderController.ts:1541-1551`). These paths make operations logs and persistent notification storage sensitive.
3. **False-positive delivery success:** email helpers swallow error and return `void`, while delivery controller sets `emailSent=true` after awaited helper completion. A failed provider call can be reported as sent.
4. **Multiple senders / duplicated templates:** three OTP email implementations plus mailService produce overlapping CS Store templates with differing provider settings and fallback semantics. `sendEmailSMTP.ts`, `sendOTPEmail`, and `sendWelcomeEmail` appear unused in direct call-site search.
5. **Validity mismatch:** delivery OTP is persisted for five minutes in current attempt/resend code; legacy SMS text says 30 minutes and email copy says 10 minutes. This is customer-facing inconsistency.
6. **No durable retry evidence:** SMTP errors are swallowed; Resend error falls back to console; no email queue/retry/dead-letter is shown for these functions. Notification/event delivery durability should not be inferred from message logging.
7. **Template injection/escaping:** email HTML interpolates values such as recipient name, order/product identifiers and OTP directly into HTML. Sanitization/escaping at each value boundary is not evident in these templates; review whether user-controlled fields can reach them.
8. **Payment notifications may be disconnected:** notification service supports PAYMENT_SUCCESS and PDF invoice attachment, but no direct event-bus subscriber was found in the scoped caller search. Verify intended runtime triggers and feature flags.
9. **SMTP logs expose recipient metadata:** mail service records addresses and raw SMTP error response/details; review log access and provider responses for sensitive content.

## Source ledger

Manually inspected relevant slices of:

- `backend/src/utils/sendEmailOTP.ts`
- `backend/src/utils/sendEmailSMTP.ts`
- `backend/src/utils/sendDeliveryOtpEmail.ts`
- `backend/src/domains/communication/services/mailService.ts`
- `backend/src/domains/communication/services/notificationService.ts`
- `backend/src/domains/communication/controllers/notificationController.ts`
- `backend/src/domains/communication/routes/notifications.ts`
- `backend/src/domains/identity/controllers/authController.ts`
- `backend/src/domains/security/controllers/otpController.ts`
- `backend/src/domains/security/routes/otpRoutes.ts`
- `backend/src/domains/operations/controllers/deliveryOrderController.ts`
- `backend/src/config/validateEnv.ts`
- `backend/src/createApp.ts`

`sendEmailSMTP.ts` and `sendEmailOTP.ts` both export the same symbol name from different modules; no collision was inferred. Tests, runtime mail providers, secrets manager and production logs were not inspected.
