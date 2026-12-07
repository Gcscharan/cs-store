# Additional web checkout, cart, address, quote and order audit

Static inspection of the active web customer flow. No API or database runtime was invoked. Line references refer to the current worktree, including pre-existing edits.

## Route and screen wiring

`frontend/src/App.tsx:496-503` mounts `/addresses` to `AddressesPage` behind customer `AuthGate`. The active screen fetches addresses from `GET /user/addresses` through RTK Query, and add/edit/delete/default mutations use backend APIs (`frontend/src/pages/AddressesPage.tsx`, `frontend/src/store/api.ts:421-475`). `frontend/src/pages/AddressPage.tsx` is a separate legacy local-storage implementation; it is not the component mounted at `/addresses`. The active address form sends name/label/pincode/city/state/addressLine/phone and sets the first address default; coordinates are described as backend-geocoded in `AddressesPage.tsx:571-591`.

## Cart state and actions

- `CartPage` uses Redux state and `useCartPersistence`; the hook fetches server cart only for authenticated customer users (`frontend/src/hooks/useCartPersistence.ts:10-45`). It maps backend `totalAmount` into Redux `total` and ignores backend `itemCount` in favor of item-array length through `setCart` (`cartSlice.ts:70-82`).
- Redux `addToCart`, `removeFromCart`, `updateCartItem` recompute merchandise total from `price * quantity`; `itemCount` is set to number of distinct lines (`cartSlice.ts:28-63`). By contrast, checkout price breakdown computes itemCount as the sum of quantities (`utils/priceCalculator.ts:42-49`), so the same cart can show different item counts.
- Quantity changes update Redux immediately and roll back to the captured prior quantity if the server mutation fails (`CartPage.tsx:125-153`). If multiple rapid changes overlap, rollback uses the value captured when each request started; no request sequencing is apparent in this handler.
- Remove updates Redux immediately, calls `DELETE /cart/:productId`, then logs failure without restoring the item (`CartPage.tsx:156-169`). A failed server mutation can therefore leave the UI cart and persisted cart divergent until a later refetch/reload.
- The cart page clears client cart on logout (`CartPage.tsx:107-112`) and displays an authentication prompt; guest-cart persistence is not implemented in this page path.
- API mutations invalidate the RTK Query `Cart` tag (`store/api.ts:371-408`); whether that refetch overwrites Redux depends on the hook effect and returned query state.

## Address selection and delivery quote

- Cart selects only the saved default address ID and does not provide address selection itself (`CartPage.tsx:55-85`). It asks `POST /delivery-fee/quote` with `{addressId, orderAmount:Number(cart.total||0)}` when authenticated, address exists and cart is nonempty (`CartPage.tsx:87-95`, API definition `store/api.ts:436-446`).
- Checkout also uses the default address and provides a modal to set a different address as default, then refetches the addresses query (`CheckoutPage.tsx:1421-1438`). Its quote request uses the same `cart.total` merchandise amount (`CheckoutPage.tsx:720-726`).
- Cart and checkout render “Calculating…” during quote fetch and a fallback “Calculated at checkout/order” when the quote errors. In those states the shared price utility receives no quote and treats delivery fee as zero (`CartPage.tsx:447-465`; `CheckoutPage.tsx:1380-1395`; `utils/priceCalculator.ts:65-72`). This displayed total is provisional; server order creation is expected to recompute.
- Checkout's submit disable predicate uses address/pincode checks, placement/polling state, and UPI validity; it does not include `isFetchingDeliveryQuote` or `hasDeliveryQuoteError` (`CheckoutPage.tsx:1020-1024`). The order can be submitted while the quote is in flight or failed, with the quote omitted/estimated in the UI. Server-side verification is needed to confirm resulting order totals.
- `canAttemptCheckout` requires fields and `isPincodeServiceable === true`. A pincode request to `/pincode/check/:pincode` runs when address or cart total changes, cancellation-guards stale completion, and treats network/parse failure as unserviceable (`CheckoutPage.tsx:802-841`). COD repeats an explicit pincode check immediately before order creation (`CheckoutPage.tsx:897-914`); duplicated checks can disagree if serviceability changes between calls.
- Checkout coordinate validity rejects `lat === 0` or `lng === 0` in addition to nonnumeric/NaN values (`CheckoutPage.tsx:793-800`), whereas backend `validateAddressCoordinates` says zero is valid in its comment. The check is stricter than the server predicate.

