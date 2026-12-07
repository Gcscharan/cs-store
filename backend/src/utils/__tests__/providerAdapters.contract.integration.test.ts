import http from "http";
import { AddressInfo } from "net";
import axios, { AxiosAdapter, AxiosResponse } from "axios";
import { Writable } from "stream";

jest.mock("cloudinary", () => ({
  v2: {
    config: jest.fn(),
    url: jest.fn((id: string) => `https://fixture.invalid/${id}`),
    uploader: {
      upload_stream: jest.fn((options: any, callback: (error: any, result?: any) => void) => new Writable({
        write(_chunk, _encoding, done) { done(); },
        final(done) {
          callback(null, { secure_url: "https://fixture.invalid/products/item.jpg", public_id: "products/item", width: 320, height: 200, duration: 3.5 });
          done();
        },
      })),
    },
  },
}));

const cache = new Map<string, string>();
jest.mock("../../config/redis", () => ({
  __esModule: true,
  default: {
    get: async (key: string) => cache.get(key) ?? null,
    set: async (key: string, value: string) => { cache.set(key, value); return "OK"; },
  },
}));

type CapturedRequest = { url: string; method: string; headers: http.IncomingHttpHeaders; body: any };
let server: http.Server;
let baseUrl: string;
let captured: CapturedRequest[];
let fixture: (request: CapturedRequest, response: http.ServerResponse) => void;
let originalAdapter: AxiosAdapter;

function json(response: http.ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
}

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => {
      let body: any;
      try { body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined; } catch { body = undefined; }
      const request = { url: `${req.url || ""}`, method: req.method || "GET", headers: req.headers, body };
      captured.push(request);
      fixture(request, res);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

beforeEach(() => {
  captured = [];
  cache.clear();
  originalAdapter = axios.defaults.adapter as AxiosAdapter;
  // Keep the application adapter intact while routing its formed request to a
  // loopback HTTP fixture. The original provider host is carried in a header.
  axios.defaults.adapter = async (config): Promise<AxiosResponse> => {
    const target = new URL(axios.getUri(config), "http://provider-contract.invalid");
    const headers = Object.fromEntries(Object.entries(config.headers as any)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)]));
    headers["x-contract-original-host"] = target.host;
    const data = typeof config.data === "string" ? config.data : JSON.stringify(config.data);
    const result = await new Promise<{ status: number; data: string; headers: http.IncomingHttpHeaders }>((resolve, reject) => {
      const req = http.request(`${baseUrl}${target.pathname}${target.search}`, {
        method: config.method?.toUpperCase(), headers, timeout: config.timeout,
      }, (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
        res.on("end", () => resolve({ status: res.statusCode || 200, data: Buffer.concat(chunks).toString("utf8"), headers: res.headers }));
      });
      req.on("timeout", () => req.destroy(Object.assign(new Error("timeout"), { code: "ECONNABORTED" })));
      req.on("error", reject);
      if (data && config.method?.toLowerCase() !== "get") req.write(data);
      req.end();
    });
    let parsed: any = result.data;
    try { parsed = JSON.parse(result.data); } catch { /* preserve text body */ }
    return { data: parsed, status: result.status, statusText: String(result.status), headers: result.headers, config, request: {} };
  };
});

afterEach(() => { axios.defaults.adapter = originalAdapter; });
afterAll(async () => { await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve())); });

