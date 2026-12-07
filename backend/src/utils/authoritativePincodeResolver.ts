import { logger } from './logger';
import { resolvePincodeDetails, applyDistrictOverride } from './pincodeResolver';

export interface ResolvedPincodeAuthoritative {
  state: string;
  postal_district: string;
  admin_district: string;
  cities: string[];
}

/**
 * Authoritative pincode resolver for address save operations
 * Ensures CSV-first consistency between /api/pincode/check and address save
 */
export async function resolvePincodeAuthoritatively(
  pincode: string
): Promise<ResolvedPincodeAuthoritative | null> {
  console.info("[resolvePincodeAuthoritatively] Resolving pincode");
  
  const resolved = await resolvePincodeDetails(pincode);
  
  if (!resolved) {
    logger.warn("[resolvePincodeAuthoritatively] Pincode was not found");
    return null;
  }

  if (!resolved.state || !resolved.postal_district) {
    logger.warn("[resolvePincodeAuthoritatively] Pincode record is missing state or postal district");
    return null;
  }

  const admin_district = applyDistrictOverride(resolved.state, resolved.postal_district);
  
  if (!admin_district) {
    logger.warn("[resolvePincodeAuthoritatively] Pincode record has no administrative district");
    return null;
  }

  console.info("[resolvePincodeAuthoritatively] Pincode resolved", {
    citiesCount: resolved.cities.length,
  });

  return {
    state: resolved.state,
    postal_district: resolved.postal_district,
    admin_district,
    cities: resolved.cities,
  };
}