## Price estimate and order submission

`frontend/src/utils/priceCalculator.ts:36-88` is explicitly a display estimate: merchandise subtotal is sum of `price*quantity`; itemCount is sum of quantities; GST is hardcoded to 18% of subtotal and rounded to paise; discount is always zero; delivery defaults to zero if no quote; total is subtotal+estimated GST+delivery. Product-specific GST and backend discounts may make the actual total differ.

Both payment paths submit `POST /orders` using `authFetch` and an `Idempotency-Key` header plus the same key in the body:

- Razorpay sends `{paymentMethod:"razorpay", idempotencyKey}` (`CheckoutPage.tsx:589-596`). After order creation it stores payment-session data including the current `addressId` and cart total (`:610-620`), but the creation body itself contains no address ID or cart lines.
- COD sends `{paymentMethod:"cod", idempotencyKey}` (`CheckoutPage.tsx:924-937`) and likewise does not send address ID. Both paths rely on server-side cart/current default address lookup; whether the selected address is atomically tied to order creation must be verified in backend order-builder/controller code.
- The payment idempotency key is persisted in `sessionStorage` until success/reset, then removed. Repeated click/reload behavior depends on existing payment-session recovery flow; the handler retains a key across failed attempt unless reset path removes it.
- On COD success, the page removes the key, saves payment preference, clears the cart and navigates to `/order-success/:id` (`CheckoutPage.tsx:940-943`). Errors are logged/reported and shown in toast; cart is not cleared on failure.

## Confirmed findings and follow-up

1. **Confirmed UI persistence gap:** failed remove mutation has no Redux rollback, while failed quantity mutation does.
2. **Confirmed count mismatch:** Redux `itemCount` is distinct-line count; checkout breakdown uses total quantity.
3. **Confirmed provisional quote display:** missing/loading/error quote is represented as ₹0 for calculation; action remains enabled once other checks pass. Server recomputation should be verified end-to-end.
4. **Confirmed coordinate mismatch:** checkout rejects zero coordinate while backend validator permits it.
5. **Address identity contract unresolved:** quote uses a `defaultAddressId`; create-order requests omit `addressId`, so backend resolves address implicitly. Verify selection/default lookup and request idempotency with backend order builder.
6. **Potential request race:** quantity mutation rollback is not sequenced; rapid concurrent requests can restore stale quantity.
7. **Legacy implementation:** `AddressPage.tsx` and `utils/addressManager.ts` still implement local-storage CRUD, but `/addresses` mounts `AddressesPage`, which uses API mutations. Determine whether legacy screen is referenced elsewhere before removal/deprecation; no removal is proposed in this audit.

## Reviewed source ledger

| File | Reviewed span | Scope |
|---|---:|---|
| `frontend/src/App.tsx` | 496–503 | Active address route/auth guard |
| `frontend/src/pages/CartPage.tsx` | 45–169, 447–465 | Default address, quote, cart mutations |
| `frontend/src/pages/CheckoutPage.tsx` | 720–841, 879–943, 1020–1030, 1380–1408, 1421–1438 | Quote, pincode, order calls, submit gating, address selection |
| `frontend/src/store/api.ts` | 371–475 | Cart/order/address/quote APIs |
| `frontend/src/store/slices/cartSlice.ts` | 24–89 | Redux totals/count semantics |
| `frontend/src/hooks/useCartPersistence.ts` | 10–45 | Backend cart hydration/role gating |
| `frontend/src/utils/priceCalculator.ts` | 36–88 | Estimate formulas |
| `frontend/src/pages/AddressesPage.tsx` | 41–73, 571–603 | Active address API handlers |
| `frontend/src/pages/AddressPage.tsx` | 15–123 | Legacy local-storage path |
| `frontend/src/utils/addressManager.ts` | 1–70 | Legacy address persistence helper |
