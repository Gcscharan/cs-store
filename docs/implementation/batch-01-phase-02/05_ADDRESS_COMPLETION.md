# Address and Serviceability Completion

- Address ownership, CRUD, one-default consistency, coordinate validation, and immutable order address snapshots are covered. Quote recalculates after saved coordinates change.
- Web address selection/autofill preserves valid GPS coordinates, clears stale coordinates on manual location edits, and handles selection failures without closing checkout prematurely.
- Mobile address editing restores saved coordinates; a map selection UI uses the existing Google Maps provider, validates India bounds, handles GPS permission denial, and writes through the existing save path.
- Address database integration passed **8/8** using isolated Mongo. Web address tests passed **5/5**; mobile coordinate/map tests passed **6/6**.

**Limitations:** Physical device map rendering, live geocoding, and live pincode service were not exercised. See the Expo export blocker in [remaining blockers](12_REMAINING_BLOCKERS.md).
