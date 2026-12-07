# Customer purchase lifecycle: cross-client and backend trace

**Audit type:** static source trace. No browser/API/database/payment runtime was executed. This sub-audit is intentionally bounded to the purchase lifecycle and does not assert complete repository coverage.

## Observed flow and branch points

1. **Discovery and cart:** web catalog/search and mobile catalog/search feed their cart screens. Web cart hydration uses `/cart` through `useCartPersistence` and RTK Query; mobile cart combines local state/persistence with `/cart` API calls. Customer mobile search and review audits separately flag request/response shape mismatches, so a successful-looking search/cart UI does not prove a complete downstream purchase path.
2. **Address selection and quote:** web checkout uses only the configured default address (`CheckoutPage.tsx:695-714,716-727`); mobile quote request uses the currently selected address ID (`CheckoutScreen.tsx:303-319`). Both quote clients POST `{addressId, orderAmount}` to `/api/delivery-fee/quote` (`frontend/src/store/api.ts:436-445`; `backend/src/routes/deliveryFee.ts:10-13`). `getDeliveryQuote` authenticates, reads the caller’s Mongo user, finds an address owned by that user, and calls `calculateDeliveryFee` (`backend/src/controllers/deliveryQuoteController.ts:12-67`). It does not run the order builder’s pincode/state serviceability checks; the order fee function validates stored coordinates and obtains road distance before applying the fee rule.
3. **Client total:** the displayed total is an estimate. Mobile applies its own `calculatePriceBreakdown` to the quote and coupon discount (`CheckoutScreen.tsx:312-319`). The mobile independent audit found an 18% subtotal GST estimate while backend order builder applies per-item GST, and coupons can be included in UI/request but are not applied by the observed backend order builder path. Web checkout also has a local calculation module and separately calls the quote API; callers/branches must be reconciled before treating UI total as the amount charged.
4. **Order request:** the active web COD screen sends `POST /api/orders` with `{paymentMethod:"cod", idempotencyKey}` and `Idempotency-Key` (`frontend/src/pages/CheckoutPage.tsx:921-943`). Web order mutation accepts arbitrary payload but no `addressId` is added in this COD path. Mobile checkout creates COD with `addressId` and optional `couponCode` (`apps/customer-app/src/screens/checkout/CheckoutScreen.tsx:532-537`); UPI sends `paymentMethod`, idempotency key, optional VPA/coupon but no selected address (`:626-648`). Mobile `ordersApi.createOrder` request mapper only serializes payment method, idempotency key, VPA and coupon (`apps/customer-app/src/api/ordersApi.ts:61-80`), so its COD `addressId` is dropped before transport. Backend controller also does not accept/pass `addressId`; `createOrderFromCart` params contain `userId`, method, VPA and key only (`backend/src/domains/operations/controllers/orderController.ts:220-265`, `orderBuilder.ts:151-157`).
5. **Authoritative address/serviceability:** order builder reads the user and selects the first address where `isDefault` (`orderBuilder.ts:185-231`). Therefore a non-default mobile-selected address can be quoted but is not the address used to create the order. The builder validates required fields, Indian mobile pattern, six-digit pincode, `isPincodeServiceable`, coordinate presence, resolves pincode metadata and checks delivery availability by state (`:248-334`). This path is stricter than the quote handler. If no default address exists, order creation returns 400 even if a selected address was quoted.
6. **Cart, products and pricing:** order construction reads the authenticated user’s server cart, loads each currently sellable Product, uses current product price (`pricePerUnit || price`), validates product/quantity/stock through service logic, calculates item GST, delivery fee and final amount, and persists an order address snapshot. `grandTotal = round2(max(0, subtotalBeforeTax + gstAmount + deliveryFee - discount))` (`orderBuilder.ts:396+ and :461-463`). Exact item validation and reservation behavior is detailed in backend-customer and payments-finance reports. The backend route/controller returns `{message, order, created}` with 201 for a new order and 200 for an idempotent replay (`orderController.ts:260-289`).
7. **Inventory and payment:** order creation reserves inventory and clears cart in its order-creation transaction path; payment method branches differ. COD begins pending/unpaid until collection. For `upi`, the builder creates a Razorpay payment intent after order persistence; the order response must include the provider order ID for the mobile Razorpay SDK (`orderBuilder.ts` intent call sites; `CheckoutScreen.tsx:648-734`). Capture is finalized separately through payment verification/webhook processing and inventory commit. Existing payment audit records compensation, stale/duplicate callbacks and expired intent edge cases; this sub-audit did not re-execute them.
8. **Success, tracking and downstream operations:** web expects `response.order._id`, clears cart and navigates to `/order-success/:orderId`. Mobile expects `res.order._id`, clears local/server cart and replaces navigation with OrderSuccess. Order detail is owner filtered; tracking API returns HIDDEN unless tracking kill-switch mode allows customer reads (`backend/src/routes/orders.ts:...`). Admin packing/route assignment and rider location/delivery continue in separate workflows and are not synchronous continuations of order creation.

## Confirmed cross-layer breaks or discrepancies

