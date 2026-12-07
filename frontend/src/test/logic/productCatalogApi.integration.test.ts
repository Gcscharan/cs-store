import { configureStore } from "@reduxjs/toolkit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { publicGet, axiosRequest } = vi.hoisted(() => ({
  publicGet: vi.fn(),
  axiosRequest: vi.fn(),
}));

vi.mock("../../config/publicApi", () => ({
  publicApi: { get: publicGet },
}));

vi.mock("../../api/axiosInstance", () => ({ default: axiosRequest }));

vi.mock("../../store/slices/authSlice", () => ({
  logout: () => ({ type: "auth/logout" }),
}));

const { api } = await import("../../store/api");
const { adminProductsLifecycleApi } = await import("../../features/admin/adminProductsApi");

function createApiStore() {
  return configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(api.middleware),
  });
}

describe("catalog API client integration", () => {
  beforeEach(() => {
    publicGet.mockReset();
    axiosRequest.mockReset();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it("requests a paginated customer product list and normalizes ids and pagination", async () => {
    publicGet.mockResolvedValue({
      data: {
        products: [{ _id: "product-1", name: "Rice", stock: 8 }],
        pagination: { page: 2, limit: 10, total: 11, pages: 2 },
      },
    });
    const store = createApiStore();

    const result = await store
      .dispatch(
        api.endpoints.getProducts.initiate({
          page: 2,
          limit: 10,
          category: "grocery",
          sortBy: "price",
        }),
      )
      .unwrap();

    expect(publicGet).toHaveBeenCalledWith("/api/products", {
      params: {
        page: 2,
        limit: 10,
        category: "grocery",
        sortBy: "price",
      },
    });
    expect(result.products[0]).toMatchObject({
      _id: "product-1",
      id: "product-1",
      name: "Rice",
    });
    expect(result).toMatchObject({ page: 2, limit: 10, total: 11, totalPages: 2 });
    store.dispatch(api.util.resetApiState());
  });

  it("loads a customer product detail by the same product id", async () => {
    publicGet.mockResolvedValue({ data: { _id: "product-2", name: "Oil" } });
    const store = createApiStore();

    const result = await store
      .dispatch(api.endpoints.getProductById.initiate("product-2"))
      .unwrap();

    expect(publicGet).toHaveBeenCalledWith("/api/products/product-2");
    expect(result).toMatchObject({ _id: "product-2", id: "product-2", name: "Oil" });
    store.dispatch(api.util.resetApiState());
  });

  it("publishes an admin product through the existing status endpoint", async () => {
    axiosRequest.mockResolvedValue({ data: { _id: "product-3", status: "published" } });
    const store = createApiStore();

    await store
      .dispatch(
        adminProductsLifecycleApi.endpoints.updateAdminProductStatus.initiate({
          id: "product-3",
          status: "published",
        }),
      )
      .unwrap();

    expect(axiosRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "PATCH",
        data: { status: "published" },
        url: expect.stringMatching(/\/admin\/products\/product-3$/),
      }),
    );
    store.dispatch(api.util.resetApiState());
  });
});
