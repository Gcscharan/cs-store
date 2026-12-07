# Payment lifecycle: Razorpay, UPI and COD

Static source trace across web/mobile clients, route assembly, controllers, order creation, payment intents, verification, webhook handling, refunds and ledger records. No live Razorpay requests, database writes or tests were run. This report supplements `payments-finance.md`; it focuses on client-to-route reachability and method-specific flows. Source paths are repository-relative; line references are current working-tree line numbers.

## Route map and authorities

`backend/src/createApp.ts` mounts `/api/orders`, `/api/upi`, `/api/payment`, `/api/payment-intents`, `/api/payment-status`, `/api/payments`, and `/api/webhooks`. The newer intent route is `POST /api/payment-intents` and `/verify`; both require authentication/rate limit, but verify intentionally returns 404 (“webhook-only”). Razorpay webhook is `POST /api/webhooks/razorpay`, raw-body signature-verified, and delegates to `webhookProcessor`.

There are several separate payment paths in the mounted API:

- New PaymentIntent + signed Razorpay webhook + append-only `LedgerEntry` + finalizer.
- Authenticated polling `GET /api/payments/verify/:orderId`, which itself queries Razorpay and has a direct finalization path.
- Authenticated payment status `GET /api/payment-status/:orderId`, which only reads the order's stored state.
- Legacy `/api/payment/*` router is mounted, with a `deprecatedRoute` marker. Create/verify return 410, but payment listing, details and stats remain reachable; these routes use authentication without admin-only role middleware in `paymentRoutes.ts`. A separate legacy callback verifies an older signature format/path.
- `/api/upi/verify` validates a VPA; it does not initiate or settle a payment.

## COD

**Client:** Web checkout posts `{paymentMethod:"cod", idempotencyKey}` directly to `/orders`; the RN checkout calls `ordersApi.createOrder` with COD, `addressId`, and optional coupon, but the mapper sends only payment method, idempotency key, UPI VPA and coupon. Thus selected RN `addressId` is dropped. The order builder selects the user's default address; confirm by selected-address service trace in the companion customer audits.

**Server:** `orders.ts` mounts authenticated `POST /`. The controller accepts only `cod|upi|razorpay`, requires an idempotency key in body or header, and passes method/VPA/key to `createOrderFromCart`. It logs the entire body and user ID. The order is created `CREATED` with payment status `PENDING`; inventory is reserved for 48 hours. COD clears the cart within the transaction. It returns the new order; the client then reports success and navigates.

**Settlement:** COD collection is a separate rider operation, represented by immutable one-per-order `CodCollection` records and later included in finance as collected COD. Order placement is not revenue realization. The scoped source does not establish one transaction spanning COD collection, delivery completion, and rider earnings/settlement; see `extra-delivery-controllers.md` and `extra-finance-jobs.md`.

## UPI through Razorpay

The product “UPI” choice is a Razorpay UPI checkout, not a direct UPI collect API. Client VPA verification is a preflight only:

- RN calls authenticated `/upi/verify` (10 per minute per IP/user). The controller normalizes and regex-validates, calls the Razorpay VPA validation provider with a 5 second timeout, and returns `{valid:false}` for provider/malformed failures. RN logs the VPA in analytics events in the inspected screen.
- The actual UPI payment uses `react-native-razorpay` with UPI enabled and other methods disabled. RN creates an order with `paymentMethod:"upi"`, stores pending order ID/timestamp in AsyncStorage, opens checkout, then polls `/payments/verify/:orderId` up to 20 times at 2-second intervals. It navigates to success only on PAID; on FAILED opens recovery and after 40 seconds timeout UI remains unresolved for retry/recovery.
- Web uses a different path: POST `/orders` with `paymentMethod:"razorpay"`, then POST `/payment-intents` with `orderId` and an attempt key. It launches checkout and stores a browser payment session. The order builder only creates the PaymentIntent in the `upi` branch, so web relies on the explicit `/payment-intents` call.

