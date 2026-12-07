export const MAX_DELIVERY_ROAD_DISTANCE_KM = 200;

export type RoadDistanceSource = "google" | "fallback";
export type GoogleRoadDistanceResult = {
  distanceKm: number;
  source: RoadDistanceSource;
};

export class DeliveryServiceabilityError extends Error {
  readonly statusCode: number;
  readonly code: "ROUTE_PROVIDER_UNAVAILABLE" | "INVALID_ROAD_DISTANCE" | "OUT_OF_SERVICE_RANGE";

  constructor(
    code: DeliveryServiceabilityError["code"],
    message: string,
    statusCode: number,
  ) {
    super(message);
    this.name = "DeliveryServiceabilityError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Enforce the approved customer delivery serviceability policy.
 * Google road distance is required for both eligibility and fee calculation;
 * an estimated Haversine result must never make a quote/order eligible.
 */
export function assertDeliveryServiceability(
  result: GoogleRoadDistanceResult,
): void {
  if (result.source !== "google") {
    throw new DeliveryServiceabilityError(
      "ROUTE_PROVIDER_UNAVAILABLE",
      "Unable to verify delivery distance right now",
      503,
    );
  }

  if (!Number.isFinite(result.distanceKm) || result.distanceKm < 0) {
    throw new DeliveryServiceabilityError(
      "INVALID_ROAD_DISTANCE",
      "Unable to verify delivery distance",
      502,
    );
  }

  if (result.distanceKm > MAX_DELIVERY_ROAD_DISTANCE_KM) {
    throw new DeliveryServiceabilityError(
      "OUT_OF_SERVICE_RANGE",
      `Delivery is unavailable beyond ${MAX_DELIVERY_ROAD_DISTANCE_KM} km by road`,
      400,
    );
  }
}
