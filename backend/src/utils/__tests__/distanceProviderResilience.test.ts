import axios from "axios";
import redisClient from "../../config/redis";
import {
  getGoogleRouteDistance,
  GoogleRoutesUnavailableError,
} from "../distanceCalculator";

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    isAxiosError: (error: unknown) => Boolean((error as any)?.isAxiosError),
  },
}));

jest.mock("../../config/redis", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    set: jest.fn(),
  },
}));

const mockAxiosPost = axios.post as jest.MockedFunction<typeof axios.post>;
const mockRedisGet = redisClient.get as jest.MockedFunction<typeof redisClient.get>;
const mockRedisSet = redisClient.set as jest.MockedFunction<typeof redisClient.set>;

const origin = { lat: 17.0956, lng: 80.6089 };
const destination = { lat: 17.11, lng: 80.63 };
const googleResponse = {
  data: {
    routes: [{ distanceMeters: 4200, duration: "600s", polyline: { encodedPolyline: "route" } }],
  },
} as any;

describe("Google road-distance provider resilience", () => {
  const previousRoutesKey = process.env.GOOGLE_ROUTES_API_KEY;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    process.env.GOOGLE_ROUTES_API_KEY = "test-routes-key";
    mockRedisGet.mockResolvedValue(null as any);
    mockRedisSet.mockResolvedValue("OK" as any);
    mockAxiosPost.mockResolvedValue(googleResponse);
  });

  afterAll(() => {
    if (previousRoutesKey === undefined) delete process.env.GOOGLE_ROUTES_API_KEY;
    else process.env.GOOGLE_ROUTES_API_KEY = previousRoutesKey;
  });

  it("uses Google after a Redis read failure and tolerates cache write failure", async () => {
    mockRedisGet.mockRejectedValueOnce(new Error("redis unavailable"));
    mockRedisSet.mockRejectedValueOnce(new Error("redis unavailable"));

    await expect(getGoogleRouteDistance(origin, destination)).resolves.toMatchObject({
      source: "google",
      distanceMeters: 4200,
      distanceKm: 4.2,
    });
    expect(mockAxiosPost).toHaveBeenCalledTimes(1);
    expect(mockAxiosPost.mock.calls[0][2]?.headers).toMatchObject({
      "X-Goog-Api-Key": "test-routes-key",
    });
  });

  it("serves a valid Google cache hit without calling the provider", async () => {
    mockRedisGet.mockResolvedValueOnce(JSON.stringify({
      distanceMeters: 4200,
      distanceKm: 4.2,
      durationSeconds: 600,
      durationMinutes: 10,
      source: "google",
      polyline: "cached-route",
    }) as any);

    await expect(getGoogleRouteDistance(origin, destination)).resolves.toMatchObject({
      source: "google",
      distanceMeters: 4200,
      polyline: "cached-route",
    });
    expect(mockAxiosPost).not.toHaveBeenCalled();
  });

  it("sets a bounded TTL and recalculates after an expired cache miss", async () => {
    mockRedisGet.mockResolvedValue(null as any);

    await getGoogleRouteDistance(origin, destination);
    await getGoogleRouteDistance(origin, destination);

    expect(mockAxiosPost).toHaveBeenCalledTimes(2);
    expect(mockRedisSet).toHaveBeenCalledTimes(2);
    expect(mockRedisSet.mock.calls[0][2]).toMatchObject({ EX: expect.any(Number) });
    expect(mockRedisSet.mock.calls[0][2].EX).toBeGreaterThan(0);
  });

  it.each([
    "{not-json",
    JSON.stringify({ source: "google", distanceMeters: "unknown", distanceKm: NaN }),
    JSON.stringify({ source: "fallback", distanceMeters: 1, distanceKm: 0.001 }),
  ])("ignores malformed/non-Google cached result %s", async (cachedValue) => {
    mockRedisGet.mockResolvedValueOnce(cachedValue as any);

    await expect(getGoogleRouteDistance(origin, destination)).resolves.toMatchObject({
      source: "google",
      distanceMeters: 4200,
    });
    expect(mockAxiosPost).toHaveBeenCalledTimes(1);
  });

  it("coalesces identical simultaneous cache misses into one provider request", async () => {
    let resolveProvider!: (value: any) => void;
    mockAxiosPost.mockReturnValueOnce(new Promise((resolve) => { resolveProvider = resolve; }) as any);

    const first = getGoogleRouteDistance(origin, destination);
    const second = getGoogleRouteDistance(origin, destination);
    await Promise.resolve();
    resolveProvider(googleResponse);

    const results = await Promise.all([first, second]);
    expect(results).toHaveLength(2);
    expect(results.every((result) => result.source === "google")).toBe(true);
    expect(mockAxiosPost).toHaveBeenCalledTimes(1);
  });

  it("rejects malformed provider responses rather than estimating a route", async () => {
    mockAxiosPost.mockResolvedValueOnce({ data: { routes: [] } } as any);

    await expect(getGoogleRouteDistance(origin, destination)).rejects.toBeInstanceOf(
      GoogleRoutesUnavailableError,
    );
    expect(mockRedisSet).not.toHaveBeenCalled();
  });

  it("rejects invalid coordinates before cache or provider access", async () => {
    await expect(getGoogleRouteDistance({ lat: 999, lng: 0 }, destination)).rejects.toThrow();
    expect(mockRedisGet).not.toHaveBeenCalled();
    expect(mockAxiosPost).not.toHaveBeenCalled();
  });
});
