import { api } from "../../store/api";
import { toApiUrl } from "../../config/runtime";

export interface AdminInventoryItem {
  id: string;
  productId: string;
  name: string;
  sku?: string | null;
  stock: number;
  reservedStock: number;
  availableStock: number;
  lowStockThreshold: number;
  criticalStockThreshold: number;
  isLowStock: boolean;
  isCriticalStock: boolean;
  invariantViolation?: boolean;
  status?: string;
}

export interface InventoryAdjustmentRecord {
  id: string;
  productId: string;
  delta: number;
  beforeStock: number;
  afterStock: number;
  reservedStock: number;
  availableStock: number;
  reason: string;
  actorId: string;
  createdAt: string;
}

interface Page<T> {
  success: boolean;
  page: number;
  limit: number;
  total: number;
  items: T[];
}

export const adminInventoryApi = api.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminInventory: builder.query<Page<AdminInventoryItem>, { page: number; limit: number }>({
      query: ({ page, limit }) => ({
        url: toApiUrl("/admin/ops/inventory"),
        method: "GET",
        params: { page, limit },
      }),
      providesTags: ["AdminInventory"],
    }),
    getAdminInventoryAdjustments: builder.query<Page<InventoryAdjustmentRecord>, { productId?: string; page: number; limit: number }>({
      query: ({ productId, page, limit }) => ({
        url: toApiUrl("/admin/ops/inventory/adjustments"),
        method: "GET",
        params: { ...(productId ? { productId } : {}), page, limit },
      }),
      providesTags: (_result, _error, { productId }) => [
        { type: "InventoryAdjustment", id: productId || "LIST" },
      ],
    }),
    createAdminInventoryAdjustment: builder.mutation<
      { success: boolean; replayed: boolean; adjustment: InventoryAdjustmentRecord },
      { productId: string; delta: number; reason: string; idempotencyKey: string }
    >({
      query: ({ productId, delta, reason, idempotencyKey }) => ({
        url: toApiUrl("/admin/ops/inventory/adjustments"),
        method: "POST",
        body: { productId, delta, reason },
        headers: { "Idempotency-Key": idempotencyKey },
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        "AdminInventory",
        { type: "InventoryAdjustment", id: productId },
        { type: "InventoryAdjustment", id: "LIST" },
        "Product",
      ],
    }),
  }),
});

export const {
  useGetAdminInventoryQuery,
  useGetAdminInventoryAdjustmentsQuery,
  useCreateAdminInventoryAdjustmentMutation,
} = adminInventoryApi;
