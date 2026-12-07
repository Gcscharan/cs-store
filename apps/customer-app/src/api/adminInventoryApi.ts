import { baseApi } from './baseApi';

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

export interface AdminInventoryPage {
  success: boolean;
  page: number;
  limit: number;
  total: number;
  items: AdminInventoryItem[];
}

export interface InventoryAdjustmentPage {
  success: boolean;
  page: number;
  limit: number;
  total: number;
  items: InventoryAdjustmentRecord[];
}

export interface CreateInventoryAdjustment {
  productId: string;
  delta: number;
  reason: string;
  idempotencyKey: string;
}

export const adminInventoryApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAdminInventory: builder.query<AdminInventoryPage, { page: number; limit: number }>({
      query: ({ page, limit }) => ({
        url: '/admin/ops/inventory',
        method: 'GET',
        params: { page, limit },
      }),
      providesTags: ['Products'],
    }),
    getInventoryAdjustments: builder.query<InventoryAdjustmentPage, { productId: string; page: number; limit: number }>({
      query: ({ productId, page, limit }) => ({
        url: '/admin/ops/inventory/adjustments',
        method: 'GET',
        params: { productId, page, limit },
      }),
      providesTags: (_result, _error, { productId }) => [{ type: 'Product', id: productId }],
    }),
    createInventoryAdjustment: builder.mutation<
      { success: boolean; replayed: boolean; adjustment: InventoryAdjustmentRecord },
      CreateInventoryAdjustment
    >({
      query: ({ idempotencyKey, ...body }) => ({
        url: '/admin/ops/inventory/adjustments',
        method: 'POST',
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        'Products',
        { type: 'Product', id: productId },
      ],
    }),
  }),
});

export const {
  useGetAdminInventoryQuery,
  useGetInventoryAdjustmentsQuery,
  useCreateInventoryAdjustmentMutation,
} = adminInventoryApi;
