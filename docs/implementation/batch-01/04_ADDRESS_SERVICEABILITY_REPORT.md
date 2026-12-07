# Address and Serviceability Report

## Status

Previous: web/mobile coordinate handoff differed; backend accepted incomplete manual coordinates; the delivery quote path did not consistently reuse order-builder eligibility. Current: **partially implemented**.

## Implemented

- Backend address create/update accepts coordinates only as a complete finite pair within the existing India bounds; partial, null and out-of-bounds pairs are rejected. Existing geocoding behavior remains when coordinates are absent.
- Web address autofill preserves a valid GPS pair and sends lat/lng; manual text entry does not manufacture coordinates.
- Mobile address edit restores valid coordinates and clears them if address identity fields change. Invalid/manual coordinates are omitted.
- Quote endpoint now applies existing pincode format, resolver, state/district and delivery-availability checks before calculating a fee. Six mocked controller tests cover the gates.
- Removed 39 debug console calls from the mobile address screen after a focused test run exposed exact GPS coordinates, reverse-geocoded addresses and pincodes in logs.

## Verification

- Backend mocked quote tests: 6 passed.
- Web coordinate helper tests: 2 passed.
- Mobile address screen tests: 3 passed.
- Backend typecheck passed. No DB or live geocoder was used.

## Remaining issues

The mobile screen has no rendered map selection UI, so persistence works for validated location data but selecting a map pin is not available there. Address ownership, duplicate/default/delete lifecycle and historical snapshots still lack end-to-end coverage. Radius, canonical origin and fallback rules remain undecided. The client typechecks are blocked by existing workspace types.
