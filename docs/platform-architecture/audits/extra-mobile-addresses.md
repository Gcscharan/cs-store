# Mobile saved address, location and serviceability audit

Static source inspection only; no permission prompt, GPS, geocoder, API, or database was exercised. This is a bounded address-flow review, not a complete app audit.

## Address screens and endpoint map

`AddressesScreen` reads `GET /api/user/addresses` through `addressesApi`, sorts the default address to the top using `defaultAddressId` then `isDefault`, and exposes add, edit, delete and set-default actions. Edit navigation passes the address ID; delete and default mutations use the corresponding REST endpoints and refetch through RTK Query tags. Errors are shown through alerts. The screen's refresh control reuses `isLoading`, so background refetch/loading state and user-initiated refresh are not separately represented.

`AddAddressScreen` uses `POST /api/user/addresses`, `PUT /api/user/addresses/:addressId`, and `GET /api/pincode/check/:pincode`. Routes are mounted under the identity user router with JWT middleware. The backend returns the embedded address list and computes `defaultAddressId` from the first `isDefault` entry.

## Location detection and coordinate flow

The mobile screen asks for foreground location permission, gets Balanced-accuracy GPS with a 30-second timeout, warns when reported accuracy is above 100m, and limits the map's allowed GPS coordinate range to latitude 8–37 and longitude 68–97. Invalid coordinates used by the map are replaced with India-center coordinates. It reverse-geocodes with Expo Location and has a 10-second timeout only on the “Use Current Location” path; a 4-decimal local cache is written but not read in the inspected flow. Errors leave manual entry available.

Map selection calls Expo `reverseGeocodeAsync` without a timeout and silently swallows failures. Both GPS and map reverse geocoding populate the form, but the submit payload contains name, label, pincode, city, state, addressLine, phone and `isDefault`; it does **not** send selected lat/lng or `gpsAccuracy`. The backend separately geocodes `addressLine + city + state + pincode`, then falls back to a pincode centroid. Thus the pin the user chose is not the coordinate stored by address creation. The UI displays an accuracy warning but does not attach the accuracy to the saved payload.

## Pincode validation and serviceability

Manual pincode input strips non-digits, caps length at six, marks validation source manual, and debounces API validation by 500ms. GPS-derived codes invoke the same check once after form update. The client blocks submission unless the response resolved and `deliverable === true`; server errors preserve entered fields and show an unresolved retry message. Response data can replace city, state, and district when deliverable.

`GET /api/pincode/check/:pincode` returns HTTP 200 with `deliverable:false` for malformed/missing codes and unresolved PINs; resolved codes are considered deliverable based on state only. `checkDeliveryAvailability` currently accepts Andhra Pradesh and Telangana, not a geographic radius or district boundary. The address creation endpoint instead calls India Post validation and authoritative pincode resolution, but does not apply this same state-delivery gate in the inspected controller. Checkout/order construction has a separate pincode/state serviceability gate. This produces different answers for “valid postal code,” “deliverable,” and “order can be placed.”

`backend/src/config/serviceablePincodes.ts` contains a separate numeric range 500001–599999 despite its AP/Telangana comment; this broad 5xx range is not equivalent to the state-based pincode endpoint. Its exact active callers must be reconciled with the state gate and order builder before treating any one as canonical.

## Save, edit, default, delete behavior

Client form requires name, 10-digit Indian mobile, house/building, area, six-digit pincode, city and state, plus resolved-and-deliverable pincode status. Phone and pincode keyboard input is normalized client-side. The backend independently validates required name, phone, pincode shape/existence and address line. It ignores client `state` as authority and persists the resolved pincode state/district fields; the full address geocoder uses client city/state text and pincode before final authoritative pincode resolution.

New address becomes default when the form toggles it or when the loaded address list is empty. The backend unsets other defaults before pushing a new default address and saves the full User document. There is no transaction/conditional atomic update around concurrent default changes. The set-default endpoint likewise loads the full user, clears all flags, sets one and saves; concurrent requests can race. Deleting a default promotes the first remaining address; deleting a non-default does not repair multiple-default corruption. The UI uses backend `defaultAddressId` as the preferred indicator, falling back to per-record boolean.

