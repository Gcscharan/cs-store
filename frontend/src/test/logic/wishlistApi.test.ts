import { configureStore } from "@reduxjs/toolkit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getWishlistImageUrl, isWishlistItemAvailable } from "../../utils/wishlist";

const { axiosRequest } = vi.hoisted(() => ({ axiosRequest: vi.fn() }));

vi.mock("../../api/axiosInstance", () => ({ default: axiosRequest }));
vi.mock("../../store/slices/authSlice", () => ({ logout: () => ({ type: "auth/logout" }) }));

const { default: api } = await import("../../store/api");

function createStore() {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
  });
}

describe("wishlist web contract", () => {
  beforeEach(() => axiosRequest.mockReset());

  it("normalizes the current server wishlist and keeps unavailable products unavailable", () => {
    const item = {
      productId: "product-1",
      isAvailable: false,
      product: {
        _id: "product-1",
        name: "Rice",
        price: 64.5,
        image: { thumb: "/rice-thumb.png" },
        availableStock: 0,
      },
    };
    expect(isWishlistItemAvailable(item)).toBe(false);
    expect(getWishlistImageUrl(item.product)).toBe("/rice-thumb.png");
    expect(isWishlistItemAvailable({ productId: "gone", product: null })).toBe(false);
    expect(getWishlistImageUrl(null)).toBe("/placeholder-product.svg");
    expect(isWishlistItemAvailable({ productId: "ok", product: { _id: "ok", availableStock: 2 } })).toBe(true);
  });

  it("uses the customer wishlist routes and adds to cart without removing the saved item", async () => {
    axiosRequest.mockImplementation(async (request?: { url: string; method?: string; data?: unknown }) => {
      if (!request) return { data: {} };
      if (request.method === "POST" && /\/cart$/.test(request.url)) {
        return { data: { success: true, cart: { items: [{ productId: "product-1", quantity: 1 }] } } };
      }
      if (request.url.endsWith("/wishlist") && request.method === "GET") {
        return { data: { success: true, data: { count: 1, items: [{ productId: "product-1", isAvailable: true, product: { _id: "product-1", name: "Rice", price: 64.5, availableStock: 4 } }] } } };
      }
      if (request.method === "POST") return { data: { success: true, added: true, item: { productId: "product-1" } } };
      if (request.method === "DELETE") return { data: { success: true, removed: true } };
      return { data: { success: true, data: { count: 0, items: [] } } };
    });
    const store = createStore();

    const wishlist = await store.dispatch(api.endpoints.getWishlist.initiate(undefined, { subscribe: false })).unwrap();
    expect(wishlist).toMatchObject({ count: 1, items: [{ productId: "product-1", product: { price: 64.5, availableStock: 4 } }] });
    await store.dispatch(api.endpoints.addWishlistItem.initiate("product-1")).unwrap();
    await store.dispatch(api.endpoints.addToCart.initiate({ productId: "product-1", quantity: 1 })).unwrap();
    expect(axiosRequest.mock.calls.filter(([request]) => request.method === "DELETE")).toHaveLength(0);
    await store.dispatch(api.endpoints.removeWishlistItem.initiate("product-1")).unwrap();

    expect(axiosRequest).toHaveBeenCalledWith(expect.objectContaining({
      method: "POST",
      url: expect.stringMatching(/\/wishlist\/product-1$/),
    }));
    expect(axiosRequest).toHaveBeenCalledWith(expect.objectContaining({
      method: "POST",
      data: { productId: "product-1", quantity: 1 },
      url: expect.stringMatching(/\/cart$/),
    }));
    expect(axiosRequest).toHaveBeenCalledWith(expect.objectContaining({
      method: "DELETE",
      url: expect.stringMatching(/\/wishlist\/product-1$/),
    }));
    store.dispatch(api.util.resetApiState());
  });
});