Order builder pre-creates a PaymentIntent transactionally with UPI order (20-minute expiry), then calls `createRazorpayPaymentIntent` outside the order transaction to create/reuse the gateway order and writes gateway/order-intent IDs back. Intent service has a separate 15-minute expiry for newly created intents, up to three attempts, and paise amount `round(total × 100)` with minimum ₹1. This is an expiry mismatch; verify the existing-row path and user experience.

### Capture and polling behavior

Webhook middleware verifies HMAC over raw body and uses timing-safe comparison. The event processor deduplicates by event ID/type, appends CAPTURE/FAIL ledger entries, transitions PaymentIntent with a version guard, checks current active intent and amount, commits inventory before marking order paid, then emits event/finalizer effects. Duplicate webhooks are acknowledged. In the reviewed expired-intent branch capture evidence/inbox can be marked processed without order finalization and no explicit auto-refund is visible.

The mobile polling endpoint is another authority: `verificationController.verifyPayment` checks ownership, fetches provider payments, finds a captured payment, and invokes `finalizeOrderOnCapturedPayment`. This competes with webhook finalization (even if both use idempotency/CAS). The `/payment-status/:orderId` endpoint only reflects current Mongo `Order.paymentStatus`; it does not query provider. Do not conflate polling, webhook and read-only status.

## Razorpay card/other checkout

Web initiates `/orders` with `paymentMethod:"razorpay"`, then `/payment-intents`; mobile checkout currently models methods as COD or UPI app choices. The intent controller requires orderId, supports only RAZORPAY, honors payment-intent creation kill switch (may return existing intent by idempotency key), then calls service. Service verifies owner, order unpaid/eligible, amount, retries, reservations and gateway outcome. Client checkout responses are not themselves final proof; the webhook and polling paths determine persisted state.

## Refunds and missing client connection

The RN `ordersApi` declares `POST /orders/:orderId/refund`; no such customer refund route is mounted in `backend/src/routes/orders.ts` or controller, so the client call appears unreachable (likely 404). The mounted `/api/internal/refunds` routes require admin; service creates an idempotent request, reserves against captured amount and on completion writes a negative ledger row. Cancellation may invoke best-effort refund post-commit in order state service, which is separate from a customer refund-request workflow. No user-side return amount/proration flow was found in the audited payment path.

## Confirmed discrepancies and risks

1. RN selected `addressId` is dropped by `ordersApi` serialization; server order builder uses default address. The web COD flow also sends no explicit address ID.
2. RN selected coupon is serialized, but `createOrderFromCart` uses `discount = 0` in the reviewed order builder. No server coupon application was traced in this payment path.
3. UPI payment verification is duplicated: webhook plus provider-polling finalizer; the verify-intent POST is deliberately 404 while an older poll endpoint still queries provider.
4. PaymentIntent expiry is 20 minutes in order-builder precreation and 15 minutes in payment-intent service.
5. Customer refund mutation points to an unmounted order route; only admin/internal refund endpoints are evidenced.
6. `/api/payment` legacy router remains mounted: create/verify are disabled (410), while payment detail/list/stats lack admin-only route guards. It is deprecated but not fully unreachable.
7. `/api/orders` controller emits full request-body, payment-method, UPI VPA and raw error logs; redact sensitive data.
8. Amount/state authority is split across Order.paymentStatus, PaymentIntent.status/paymentState, legacy Payment records and LedgerEntry. Reconciliation and consumers must specify which is authoritative.
9. COD order/reservation/cart clearing is transaction-scoped, but COD collection, delivered transition, earnings and external payout are separate; no external payout transfer is shown in the traced lifecycle.
10. UPI VPA validation can fail closed as invalid when provider/config is unavailable; it is not a guarantee that the later payment will succeed.

## Source review coverage

The companion `extra-payment-e2e-coverage.json` records directly inspected files and unresolved branches. Existing dedicated payment/finance and delivery reports cover deeper webhook/refund/ledger/settlement internals. This report is not a complete review of every reconciliation scanner, recovery route, gateway webhook event type or mobile lifecycle edge.
