import {
  assertDeliveryServiceability,
  DeliveryServiceabilityError,
  MAX_DELIVERY_ROAD_DISTANCE_KM,
} from "../deliveryServiceability";

describe("approved delivery road-distance serviceability", () => {
  it("accepts Google road distances at and below the 200 km limit", () => {
    expect(() => assertDeliveryServiceability({ distanceKm: 0, source: "google" })).not.toThrow();
    expect(() => assertDeliveryServiceability({ distanceKm: MAX_DELIVERY_ROAD_DISTANCE_KM, source: "google" })).not.toThrow();
    expect(() => assertDeliveryServiceability({ distanceKm: 199.99, source: "google" })).not.toThrow();
  });

  it("rejects distances above the approved road-distance limit", () => {
    expect(() => assertDeliveryServiceability({ distanceKm: 200.01, source: "google" })).toThrow(
      expect.objectContaining<Partial<DeliveryServiceabilityError>>({
        code: "OUT_OF_SERVICE_RANGE",
        statusCode: 400,
      }),
    );
  });

  it("rejects an estimated fallback instead of using it for eligibility", () => {
    expect(() => assertDeliveryServiceability({ distanceKm: 2, source: "fallback" })).toThrow(
      expect.objectContaining<Partial<DeliveryServiceabilityError>>({
        code: "ROUTE_PROVIDER_UNAVAILABLE",
        statusCode: 503,
      }),
    );
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0.01])(
    "rejects invalid provider distance %s",
    (distance) => {
      expect(() => assertDeliveryServiceability({ distanceKm: distance, source: "google" })).toThrow(
        expect.objectContaining<Partial<DeliveryServiceabilityError>>({
          code: "INVALID_ROAD_DISTANCE",
          statusCode: 502,
        }),
      );
    },
  );
});
