# Shared Contracts

These contracts describe the compatible boundaries used for the focused changes. They do not claim the full platform contract is unified.

## Authentication

- Existing phone identity: completion uses a login-purpose OTP; new identity uses signup-purpose OTP.
- App tokens are issued only after successful OTP verification and consumption for the existing-phone branch.
- Mobile bootstrap treats explicit 401/403 as credential rejection. Network/5xx/unexpected response remains retryable and does not delete stored credentials.
- Admin metrics use the existing admin-role middleware.

## Product and search

- Product stock writes accept numeric zero and require finite, nonnegative stock not below reservedStock.
- Search response adapters expose the backend data array as products and preserve page/limit/total metadata.
- Cloudinary product media and existing fixed category enum remain unchanged.

## Inventory

- Available quantity invariant: stock minus reservedStock must cover requested quantity.
- Changing an ACTIVE reservation from old quantity to new quantity adjusts reservedStock by the same signed delta in the same session.
- Equal quantity refreshes expiry without changing counters.

## Address and quote

- Coordinates are optional as a pair. Both values must be finite and within the backend’s existing India bounds.
- Web/mobile do not fabricate coordinates from manually entered address text.
- Quote eligibility reuses current order builder pincode/state/district and delivery availability checks before fee calculation.

## Pricing client

- Cart and checkout display/submission requires a current successful server quote.
- No threshold amount basis, canonical origin, radius, fallback formula, or fee schedule changed in this batch.

## Unresolved contract edges

Address map selection on mobile is not rendered. Admin/customer availability fields are incomplete. Multiple catalog media and search paths exist. Client type exports prevent a full workspace typecheck. See [decisions](08_BUSINESS_DECISIONS.md) and [blockers](12_REMAINING_BLOCKERS.md).
