import { logger } from './logger';
import axios from "axios";
import redisClient from "../config/redis";

/**
 * Distance Calculator Service
 * Provides Google Routes road distances, including a strict Google-only path
 * for customer clustering. General-purpose legacy callers may use a fallback.
 */

export type DistanceResult = {
  distanceMeters: number;
  distanceKm: number;
  durationSeconds: number;
  durationMinutes: number;
  source: "google" | "fallback";
  polyline?: string;
};

export class GoogleRoutesUnavailableError extends Error {
  readonly statusCode = 503;
  readonly code = "GOOGLE_ROUTES_UNAVAILABLE";

  constructor(message = "Google Routes could not calculate this route") {
    super(message);
    this.name = "GoogleRoutesUnavailableError";
  }
}

// v2 prevents cached Directions API responses from bypassing the Routes API.
const CACHE_PREFIX = "route:dist:v2:";
const GOOGLE_ONLY_CACHE_PREFIX = "route:google-dist:v1:";
const CACHE_TTL_SECONDS = 60 * 60; // 1 hour
const googleRouteInFlight = new Map<string, Promise<DistanceResult>>();

type RoutePoint = { lat: number; lng: number };

function getGoogleRoutesApiKey(): string {
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new GoogleRoutesUnavailableError("Google Routes API key is not configured on the server");
  }
  return apiKey;
}

function googleDistanceCacheKey(origin: RoutePoint, destination: RoutePoint): string {
  const round = (value: number) => Math.round(value * 10000) / 10000;
  return `${GOOGLE_ONLY_CACHE_PREFIX}${round(origin.lat)}:${round(origin.lng)}:${round(destination.lat)}:${round(destination.lng)}`;
}

function durationToSeconds(value: unknown): number {
  const match = String(value || "").match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Number(match[1]) : NaN;
}

/** Strict Google-only routing for workflows that must never display a fallback estimate. */
export async function getGoogleRouteDistance(
  origin: RoutePoint,
  destination: RoutePoint
): Promise<DistanceResult> {
  validateRoutePoint(origin);
  validateRoutePoint(destination);
  const key = googleDistanceCacheKey(origin, destination);
  const cached = await getCachedDistance(key);
  if (isValidGoogleDistance(cached)) return cached;

  const existingRequest = googleRouteInFlight.get(key);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    try {
      const result = await callGoogleRoutes(
        origin.lat,
        origin.lng,
        destination.lat,
        destination.lng,
        getGoogleRoutesApiKey()
      );
      await cacheDistance(key, result);
      return result;
    } catch (error) {
      if (error instanceof GoogleRoutesUnavailableError) throw error;
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      logger.error("[DistanceCalculator] Google-only route calculation failed", {
        status: status || "request_error",
      });
      throw new GoogleRoutesUnavailableError();
    }
  })();
  googleRouteInFlight.set(key, request);

  try {
    return await request;
  } finally {
    if (googleRouteInFlight.get(key) === request) {
      googleRouteInFlight.delete(key);
    }
  }
}

function isValidGoogleDistance(value: unknown): value is DistanceResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<DistanceResult>;
  return result.source === "google" &&
    typeof result.distanceMeters === "number" && Number.isFinite(result.distanceMeters) && result.distanceMeters >= 0 &&
    typeof result.distanceKm === "number" && Number.isFinite(result.distanceKm) && result.distanceKm >= 0 &&
    Math.abs(result.distanceKm - result.distanceMeters / 1000) < 0.000001 &&
    typeof result.durationSeconds === "number" && Number.isFinite(result.durationSeconds) && result.durationSeconds >= 0 &&
    typeof result.durationMinutes === "number" && Number.isFinite(result.durationMinutes) && result.durationMinutes >= 0 &&
    (result.polyline === undefined || typeof result.polyline === "string");
}

/**
 * Calculate real Google driving distances for origin/destination pairs.
 * The strict result never substitutes a straight-line fallback. Google limits
 * each non-transit matrix request to 625 elements, so large inputs are split.
 */
