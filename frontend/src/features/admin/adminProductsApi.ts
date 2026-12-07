import { api } from "../../store/api";
import { toApiUrl } from "../../config/runtime";

export const adminProductsLifecycleApi = api.injectEndpoints({
  endpoints: (builder) => ({
    updateAdminProduct: builder.mutation<unknown, { id: string; [key: string]: unknown }>({
      query: ({ id, ...body }) => ({
        url: toApiUrl(`/admin/products/${id}`),
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Product"],
    }),
    updateAdminProductStatus: builder.mutation<
      unknown,
      { id: string; status: "draft" | "published" }
    >({
      query: ({ id, status }) => ({
        url: toApiUrl(`/admin/products/${id}`),
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Product"],
    }),
  }),
  overrideExisting: false,
});

export const {
  useUpdateAdminProductMutation,
  useUpdateAdminProductStatusMutation,
} = adminProductsLifecycleApi;
