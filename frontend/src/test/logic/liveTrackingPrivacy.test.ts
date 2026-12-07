/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

type Handler = (...args: any[]) => void;
type MockSocket = {
  on: ReturnType<typeof vi.fn>;
  off: ReturnType<typeof vi.fn>;
  emit: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
  handlers: Map<string, Handler[]>;
  trigger: (event: string, ...args: any[]) => void;
};

let sockets: MockSocket[] = [];
vi.mock("socket.io-client", () => ({
  io: vi.fn(() => {
    const handlers = new Map<string, Handler[]>();
    const socket: MockSocket = {
      handlers,
      on: vi.fn((event: string, cb: Handler) => handlers.set(event, [...(handlers.get(event) || []), cb])),
      off: vi.fn((event: string, cb: Handler) => handlers.set(event, (handlers.get(event) || []).filter((h) => h !== cb))),
      emit: vi.fn(),
      disconnect: vi.fn(),
      trigger: (event, ...args) => (handlers.get(event) || []).forEach((h) => h(...args)),
    };
    sockets.push(socket);
    return socket;
  }),
}));

vi.mock("@/config/runtime", () => ({ getApiOrigin: () => "http://localhost:5002" }));

import { useAdminLiveTracking } from "@/hooks/useAdminLiveTracking";
import { useCustomerLiveTracking } from "@/hooks/useCustomerLiveTracking";

describe("live tracking client privacy and stale state", () => {
  beforeEach(() => {
    sockets = [];
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T12:00:00.000Z"));
    window.localStorage.setItem("accessToken", "test-token");
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("hides the previous customer's coordinates on order switch and rejects invalid socket coordinates", () => {
    const { result, rerender, unmount } = renderHook(
      ({ orderId }) => useCustomerLiveTracking({ enabled: true, orderId }),
      { initialProps: { orderId: "order-a" } }
    );
    const socket = sockets[0];
    act(() => socket.trigger("order:location:update", {
      riderLat: 17.1, riderLng: 80.6, etaMinutes: 5, distanceRemainingM: 1000, lastUpdated: new Date().toISOString(),
    }));
    expect(result.current.location?.riderLat).toBe(17.1);

    rerender({ orderId: "order-b" });
    expect(result.current.location).toBeNull();
    act(() => socket.trigger("order:location:update", {
      riderLat: 91, riderLng: 80.6, etaMinutes: 5, distanceRemainingM: 1000, lastUpdated: new Date().toISOString(),
    }));
    expect(result.current.location).toBeNull();
    unmount();
  });

  it("does not start a duplicate customer poll when visibility resumes during an in-flight request", async () => {
    let resolveFetch!: (value: any) => void;
    const fetchMock = vi.fn(() => new Promise((resolve) => { resolveFetch = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    const { unmount } = renderHook(() => useCustomerLiveTracking({ enabled: true, orderId: "order-poll" }));
    const socket = sockets[0];
    act(() => socket.trigger("disconnect", "transport close"));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFetch({ ok: true, json: async () => ({ location: null }) });
      await Promise.resolve();
    });
    unmount();
  });

  it("clears admin coordinates on driver/route change, rejects invalid events, and accepts a late valid seed", () => {
    const seedA = { lat: 17.1, lng: 80.6, lastUpdatedAt: new Date().toISOString() };
    const { result, rerender, unmount } = renderHook(
      (props) => useAdminLiveTracking(props),
      { initialProps: { enabled: true, adminUserId: "admin", driverId: "rider-a", routeId: "route-a", seed: seedA } }
    );
    expect(result.current.location?.driverId).toBe("rider-a");

    rerender({ enabled: true, adminUserId: "admin", driverId: "rider-b", routeId: "route-b", seed: null });
    expect(result.current.location).toBeNull();
    const socket = sockets[sockets.length - 1];
    act(() => socket.trigger("driver:location:update", { driverId: "rider-b", routeId: "route-b", lat: 91, lng: 80.6 }));
    expect(result.current.location).toBeNull();

    rerender({
      enabled: true,
      adminUserId: "admin",
      driverId: "rider-b",
      routeId: "route-b",
      seed: { lat: 17.2, lng: 181, lastUpdatedAt: new Date().toISOString() },
    });
    expect(result.current.location).toBeNull();

    rerender({
      enabled: true,
      adminUserId: "admin",
      driverId: "rider-b",
      routeId: "route-b",
      seed: { lat: 17.2, lng: 80.7, lastUpdatedAt: new Date().toISOString() },
    });
    expect(result.current.location).toEqual(expect.objectContaining({ driverId: "rider-b", routeId: "route-b", lat: 17.2, lng: 80.7 }));
    unmount();
  });
});
