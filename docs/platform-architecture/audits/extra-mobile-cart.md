# Mobile cart, checkout, pricing and payment audit

Static source trace of React Native customer cart and checkout. No app, API, database, or payment gateway was executed. This is an independent bounded review and overlaps the broader mobile customer report.

## Cart screen and state

- `CartScreen` renders `cartSlice.items`; RTK Query `useGetCartQuery` data is read as `data.cart` and dispatched into Redux only when that property exists (`apps/customer-app/src/screens/cart/CartScreen.tsx:94-126`). But `cartApi.getCart` declares a response `{items: CartItem[]}` and has no `transformResponse` (`apps/customer-app/src/api/cartApi.ts:7-13`). In this contract the screen's `data.cart` is absent, so this synchronization effect will not hydrate the slice from the described API response; verify actual server envelope and other hydration paths.
- Subtotal is computed as sum of `price × quantity` over Redux items. Item count displayed in the screen header is `items.length` while cart slice `itemCount` is sum of quantities; its empty-state header uses that quantity count (`CartScreen.tsx:102-112, 219-222`; `store/slices/cartSlice.ts:17-21`). This changes the meaning of “items” between empty and populated states.
- Quantity updates optimistically set local state, clamp to 1–99, send `PUT /cart`, and refetch on error. Remove optimistically removes and refetches on error. Neither handler restores the previous UI state synchronously; recovery relies on refetch succeeding (`CartScreen.tsx:145-178`).
- Server cart mutations accept productId and quantity, and invalidate the RTKQ Cart tag (`api/cartApi.ts:14-38`). Redux state and RTK Query cache are separate stores, so the synchronization boundary needs verification.

## Quote and pricing

- Both cart and checkout call `POST /delivery-fee/quote` with `{addressId, orderAmount: subtotal}` when an address is selected (`api/addressesApi.ts:47-54`; cart screen around `:135-149`; checkout around `:303-319`). Backend route requires auth and mounts `getDeliveryQuote`; controller requires a nonnegative amount and an address owned by the authenticated user, then calls the server delivery fee calculator (`backend/src/routes/deliveryFee.ts:1-12`; `backend/src/controllers/deliveryQuoteController.ts:16-58`).
- When the quote query errors, both screens substitute `{finalFee: 0, isFreeDelivery: false}` for an existing address, so the displayed total can silently omit a nonzero fee. `hasDeliveryQuoteError` is captured but the local fallback does not surface it in these code paths.
- `calculatePriceBreakdown` uses fixed mobile GST of 18% over subtotal, then adds returned delivery fee and subtracts coupon discount, rounding only the overall GST and total to paise (`utils/priceCalculator.ts:26-53`). Backend order builder computes item-specific GST and rounds per item, applies server fee, sets `discount=0`, and recomputes grand total (`backend/src/domains/operations/services/orderBuilder.ts:48-90, 433-463`). Client amount displayed/logged can therefore differ from persisted order amount.
- The mobile coordinate fallback checks `!address.lat || !address.lng`, treating a valid numeric zero as absent; backend coordinate validation explicitly allows 0 within range. The quote endpoint itself uses the server calculator; `estimateDeliveryFee` is a separate fallback/helper (`utils/priceCalculator.ts:56-77`).

## Address selection mismatch

- Checkout maintains `selectedAddressId`, uses that address for quote, and requires a selected address before placement (`CheckoutScreen.tsx:220-250, 303-319, 372-381`). COD passes `addressId` to `createOrder` using a type escape, while UPI order payload omits it entirely (`CheckoutScreen.tsx:522-537, 622-641`).
- `ordersApi.createOrder` accepts only payment method, idempotency key, UPI VPA and coupon code; request serialization copies only those four values and drops `addressId` (`api/ordersApi.ts:61-80`).
- Backend `createOrder` does not read addressId and invokes `createOrderFromCart` with only `userId`, payment method, VPA and idempotency key (`backend/src/domains/operations/controllers/orderController.ts:233-266`). The builder explicitly finds `user.addresses.find(a => a.isDefault)` and requires it (`orderBuilder.ts:190-239`). Thus selecting a non-default address changes the quote but not the placed-order address. This is a concrete cross-layer mismatch.

