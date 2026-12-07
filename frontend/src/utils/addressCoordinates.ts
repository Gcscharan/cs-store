/** Return canonical coordinates only when both values are valid for India. */
export function getValidAddressCoordinates(
  lat: unknown,
  lng: unknown
): { lat?: number; lng?: number } {
  if (typeof lat !== "number" || typeof lng !== "number") return {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return {};
  if (lat < 6 || lat > 37 || lng < 68 || lng > 98) return {};

  return { lat, lng };
}
