import { logger } from './logger';
import type { IAddress } from "../models/User";
import { DISPATCH_WAREHOUSE } from "../config/warehouse";
import { assertDeliveryServiceability } from "../domains/operations/services/deliveryServiceability";
import { DELIVERY_FREE_THRESHOLD } from "../domains/operations/services/deliveryPricingService";
import { getGoogleRouteDistance } from "./distanceCalculator";

// Admin's warehouse address (Boya Bazar, Tiruvuru, Krishna District)
// Pincode: 521235
// Accurate GPS coordinates for Boya Bazar, Tiruvuru
const ADMIN_ADDRESS: IAddress = {
  _id: "admin-address" as any,
  name: "Admin Warehouse",
  phone: "",
  label: "Boya Bazar, Tiruvuru",
  pincode: "521235",
  city: "Tiruvuru",
  state: "Andhra Pradesh",
  postal_district: "Krishna",
  admin_district: "NTR",
  addressLine: "Boya Bazar, Tiruvuru, Krishna District, Andhra Pradesh - 521235",
  lat: DISPATCH_WAREHOUSE.lat,
  lng: DISPATCH_WAREHOUSE.lng,
  isDefault: true,
};

// Delivery fee configuration - Swiggy/Zomato style pricing
const DELIVERY_CONFIG = {
  FREE_DELIVERY_THRESHOLD: DELIVERY_FREE_THRESHOLD,
  MAX_DELIVERY_FEE: 150,        // Cap delivery fee at ₹150 for dev/testing
  // New distance-based pricing tiers
  BASE_FEE_0_2_KM: 25,        // ₹25 for up to 2 km
  BASE_FEE_2_6_KM_MIN: 35,    // ₹35 minimum for 2-6 km range
  BASE_FEE_2_6_KM_MAX: 60,    // ₹60 maximum for 2-6 km range
  BASE_FEE_BEYOND_6_KM: 60,   // ₹60 base for beyond 6 km
  EXTRA_KM_RATE: 8,           // ₹8 per extra km beyond 6 km
};

export const FREE_DELIVERY_THRESHOLD = DELIVERY_CONFIG.FREE_DELIVERY_THRESHOLD;

/**
 * Validate that address has valid coordinates
 * @param address Address to validate
 * @returns { isValid: boolean, error?: string }
 */
export function validateAddressCoordinates(address: IAddress): { isValid: boolean; error?: string } {
  if (!address) {
    return { isValid: false, error: 'Address is required' };
  }

  const lat = address.lat;
  const lng = address.lng;

  // STRICT validation: must be finite numbers
  // null, undefined, NaN, Infinity are all rejected
  // Note: 0 is valid (equator/prime meridian)
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    return { isValid: false, error: 'Address coordinates are missing' };
  }

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { isValid: false, error: 'Address coordinates are invalid' };
  }

  // Validate coordinates are within India bounds
  const isInIndia = lat >= 6 && lat <= 37 && lng >= 68 && lng <= 98;
  if (!isInIndia) {
    return { isValid: false, error: 'Address coordinates are outside the supported delivery area' };
  }

  return { isValid: true };
}

/**
 * Calculate the distance between two coordinates using Haversine formula
 * @param lat1 Latitude of first point
 * @param lng1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lng2 Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateHaversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLng = (lng2 - lng1) * (Math.PI / 180);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 100) / 100; // Round to 2 decimal places
}

/**
 * Calculate delivery fee based on road distance and order amount
 * Uses Google Routes API for accurate road distance
 * Requires Google Routes road distance; no estimate fallback is used.
 * @param userAddress User's delivery address (must have valid saved coordinates)
 * @param qualifyingSubtotal Product subtotal after discount and tax; excludes delivery
 * @returns Delivery fee details
 * @throws Error if coordinates are invalid
 */