export async function getGoogleRouteDistanceMatrix(
  origins: RoutePoint[],
  destinations: RoutePoint[]
): Promise<Array<Array<DistanceResult | null>>> {
  if (origins.length === 0 || destinations.length === 0) return origins.map(() => []);
  origins.forEach(validateRoutePoint);
  destinations.forEach(validateRoutePoint);

  const apiKey = getGoogleRoutesApiKey();
  const matrix: Array<Array<DistanceResult | null>> = origins.map(() =>
    destinations.map(() => null)
  );
  const pending: Array<{ originIndex: number; destinationIndex: number; cacheKey: string }> = [];

  await Promise.all(origins.flatMap((origin, originIndex) =>
    destinations.map(async (destination, destinationIndex) => {
      const cacheKey = googleDistanceCacheKey(origin, destination);
      const cached = await getCachedDistance(cacheKey);
      if (cached?.source === "google") {
        matrix[originIndex][destinationIndex] = cached;
      } else {
        pending.push({ originIndex, destinationIndex, cacheKey });
      }
    })
  ));

  // One origin and at most 625 destinations per request avoids exceeding the
  // Routes API element cap while minimizing billed route elements.
  for (let originIndex = 0; originIndex < origins.length; originIndex++) {
    const originPending = pending.filter((item) => item.originIndex === originIndex);
    for (let offset = 0; offset < originPending.length; offset += 625) {
      const batch = originPending.slice(offset, offset + 625);
      const batchDestinations = batch.map((item) => destinations[item.destinationIndex]);
      let elements: any[];
      try {
        const response = await axios.post(
          "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix",
          {
            origins: [{ waypoint: { location: { latLng: { latitude: origins[originIndex].lat, longitude: origins[originIndex].lng } } } }],
            destinations: batchDestinations.map((point) => ({
              waypoint: { location: { latLng: { latitude: point.lat, longitude: point.lng } } },
            })),
            travelMode: "DRIVE",
            routingPreference: "TRAFFIC_UNAWARE",
            units: "METRIC",
          },
          {
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": "originIndex,destinationIndex,status,condition,distanceMeters,duration",
            },
            timeout: 20000,
          }
        );
        elements = Array.isArray(response.data) ? response.data : [];
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        logger.error("[DistanceCalculator] Google Routes matrix request failed", {
          status: status || "request_error",
        });
        throw new GoogleRoutesUnavailableError();
      }

      const elementByDestination = new Map<number, any>();
      for (const element of elements) {
        if (Number(element.originIndex) === 0) {
          elementByDestination.set(Number(element.destinationIndex), element);
        }
      }

      const toCache: Array<Promise<void>> = [];
      for (let batchIndex = 0; batchIndex < batch.length; batchIndex++) {
        const item = batch[batchIndex];
        const element = elementByDestination.get(batchIndex);
        if (!element || element.status?.code || element.condition !== "ROUTE_EXISTS") {
          matrix[item.originIndex][item.destinationIndex] = null;
          continue;
        }
        const distanceMeters = Number(element.distanceMeters);
        const durationSeconds = durationToSeconds(element.duration);
        if (!Number.isFinite(distanceMeters) || !Number.isFinite(durationSeconds)) {
          matrix[item.originIndex][item.destinationIndex] = null;
          continue;
        }
        const result: DistanceResult = {
          distanceMeters,
          distanceKm: distanceMeters / 1000,
          durationSeconds,
          durationMinutes: Math.ceil(durationSeconds / 60),
          source: "google",
        };
        matrix[item.originIndex][item.destinationIndex] = result;
        toCache.push(cacheDistance(item.cacheKey, result));
      }
      await Promise.all(toCache);
    }
  }

  return matrix;
}