- **Selected-address divergence on mobile:** mobile can quote a non-default selected address; COD mapper drops `addressId`, UPI does not include it, backend does not accept it, and order builder selects only `isDefault`. Quote and created-order addresses can differ.
- **Coupon loss:** mobile submits `couponCode` when the UI reports a discount, but order builder signature has no coupon field and the audited order flow stores `discount=0`; checkout UI can therefore show a discounted estimate different from persisted payable amount. The exact coupon endpoint may validate/display eligible coupons but does not establish order-side application.
- **Quote/order eligibility difference:** quote validates ownership and coordinates but serviceability is checked in order builder. A displayed quote can exist for an address that order creation later rejects. Free-delivery threshold still depends on successful distance calculation because distance is calculated before threshold.
- **Formula discrepancy:** client previews use distinct GST/fee helpers; server rebuilds current totals. Do not treat client totals as payment authority.
- **Sensitive debug logging:** order controller logs full request body and error data (including optional UPI VPA); order builder logs address coordinates/address details and user/address diagnostics. Production redaction is not established by this trace.
- **Idempotency differs by client:** backend requires an idempotency key and indexes/looks up by user plus key; web COD stores a session key until success; mobile COD derives a key from user/cart/method and UPI uses a new UUID per attempt. Confirm retry semantics after cart, address, coupon, or payment changes.
- **Unbounded/legacy transition surfaces:** `/api/orders` includes compatibility order creation methods and legacy payment-status/detail logic. Use the payment/route audits for mounted endpoints and authorization questions.

## Exact fee rule dependency from source

The quote and order builder share `calculateDeliveryFee` in the current source. It validates saved coordinates, calls `getRouteDistance`, then checks `orderAmount >= 2000` for zero fee. Otherwise: `d <= 2km` → ₹25; `2 < d <= 6km` → `round(35 + ((d-2)/4)*25)`; `d > 6km` → `min(round(60 + (d-6)*8),150)`. Distance is Google road route when available and Haversine×1.3 fallback when unavailable. This sub-audit did not verify which subtotal the caller supplies in every branch or runtime provider behavior; see `delivery-deep.md` and `extra-backend-cart-address.md`.

## Source chain index

| Step | Client / entry | Request or effect | Backend / persistence |
|---|---|---|---|
| Product browse | `frontend/src/store/api.ts`; `apps/customer-app/src/api/productsApi.ts` | list/search/details | catalog routes/controllers; Mongo Product |
| Cart | `frontend/src/pages/CartPage.tsx`; `apps/customer-app/src/screens/cart/CartScreen.tsx` | `/cart` read/mutations | cart domain; Mongo Cart, Product availability |
| Address | mobile address screens/API; web `/user/addresses` | selected/default address | User.addresses, pincode/geocoding paths |
| Quote | web `getDeliveryQuote`; mobile quote hook | POST addressId + orderAmount | `deliveryFee` router → `getDeliveryQuote` → `calculateDeliveryFee` → distance provider/cache |
| Create order | web `CheckoutPage`; mobile `CheckoutScreen` | POST `/orders`, key + method (+ optional VPA/coupon) | `orders` router → `orderController.createOrder` → `createOrderFromCart` |
| Reserve / persist | service invoked in builder | stock guard, reservation, snapshot | Mongo Product, InventoryReservation, Order, Cart |
| Gateway | mobile Razorpay UPI path; web Razorpay path | intent/gateway order | PaymentIntent, webhook inbox, LedgerEntry, Order finalizer |
| Post-purchase | OrderSuccess and order detail/tracking | fetch by order id | owner-scoped order read; tracking kill switch/projection |

## Reviewed source ledger

- `frontend/src/pages/CheckoutPage.tsx` — checkout address choice, quote, COD request and success.
- `frontend/src/store/api.ts` — address, quote and order mutation contracts.
- `frontend/src/pages/CartPage.tsx` — cart entry and quote use.
- `apps/customer-app/src/screens/checkout/CheckoutScreen.tsx` — mobile selected address, quote, COD/UPI requests, payment polling and success.
- `apps/customer-app/src/api/ordersApi.ts` — actual serialized order payload.
- `apps/customer-app/src/api/cartApi.ts` — mobile cart contract.
- `apps/customer-app/src/screens/cart/CartScreen.tsx` — cart entry.
- `backend/src/createApp.ts` — router mount context (cross-checked in route audit).
- `backend/src/routes/orders.ts` — order routes and tracking endpoint.
- `backend/src/routes/deliveryFee.ts` — quote mount.
- `backend/src/controllers/deliveryQuoteController.ts` — ownership and quote behavior.
- `backend/src/domains/operations/controllers/orderController.ts` — create request extraction, idempotency, response.
- `backend/src/domains/operations/services/orderBuilder.ts` — default address, validation, prices, persistence.
- `backend/src/utils/deliveryFeeCalculator.ts` and `distanceCalculator.ts` — exact fee/distance inputs.
- `backend/src/domains/orders/services/inventoryReservationService.ts` — reservation transitions.
- `backend/src/domains/payments/services/paymentIntentService.ts`, `webhookProcessor.ts`, `orderFinalizer.ts` — payment continuation (bounded check against existing report).
- `backend/src/models/Order.ts`, `Cart.ts`, `InventoryReservation.ts`, `PaymentIntent.ts` — relevant persisted entities (schema details cross-checked against existing reports).

## Unresolved items

1. Verify whether any mounted alternate order-creation route applies selected non-default address or coupon discounts; the main `/orders` handler does not.
2. Confirm the order amount passed to the free-delivery check (pre-discount, post-discount, or tax-inclusive) after tracing all quote and create-order callers.
3. Confirm whether COD `payment_success` analytics means order placement or actual payment collection; source event name is semantically misleading.
4. Reconcile mobile UI order response typing with backend `{order,created}` envelope and response parsing in the installed RTK Query base API.
5. Verify each client’s idempotency key lifecycle for retries after ambiguous network/provider outcomes and changed cart/address.
6. Runtime quote provider, database transaction, payment/webhook timing, and downstream event consumers were not exercised.
