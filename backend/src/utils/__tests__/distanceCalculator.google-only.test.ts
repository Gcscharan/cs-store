const mockPost = jest.fn();
const mockGet = jest.fn();
const mockSet = jest.fn();

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    post: (...args: unknown[]) => mockPost(...args),
    isAxiosError: () => false,
  },
}));

jest.mock("../../config/redis", () => ({
  __esModule: true,
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    set: (...args: unknown[]) => mockSet(...args),
  },
}));

jest.mock("../logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

import {
  getGoogleRouteDistance,
  GoogleRoutesUnavailableError,
} from "../distanceCalculator";
import { DISPATCH_WAREHOUSE } from "../../config/warehouse";

describe("strict Google road distance", () => {
  const previousRoutesKey = process.env.GOOGLE_ROUTES_API_KEY;
  const previousMapsKey = process.env.GOOGLE_MAPS_API_KEY;
  const destination = { lat: 17.2, lng: 80.7 };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.GOOGLE_ROUTES_API_KEY = "test-routes-key";
    delete process.env.GOOGLE_MAPS_API_KEY;
    mockGet.mockResolvedValue(null);
    mockSet.mockResolvedValue("OK");
  });

  afterAll(() => {
    if (previousRoutesKey === undefined) delete process.env.GOOGLE_ROUTES_API_KEY;
    else process.env.GOOGLE_ROUTES_API_KEY = previousRoutesKey;
    if (previousMapsKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY;
    else process.env.GOOGLE_MAPS_API_KEY = previousMapsKey;
  });

  it("uses the approved canonical warehouse origin", () => {
    expect(DISPATCH_WAREHOUSE).toMatchObject({
      name: "Boya Bazar, Tiruvuru",
      lat: 17.0956,
      lng: 80.6089,
      pincode: "521235",
    });
  });

  it("returns a Google road route and caches only that provider result", async () => {
    mockPost.mockResolvedValue({
      data: { routes: [{ distanceMeters: 12_345, duration: "900s", polyline: { encodedPolyline: "route" } }] },
    });

    const result = await getGoogleRouteDistance(DISPATCH_WAREHOUSE, destination);

    expect(result).toMatchObject({
      distanceMeters: 12_345,
      distanceKm: 12.345,
      durationSeconds: 900,
      durationMinutes: 15,
      source: "google",
      polyline: "route",
    });
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockSet).toHaveBeenCalledWith(
      expect.stringContaining("route:google-dist:v1:17.0956:80.6089:17.2:80.7"),
      expect.any(String),
      { EX: 3600 },
    );
  });

  it("uses a cached Google road result without an external request", async () => {
    mockGet.mockResolvedValue(JSON.stringify({
      distanceMeters: 25_000,
      distanceKm: 25,
      durationSeconds: 1800,
      durationMinutes: 30,
      source: "google",
    }));

    await expect(getGoogleRouteDistance(DISPATCH_WAREHOUSE, destination)).resolves.toMatchObject({
      distanceKm: 25,
      source: "google",
    });
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("rejects missing provider configuration without estimating distance", async () => {
    delete process.env.GOOGLE_ROUTES_API_KEY;
    delete process.env.GOOGLE_MAPS_API_KEY;

    await expect(getGoogleRouteDistance(DISPATCH_WAREHOUSE, destination)).rejects.toBeInstanceOf(
      GoogleRoutesUnavailableError,
    );
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("rejects provider failures rather than returning Haversine fallback", async () => {
    mockPost.mockRejectedValue(new Error("provider unavailable"));

    await expect(getGoogleRouteDistance(DISPATCH_WAREHOUSE, destination)).rejects.toMatchObject({
      name: "GoogleRoutesUnavailableError",
      code: "GOOGLE_ROUTES_UNAVAILABLE",
      statusCode: 503,
    });
    expect(mockSet).not.toHaveBeenCalled();
  });

  it("rejects malformed provider responses rather than returning an estimate", async () => {
    mockPost.mockResolvedValue({ data: { routes: [] } });

    await expect(getGoogleRouteDistance(DISPATCH_WAREHOUSE, destination)).rejects.toMatchObject({
      code: "GOOGLE_ROUTES_UNAVAILABLE",
    });
    expect(mockSet).not.toHaveBeenCalled();
  });
});