/** Ask Google to calculate and optimize a complete driving route through stops. */
export async function getGoogleOptimizedRoute(
  depot: RoutePoint,
  stops: Array<RoutePoint & { orderId: string }>
): Promise<{ orderIds: string[]; distanceMeters: number; durationSeconds: number }> {
  validateRoutePoint(depot);
  stops.forEach(validateRoutePoint);
  if (stops.length === 0) return { orderIds: [], distanceMeters: 0, durationSeconds: 0 };
  if (stops.length > 25) {
    throw new GoogleRoutesUnavailableError("Google Routes supports at most 25 intermediate stops per route");
  }

  const optimizeWaypointOrder = stops.length > 1;
  try {
    const response = await axios.post(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        origin: { location: { latLng: { latitude: depot.lat, longitude: depot.lng } } },
        destination: { location: { latLng: { latitude: depot.lat, longitude: depot.lng } } },
        intermediates: stops.map((stop) => ({
          location: { latLng: { latitude: stop.lat, longitude: stop.lng } },
        })),
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
        optimizeWaypointOrder,
        units: "METRIC",
        languageCode: "en-IN",
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": getGoogleRoutesApiKey(),
          "X-Goog-FieldMask": optimizeWaypointOrder
            ? "routes.distanceMeters,routes.duration,routes.optimizedIntermediateWaypointIndex"
            : "routes.distanceMeters,routes.duration",
        },
        timeout: 20000,
      }
    );

    const route = response.data?.routes?.[0];
    const distanceMeters = Number(route?.distanceMeters);
    const durationSeconds = durationToSeconds(route?.duration);
    if (!route || !Number.isFinite(distanceMeters) || !Number.isFinite(durationSeconds)) {
      throw new Error("Google Routes returned no usable route");
    }

    let orderIds = stops.map((stop) => stop.orderId);
    if (optimizeWaypointOrder) {
      const indexes = route.optimizedIntermediateWaypointIndex;
      if (!Array.isArray(indexes) || indexes.length !== stops.length) {
        throw new Error("Google Routes omitted the optimized stop order");
      }
      orderIds = indexes.map((index: number) => {
        if (!Number.isInteger(index) || index < 0 || index >= stops.length) {
          throw new Error("Google Routes returned an invalid stop order");
        }
        return stops[index].orderId;
      });
    }

    return { orderIds, distanceMeters, durationSeconds };
  } catch (error) {
    if (error instanceof GoogleRoutesUnavailableError) throw error;
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    logger.error("[DistanceCalculator] Google optimized route request failed", {
      status: status || "request_error",
    });
    throw new GoogleRoutesUnavailableError();
  }
}

function validateRoutePoint(point: RoutePoint): void {
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng) ||
      point.lat < -90 || point.lat > 90 || point.lng < -180 || point.lng > 180) {
    throw new GoogleRoutesUnavailableError("Route contains an invalid coordinate");
  }
}

/**
 * Calculate road distance between two coordinates
 * Uses Google Routes API with Redis caching
 */
export async function getRouteDistance(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<DistanceResult> {
  // Round coordinates to 3 decimal places for cache key (~111m precision)
  const roundedOriginLat = Math.round(originLat * 1000) / 1000;
  const roundedOriginLng = Math.round(originLng * 1000) / 1000;
  const roundedDestLat = Math.round(destLat * 1000) / 1000;
  const roundedDestLng = Math.round(destLng * 1000) / 1000;

  const cacheKey = `${CACHE_PREFIX}${roundedOriginLat}:${roundedOriginLng}:${roundedDestLat}:${roundedDestLng}`;

  // Check cache first
  const cached = await getCachedDistance(cacheKey);
  if (cached) {
    return cached;
  }

  // Prefer a server-only Routes key when configured; retain the existing key
  // as a backwards-compatible fallback for this monorepo setup.
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;

  // Try Google Routes API
  if (apiKey) {
    try {
      const result = await callGoogleRoutes(
        originLat,
        originLng,
        destLat,
        destLng,
        apiKey
      );

      // Cache the result
      await cacheDistance(cacheKey, result);

      return result;
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      logger.warn("[DistanceCalculator] Google Routes API unavailable; using distance fallback", {
        status: status || "request_error",
      });
      // Fall through to fallback
    }
  }

  // Fallback: Haversine × 1.3 (road distance is typically 30% more than straight-line in India)
  const fallbackResult = calculateFallbackDistance(
    originLat,
    originLng,
    destLat,
    destLng
  );

  // Cache the fallback result (shorter TTL since it's less accurate)
  await cacheDistance(cacheKey, fallbackResult, 60 * 15); // 15 minutes

  return fallbackResult;
}

/**
 * Call Google Routes API. The key stays out of the quote payload and logs.
 */
async function callGoogleRoutes(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number,
  apiKey: string
): Promise<DistanceResult> {
  const response = await axios.post(
    "https://routes.googleapis.com/directions/v2:computeRoutes",
    {
      origin: {
        location: { latLng: { latitude: originLat, longitude: originLng } },
      },
      destination: {
        location: { latLng: { latitude: destLat, longitude: destLng } },
      },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
      computeAlternativeRoutes: false,
      units: "METRIC",
      languageCode: "en-IN",
    },
    {
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline",
      },
      timeout: 10000,
    }
  );

  const route = response.data?.routes?.[0];
  if (!route || !Number.isFinite(Number(route.distanceMeters))) {
    throw new Error("Google Routes returned no usable route");
  }

  const durationSeconds = Number.parseFloat(String(route.duration || ""));
  if (!Number.isFinite(durationSeconds)) {
    throw new Error("Google Routes returned an invalid route duration");
  }
  const distanceMeters = Number(route.distanceMeters);

  return {
    distanceMeters,
    distanceKm: distanceMeters / 1000,
    durationSeconds,
    durationMinutes: Math.ceil(durationSeconds / 60),
    source: "google",
    polyline: route.polyline?.encodedPolyline,
  };
}

