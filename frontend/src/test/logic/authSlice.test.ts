import { afterEach, describe, expect, it, vi } from "vitest";
import reducer, { logout, setTokens, setUser } from "@/store/slices/authSlice";

describe("authSlice sensitive data logging", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stores the user without logging the profile payload", () => {
    const log = vi.spyOn(console, "log");
    const user = {
      id: "user-123",
      email: "customer@example.com",
      phone: "9876543210",
      accessToken: "access-secret",
      refreshToken: "refresh-secret",
    };

    const state = reducer(undefined, setUser(user));

    expect(state.user).toEqual(user);
    expect(log).not.toHaveBeenCalled();
  });

  it("clears persisted browser credentials and session state on logout", () => {
    const values = new Map<string, string>([
      ["accessToken", "access-secret"],
      ["refreshToken", "refresh-secret"],
      ["authUser", JSON.stringify({ id: "user-123" })],
    ]);
    const browserStorage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    };
    vi.stubGlobal("window", { localStorage: browserStorage });
    vi.stubGlobal("localStorage", browserStorage);

    const active = reducer(undefined, setTokens({
      accessToken: "access-secret",
      refreshToken: "refresh-secret",
    }));
    const loggedOut = reducer(active, logout());

    expect(loggedOut.status).toBe("UNAUTHENTICATED");
    expect(loggedOut.user).toBeNull();
    expect(loggedOut.tokens).toEqual({ accessToken: null, refreshToken: null });
    expect(browserStorage.getItem("accessToken")).toBeNull();
    expect(browserStorage.getItem("refreshToken")).toBeNull();
    expect(browserStorage.getItem("authUser")).toBeNull();
  });
});
