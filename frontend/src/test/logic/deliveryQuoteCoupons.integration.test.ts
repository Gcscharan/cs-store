import { configureStore } from "@reduxjs/toolkit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { axiosRequest } = vi.hoisted(() => ({ axiosRequest: vi.fn() }));

vi.mock("../../api/axiosInstance", () => ({ default: axiosRequest }));
vi.mock("../../store/slices/authSlice", () => ({ logout: () => ({ type: "auth/logout" }) }));

const { api } = await import("../../store/api");

function createApiStore() {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
}

describe("authoritative delivery quote coupon cache key", () => {
  beforeEach(() => axiosRequest.mockReset());
  afterEach(() => vi.clearAllTimers());

  it("fetches a fresh quote when coupon changes or is removed and reuses only the matching coupon quote", async () => {
    axiosRequest.mockImplementation(async (request?: { url: string; data?: unknown }) => ({
      data: {
        success: true,
        data: {
          couponCode: (request?.data as { couponCode?: string } | undefined)?.couponCode,
          discount: (request?.data as { couponCode?: string } | undefined)?.couponCode ? 25 : 0,
          grandTotal: (request?.data as { couponCode?: string } | undefined)?.couponCode ? 93 : 118,
        },
      },
    }));
    const store = createApiStore();
    const addressId = "address-1";

    const noCoupon = await store.dispatch(
      api.endpoints.getDeliveryQuote.initiate({ addressId }),
    ).unwrap();
    const firstCoupon = await store.dispatch(
      api.endpoints.getDeliveryQuote.initiate({ addressId, couponCode: "SAVE25" }),
    ).unwrap();
    const secondCoupon = await store.dispatch(
      api.endpoints.getDeliveryQuote.initiate({ addressId, couponCode: "SAVE25" }),
    ).unwrap();
    const couponRemoved = await store.dispatch(
      api.endpoints.getDeliveryQuote.initiate({ addressId, couponCode: undefined }),
    ).unwrap();

    expect(noCoupon).toMatchObject({ discount: 0, grandTotal: 118 });
    expect(firstCoupon).toMatchObject({ couponCode: "SAVE25", discount: 25, grandTotal: 93 });
    expect(secondCoupon).toEqual(firstCoupon);
    expect(couponRemoved).toMatchObject({ discount: 0, grandTotal: 118 });
    expect(axiosRequest).toHaveBeenCalledTimes(2);
    expect(axiosRequest).toHaveBeenNthCalledWith(1, expect.objectContaining({
      url: expect.stringMatching(/\/delivery-fee\/quote$/),
      method: "POST",
      data: { addressId },
    }));
    expect(axiosRequest).toHaveBeenNthCalledWith(2, expect.objectContaining({
      url: expect.stringMatching(/\/delivery-fee\/quote$/),
      method: "POST",
      data: { addressId, couponCode: "SAVE25" },
    }));

    store.dispatch(api.util.resetApiState());
  });
});