/**
 * Calculate fallback distance using Haversine × 1.3
 */
function calculateFallbackDistance(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): DistanceResult {
  // Haversine straight-line distance
  const straightLineMeters = haversineDistance(
    originLat,
    originLng,
    destLat,
    destLng
  );

  // Road distance is typically 30% more in India
  const roadDistanceMeters = straightLineMeters * 1.3;

  // Estimate duration: 25 km/h average in Indian city traffic
  const avgSpeedMps = (25 * 1000) / 3600;
  const durationSeconds = Math.floor(roadDistanceMeters / avgSpeedMps);

  return {
    distanceMeters: Math.floor(roadDistanceMeters),
    distanceKm: Math.floor(roadDistanceMeters) / 1000,
    durationSeconds,
    durationMinutes: Math.ceil(durationSeconds / 60),
    source: "fallback",
  };
}

/**
 * Haversine distance calculation
 * @returns Distance in meters
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Cache distance result in Redis
 */
async function cacheDistance(
  key: string,
  result: DistanceResult,
  ttlSeconds: number = CACHE_TTL_SECONDS
): Promise<void> {
  if (!redisClient) return;
  try {
    await redisClient.set(key, JSON.stringify(result), { EX: ttlSeconds });
  } catch (error) {
    // Silently fail - caching is not critical
    logger.warn("[DistanceCalculator] Failed to cache distance:", error);
  }
}

/**
 * Get cached distance from Redis
 */
async function getCachedDistance(key: string): Promise<DistanceResult | null> {
  if (!redisClient) return null;
  try {
    const raw = await redisClient.get(key);
    if (!raw) return null;

    return JSON.parse(raw) as DistanceResult;
  } catch (error) {
    // Silently fail - caching is not critical
    logger.warn("[DistanceCalculator] Failed to get cached distance:", error);
    return null;
  }
}

/**
 * Calculate distance matrix for multiple origins/destinations
 * Useful for route optimization
 */
export async function getDistanceMatrix(
  origins: Array<{ lat: number; lng: number }>,
  destinations: Array<{ lat: number; lng: number }>
): Promise<Array<Array<DistanceResult>>> {
  const matrix: Array<Array<DistanceResult>> = [];

  for (let i = 0; i < origins.length; i++) {
    const row: Array<DistanceResult> = [];
    for (let j = 0; j < destinations.length; j++) {
      const result = await getRouteDistance(
        origins[i].lat,
        origins[i].lng,
        destinations[j].lat,
        destinations[j].lng
      );
      row.push(result);
    }
    matrix.push(row);
  }

  return matrix;
}

/**
 * Batch calculate distances (parallel processing)
 */
export async function batchGetRouteDistance(
  pairs: Array<{
    originLat: number;
    originLng: number;
    destLat: number;
    destLng: number;
  }>
): Promise<DistanceResult[]> {
  const promises = pairs.map((pair) =>
    getRouteDistance(pair.originLat, pair.originLng, pair.destLat, pair.destLng)
  );

  return Promise.all(promises);
}

export default {
  getRouteDistance,
  getGoogleRouteDistance,
  getGoogleRouteDistanceMatrix,
  getGoogleOptimizedRoute,
  haversineDistance,
  getDistanceMatrix,
  batchGetRouteDistance,
};