## Coupon mismatch

- Coupon validation posts `{code, cartTotal: subtotal}` and UI stores the returned `discount`, then includes the code in COD/UPI create-order arguments (`CheckoutScreen.tsx:846-870, 532-537, 635-637`; `api/couponsApi.ts:24-43`). Local price breakdown subtracts that discount.
- `ordersApi` serializes `couponCode`, but backend `orderController` does not pass it into `createOrderFromCart`; the order builder input has no coupon field and hardcodes discount to zero (`backend/src/domains/operations/controllers/orderController.ts:260-266`; `backend/src/domains/operations/services/orderBuilder.ts:151-158, 461-463`). Accordingly, UI may show a coupon-adjusted total while backend charges the unadjusted amount. Coupon policy/eligibility should be server enforced at final order creation.

## Payment and retry behavior

- COD creates a deterministic UUID-shaped key from user ID, sorted product IDs and quantities, and method. It does not include address or prices (`CheckoutScreen.tsx:43-80, 522-537`). Since backend chooses default address and has a unique `(userId,idempotencyKey)` order lookup, retries with unchanged items map to prior order. If address selection is expected to change order identity, it currently does not.
- UPI creates a random key for every payment attempt, creates an order, stores pending order ID/timestamp in AsyncStorage, opens Razorpay with server-created order ID and `round(totalAmount×100)`, then polls the backend status endpoint (`CheckoutScreen.tsx:620-652, 680-750`; `api/ordersApi.ts:101-110`). This permits a new order for each retry, while cart-hash dedupe in backend may coalesce same user/cart depending on its age and lookup behavior; reconcile both idempotency policies.
- UPI application detection uses `Linking.canOpenURL` over scheme list; no installed app means options are hidden/disabled depending on later UI. The “other” app is always included. Optional VPA is verified before submit; standard UPI apps can omit VPA and payment is through Razorpay intent (`CheckoutScreen.tsx:89-145, 561-578, 622-650`).
- After UPI app return, screen polls payment status up to 20 times at two-second intervals (40s), and has pending/timeout recovery UI (`CheckoutScreen.tsx:420-520`; `ordersApi.ts:94-110`). Runtime permissions, deep-link scheme behavior and background recovery were not exercised.
- Server order logs include request body/payment method and UPI VPA in the controller; the mobile screen also logs a payment error with serialized full error object. Sensitive-data/log redaction should be verified (`backend/src/domains/operations/controllers/orderController.ts:228-245`; `CheckoutScreen.tsx:744-760`).

## Confirmed gaps and verification items

1. Selected non-default address is used for quote but not order creation; backend selects default address.
2. Coupon discount appears locally but is not passed to the server order builder, which persists discount zero.
3. Quote failures fall back to zero delivery fee without surfacing the query error in the rendered pricing path.
4. Client fixed 18% subtotal GST differs from backend item-level configured GST and rounding.
5. Cart screen expects `data.cart`, whereas its API type describes `{items}`; verify actual response envelope and slice hydration.
6. COD idempotency omits address and price; UPI retries use a new random key while server cart hash provides another dedupe layer.
7. Cart mutation failure recovery refetches but does not restore a prior optimistic snapshot if refetch also fails.
8. Audit delivery/provider payment behavior is source-only. No runtime claims are made.

## Reviewed paths

`apps/customer-app/src/screens/cart/CartScreen.tsx`, `screens/checkout/CheckoutScreen.tsx`, `api/ordersApi.ts`, `api/cartApi.ts`, `api/addressesApi.ts`, `api/couponsApi.ts`, `utils/priceCalculator.ts`, `constants/businessRules.ts`, `store/slices/cartSlice.ts`; backend `routes/deliveryFee.ts`, `controllers/deliveryQuoteController.ts`, `domains/operations/controllers/orderController.ts`, and `domains/operations/services/orderBuilder.ts`.
