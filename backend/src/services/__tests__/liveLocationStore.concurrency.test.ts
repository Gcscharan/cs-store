const mockValues = new Map<string, string>();
let mockFlushUpdate: (() => Promise<unknown>) | null = null;

jest.mock("../../config/redis", () => ({
  __esModule: true,
  default: {
    get: jest.fn(async (key: string) => mockValues.get(key) ?? null),
    set: jest.fn(async (key: string, value: string, options?: any) => {
      if (options?.NX && mockValues.has(key)) return null;
      mockValues.set(key, value);
      return "OK";
    }),
    del: jest.fn(async (key: string) => Number(mockValues.delete(key))),
    scanIterator: jest.fn(async function* () { yield "live_location:drivers:rider-1"; }),
    eval: jest.fn(async (_script: string, args: { keys: string[]; arguments: string[] }) => {
      const [locationKey, dirtyKey] = args.keys;
      if (mockValues.get(locationKey) === args.arguments[0]) {
        return Number(mockValues.delete(dirtyKey));
      }
      return 0;
    }),
  },
}));

jest.mock("../../models/DeliveryBoy", () => ({
  DeliveryBoy: {
    findByIdAndUpdate: jest.fn(async (...args: any[]) => {
      if (mockFlushUpdate) await mockFlushUpdate();
      return args;
    }),
  },
}));

import redisClient from "../../config/redis";
import { LiveLocationStore } from "../liveLocationStore";

const location = (lat: number, lng: number) => ({
  routeId: "route-1",
  orderIds: ["order-1"],
  lat,
  lng,
  accuracy: 10,
  speed: 2,
  heading: 90,
  timestamp: Date.now(),
});

describe("LiveLocationStore distributed throttling and flush races", () => {
  let store: LiveLocationStore;

  beforeEach(() => {
    mockValues.clear();
    mockFlushUpdate = null;
    jest.clearAllMocks();
    store = new LiveLocationStore();
  });

  it("keeps the emission throttle after a newer location update", async () => {
    expect(await store.shouldEmitAsync("rider-1")).toBe(true);
    await store.updateAsync("rider-1", location(17.1, 80.6));
    expect(await store.shouldEmitAsync("rider-1")).toBe(false);
  });

  it("grants only one emission lease to concurrent callers", async () => {
    const results = await Promise.all(
      Array.from({ length: 12 }, () => store.shouldEmitAsync("rider-1"))
    );
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("retains dirty state if a newer Redis location arrives during Mongo flush", async () => {
    const key = "live_location:driver:rider-1";
    const dirtyKey = `${key}:dirty`;
    const oldRaw = JSON.stringify({ driverId: "rider-1", ...location(17.1, 80.6), receivedAt: 100 });
    const newRaw = JSON.stringify({ driverId: "rider-1", ...location(17.2, 80.7), receivedAt: 200 });
    mockValues.set(key, oldRaw);
    mockValues.set(dirtyKey, "1");

    let releaseMongo!: () => void;
    mockFlushUpdate = () => new Promise<void>((resolve) => { releaseMongo = resolve; });
    const flush = store.flushToDb();

    // Let the flush reach the asynchronous Mongo write before replacing Redis.
    await new Promise((resolve) => setTimeout(resolve, 0));
    mockValues.set(key, newRaw);
    mockValues.set(dirtyKey, "1");
    releaseMongo();
    await flush;

    expect(mockValues.get(key)).toBe(newRaw);
    expect(mockValues.get(dirtyKey)).toBe("1");
    expect((redisClient.eval as jest.Mock)).toHaveBeenCalledTimes(1);
  });
});