describe("provider adapter loopback contracts", () => {
  test("Google Routes sends the Directions v2 contract, parses the route and caches success", async () => {
    process.env.GOOGLE_ROUTES_API_KEY = "loopback-test-key";
    fixture = (_req, res) => json(res, 200, { routes: [{ distanceMeters: 7250, duration: "620s", polyline: { encodedPolyline: "loopback-polyline" } }] });
    const { getGoogleRouteDistance } = await import("../distanceCalculator");
    const first = await getGoogleRouteDistance({ lat: 17.0956, lng: 80.6089 }, { lat: 17.2, lng: 80.7 });
    const second = await getGoogleRouteDistance({ lat: 17.0956, lng: 80.6089 }, { lat: 17.2, lng: 80.7 });
    expect(first).toEqual({ distanceMeters: 7250, distanceKm: 7.25, durationSeconds: 620, durationMinutes: 11, source: "google", polyline: "loopback-polyline" });
    expect(second).toEqual(first);
    expect(captured).toHaveLength(1);
    expect(captured[0].url).toBe("/directions/v2:computeRoutes");
    expect(captured[0].headers["x-contract-original-host"]).toBe("routes.googleapis.com");
    expect(captured[0].headers["x-goog-api-key"]).toBe("loopback-test-key");
    expect(captured[0].headers["x-goog-fieldmask"]).toContain("routes.distanceMeters");
    expect(captured[0].body.travelMode).toBe("DRIVE");
  });

  test("Google Routes timeout rejects strict routing and does not cache the failure", async () => {
    process.env.GOOGLE_ROUTES_API_KEY = "loopback-test-key";
    fixture = (_req, res) => { setTimeout(() => json(res, 200, { routes: [{ distanceMeters: 900, duration: "60s" }] }), 150); };
    const { getGoogleRouteDistance, GoogleRoutesUnavailableError } = await import("../distanceCalculator");
    // Keep the adapter's actual timeout behavior bounded while retaining a
    // delayed local provider response.
    const adapter = axios.defaults.adapter as AxiosAdapter;
    axios.defaults.adapter = (config) => adapter({ ...config, timeout: 30 });
    const origin = { lat: 17.01, lng: 80.01 };
    const destination = { lat: 17.11, lng: 80.11 };
    await expect(getGoogleRouteDistance(origin, destination)).rejects.toBeInstanceOf(GoogleRoutesUnavailableError);
    fixture = (_req, res) => json(res, 503, { error: "fixture unavailable" });
    await expect(getGoogleRouteDistance(origin, destination)).rejects.toBeInstanceOf(GoogleRoutesUnavailableError);
    expect(captured).toHaveLength(2);
  });

  test("delivery fee calculation fails closed when Google road distance is unavailable", async () => {
    process.env.GOOGLE_ROUTES_API_KEY = "loopback-test-key";
    fixture = (_req, res) => json(res, 503, { error: "fixture unavailable" });
    const { calculateDeliveryFee } = await import("../deliveryFeeCalculator");
    await expect(calculateDeliveryFee({ lat: 17.10, lng: 80.61 } as any, 300))
      .rejects.toMatchObject({ statusCode: 503, code: "GOOGLE_ROUTES_UNAVAILABLE" });
    expect(captured).toHaveLength(1);
  });

  test("Google geocoding parses India address components and caches the result", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "loopback-geocode-key";
    fixture = (_req, res) => json(res, 200, { status: "OK", results: [{
      formatted_address: "Boya Bazar, Andhra Pradesh, India", geometry: { location: { lat: 17.0956, lng: 80.6089 } },
      address_components: [
        { long_name: "521235", short_name: "521235", types: ["postal_code"] },
        { long_name: "Boya Bazar", short_name: "Boya Bazar", types: ["locality"] },
        { long_name: "Andhra Pradesh", short_name: "AP", types: ["administrative_area_level_1"] },
        { long_name: "India", short_name: "IN", types: ["country"] },
      ],
    }] });
    const { geocodeAddress } = await import("../geocoding");
    const first = await geocodeAddress("Main Road", "Boya Bazar", "Andhra Pradesh", "521235");
    const second = await geocodeAddress("Main Road", "Boya Bazar", "Andhra Pradesh", "521235");
    expect(first).toMatchObject({ lat: 17.0956, lng: 80.6089, postalCode: "521235", city: "Boya Bazar", stateCode: "AP", coordsSource: "google" });
    expect(second).toEqual(first);
    expect(captured).toHaveLength(1);
    expect(captured[0].url).toBe("/maps/api/geocode/json?address=Main+Road,+Boya+Bazar,+Andhra+Pradesh,+521235,+India&region=in&key=loopback-geocode-key");
    expect(captured[0].headers["x-contract-original-host"]).toBe("maps.googleapis.com");
  });

  test("geocoding falls back from a non-OK Google response to the Nominatim shape", async () => {
    process.env.GOOGLE_MAPS_API_KEY = "loopback-geocode-key";
    fixture = (request, res) => {
      if (request.headers["x-contract-original-host"] === "maps.googleapis.com") return json(res, 200, { status: "ZERO_RESULTS", results: [] });
      json(res, 200, [{ lat: "17.0956", lon: "80.6089", display_name: "Boya Bazar, India", address: { postcode: "521235", town: "Boya Bazar", state: "Andhra Pradesh", country: "India" } }]);
    };
    const { geocodeAddress } = await import("../geocoding");
    const result = await geocodeAddress("Main Road", "Boya Bazar", "Andhra Pradesh", "521235");
    expect(result).toMatchObject({ lat: 17.0956, lng: 80.6089, postalCode: "521235", city: "Boya Bazar", coordsSource: "nominatim" });
    expect(captured).toHaveLength(2);
    expect(captured[1].headers["x-contract-original-host"]).toBe("nominatim.openstreetmap.org");
    expect(captured[1].headers["user-agent"]).toBe("CSStore-ECommerce/1.0");
  });

  test("Cloudinary provider passes upload options and maps the SDK response without a live call", async () => {
    const { CloudinaryProvider } = await import("../../domains/media/providers/CloudinaryProvider");
    const provider = await CloudinaryProvider.uploadBuffer(Buffer.from("fixture image"), { folder: "products", public_id: "item", format: "webp" });
    const cloudinary = jest.requireMock("cloudinary");
    expect(cloudinary.v2.uploader.upload_stream).toHaveBeenCalledWith(
      { folder: "products", resource_type: "image", public_id: "item", format: "webp" },
      expect.any(Function),
    );
    expect(provider).toEqual({ secure_url: "https://fixture.invalid/products/item.jpg", public_id: "products/item", width: 320, height: 200, duration: 3.5 });
  });
});