Edit prefill reconstructs house/area/landmark by splitting `addressLine` on `, ` and sends updated address text. If address fields change, backend re-geocodes and may use a pincode centroid. Pincode shape is checked and authoritative resolver runs, but the update path does not visibly call the India Post `validatePincode` remote lookup; the add path does. Optional edit values are applied with truthy checks, so empty strings cannot clear some fields (e.g. addressLine, city, state, pincode, label).

## Findings

1. **Selected map coordinates are discarded.** The map is a UX aid, but neither coordinates nor accuracy enter the create payload. Backend coordinates come from its own full-address/pincode geocoder; a user-selected entrance/drop point cannot be preserved.
2. **Serviceability gates conflict.** Client pincode endpoint is AP/Telangana state-based; address save validates postal existence; order construction/config have additional pincode checks. Verify a consistent canonical response and ensure UI “deliverable” means checkout-eligible.
3. **The stated configured pincode range is broad.** The 500001–599999 range is not the same policy as AP/Telangana state check. Confirm actual callers, boundary behavior and intended service geography.
4. **Pincode changes can retain prior location fields at six digits.** `handlePincodeChange` preserves existing city/state/district when the new string reaches six digits; before API response, stale location text remains visible. The API only overwrites those values if its result is deliverable.
5. **Map reverse-geocode failure is silent and unbounded.** Unlike GPS reverse geocoding, this path has no timeout and swallows errors without telling the user; stale map marker and form values may remain.
6. **Coordinate-bound mismatch.** Mobile accepts only lat 8–37/lng 68–97 while server delivery-fee validation accepts lat 6–37/lng 68–98. This can reject coordinates the backend considers within its India bounds.
7. **Default changes are whole-document read/modify/save.** Concurrent changes can leave more than one `isDefault`; get endpoint selects one default ID but the UI can also observe multiple boolean flags. Delete promotion doesn't normalize all remaining flags.
8. **Verbose PII/location logging.** The mobile form logs raw reverse-geocoder payload and coordinates; the address API logs payload args and returned address counts. This can expose precise location in device logs.
9. **Address add and update validate differently.** Add calls India Post `validatePincode`; update checks only six digits then resolver. Error behavior/provider dependence is not the same.
10. **Client/backend input contracts differ.** Client does not send `admin_district`, `lat/lng`, validation source or GPS accuracy. Backend accepts GPS accuracy but add geocodes independently; no assurance the client map selection or accuracy is represented in storage.

## Source paths inspected

- `apps/customer-app/src/screens/address/AddressesScreen.tsx`
- `apps/customer-app/src/screens/address/AddAddressScreen.tsx`
- `apps/customer-app/src/api/addressesApi.ts`
- `apps/customer-app/src/api/baseApi.ts` (base URL/auth transport, bounded check)
- `backend/src/domains/identity/routes/user.ts`
- `backend/src/domains/identity/controllers/userController.ts`
- `backend/src/domains/user/services/UserAddressService.ts`
- `backend/src/routes/pincodeRoutes.ts`
- `backend/src/controllers/pincodeController.ts`
- `backend/src/services/pincodeValidator.ts`
- `backend/src/services/deliveryService.ts`
- `backend/src/config/serviceablePincodes.ts`
- `backend/src/utils/pincodeResolver.ts`
- `backend/src/routes/locationRoutes.ts` and `backend/src/controllers/locationController.ts`
- `backend/src/createApp.ts`

## Remaining verification

- Trace all order-builder and quote callers to determine which serviceability predicate is authoritative and whether the broad numeric range is active.
- Confirm the precise pincode resolver sources/cache behavior and whether remote failures can make existing addresses uneditable.
- Determine whether address model defaults/validators enforce one default at schema level.
- Runtime-check device permission denial, GPS timeout, reverse-geocode empty result, pincode API error, address add/edit/delete and two simultaneous default updates.
- Verify privacy/logging policy for precise user location in console and server request logs.

## Review limits

Deep inspection covered the paths above; the app has additional address tests, utilities, web counterparts and checkout-specific selection paths not exhaustively reconciled here. No tests were run.