export async function calculateDeliveryFee(
  userAddress: IAddress,
  qualifyingSubtotal: number
): Promise<{
  distance: number;
  baseFee: number;
  distanceFee: number;
  totalFee: number;
  isFreeDelivery: boolean;
  finalFee: number;
  distanceFrom: string;
  coordsSource: 'saved';
  distanceSource: 'google';
  distanceMeters: number;
  durationMinutes: number;
  error?: string;
}> {
  // STEP 1: Validate saved coordinates (NO re-geocoding)
  const coordValidation = validateAddressCoordinates(userAddress);
  
  if (!coordValidation.isValid) {
    const err: any = new Error(coordValidation.error || 'Invalid address coordinates');
    err.statusCode = 400;
    throw err;
  }

  const amountForFreeDelivery = Number(qualifyingSubtotal);
  if (!Number.isFinite(amountForFreeDelivery) || amountForFreeDelivery < 0) {
    const err: any = new Error('Product total for delivery eligibility must be a non-negative amount');
    err.statusCode = 400;
    throw err;
  }

  // Strict Google-only route calculation. Provider/cache failure is a quote
  // failure and must never fall through to an estimated distance.
  const routeResult = await getGoogleRouteDistance(
    { lat: DISPATCH_WAREHOUSE.lat, lng: DISPATCH_WAREHOUSE.lng },
    { lat: userAddress.lat, lng: userAddress.lng },
  );
  assertDeliveryServiceability(routeResult);

  // Road distance in kilometers
  const distance = routeResult.distanceKm;

  logger.info('Delivery quote distance resolved', {
    distanceKm: distance,
    distanceSource: routeResult.source,
    durationMinutes: routeResult.durationMinutes,
  });

  // STEP 3: Validate distance
  if (isNaN(distance) || distance < 0) {
    const err: any = new Error('Invalid distance calculation');
    err.statusCode = 500;
    throw err;
  }

  // Check if order qualifies for free delivery
  const isFreeDelivery = amountForFreeDelivery >= DELIVERY_CONFIG.FREE_DELIVERY_THRESHOLD;

  if (isFreeDelivery) {
    logger.info('Free delivery threshold reached');
    return {
      distance: distance,
      baseFee: 0,
      distanceFee: 0,
      totalFee: 0,
      isFreeDelivery: true,
      finalFee: 0,
      distanceFrom: `${distance.toFixed(2)} km from Tiruvuru (road distance)`,
      coordsSource: 'saved',
      distanceSource: 'google',
      distanceMeters: routeResult.distanceMeters,
      durationMinutes: routeResult.durationMinutes,
    };
  }

  // Calculate delivery fee based on road distance - Swiggy/Zomato style
  let deliveryFee: number;
  
  if (distance <= 2) {
    // Up to 2 km: ₹25
    deliveryFee = DELIVERY_CONFIG.BASE_FEE_0_2_KM;
    logger.info(`📍 [Backend] Distance: ${distance.toFixed(2)} km (≤2 km) → Base Fee: ₹${deliveryFee}`);
    
  } else if (distance <= 6) {
    // 2 to 6 km: ₹35 to ₹60 (progressive increase)
    // Linear interpolation: ₹35 at 2km → ₹60 at 6km
    const progressInRange = (distance - 2) / 4; // 0 to 1
    deliveryFee = DELIVERY_CONFIG.BASE_FEE_2_6_KM_MIN + 
                  (progressInRange * (DELIVERY_CONFIG.BASE_FEE_2_6_KM_MAX - DELIVERY_CONFIG.BASE_FEE_2_6_KM_MIN));
    deliveryFee = Math.round(deliveryFee); // Round to nearest rupee
    logger.info(`📍 [Backend] Distance: ${distance.toFixed(2)} km (2-6 km) → Progressive Fee: ₹${deliveryFee}`);
    
  } else {
    // Beyond 6 km: ₹60 + ₹8 per extra km
    const extraDistance = distance - 6;
    deliveryFee = DELIVERY_CONFIG.BASE_FEE_BEYOND_6_KM + (extraDistance * DELIVERY_CONFIG.EXTRA_KM_RATE);
    deliveryFee = Math.round(deliveryFee); // Round to nearest rupee
    logger.info(`📍 [Backend] Distance: ${distance.toFixed(2)} km (>6 km) → ₹60 + (${extraDistance.toFixed(2)} km × ₹8) = ₹${deliveryFee}`);
  }

  logger.info(`💰 [Backend] Final Delivery Fee: ₹${deliveryFee} (road distance)`);

  // Cap delivery fee to prevent absurd charges from wrong coordinates
  const cappedFee = Math.min(deliveryFee, DELIVERY_CONFIG.MAX_DELIVERY_FEE);
  if (cappedFee < deliveryFee) {
    logger.warn(`⚠️ [Backend] Delivery fee capped: ₹${deliveryFee} → ₹${cappedFee}`);
  }

  return {
    distance: distance,
    baseFee: cappedFee,
    distanceFee: 0,
    totalFee: cappedFee,
    isFreeDelivery: false,
    finalFee: cappedFee,
    distanceFrom: `${distance.toFixed(2)} km from Tiruvuru (road distance)`,
    coordsSource: 'saved',
      distanceSource: 'google',
    distanceMeters: routeResult.distanceMeters,
    durationMinutes: routeResult.durationMinutes,
  };
}

/**
 * Get admin's default address
 * @returns Admin's address
 */
export function getAdminAddress(): IAddress {
  return ADMIN_ADDRESS;
}

/**
 * Check if delivery is available to a specific pincode
 * @param pincode Target pincode
 * @returns Whether delivery is available
 */
export function isDeliveryAvailable(pincode: string): boolean {
  // For now, we'll allow delivery to all pincodes
  // You can add specific pincode restrictions here
  return true;
}

/**
 * Get delivery fee breakdown for display
 * @param userAddress User's delivery address
 * @param qualifyingSubtotal Product subtotal after discount and tax; excludes delivery
 * @returns Formatted delivery fee information
 */
export async function getDeliveryFeeBreakdown(
  userAddress: IAddress,
  qualifyingSubtotal: number
): Promise<{
  distance: string;
  baseFee: string;
  distanceFee: string;
  totalFee: string;
  isFreeDelivery: boolean;
  finalFee: string;
  message: string;
  distanceFrom: string;
}> {
  const feeDetails = await calculateDeliveryFee(userAddress, qualifyingSubtotal);

  return {
    distance: `${feeDetails.distance} km`,
    baseFee: `₹${feeDetails.baseFee}`,
    distanceFee: `₹${feeDetails.distanceFee}`,
    totalFee: `₹${feeDetails.totalFee}`,
    isFreeDelivery: feeDetails.isFreeDelivery,
    finalFee: `₹${feeDetails.finalFee}`,
    message: feeDetails.isFreeDelivery
      ? "Free delivery on orders above ₹2000"
      : `Distance: ${feeDetails.distanceFrom} — Delivery charge: ₹${feeDetails.finalFee}`,
    distanceFrom: feeDetails.distanceFrom,
  };
}
