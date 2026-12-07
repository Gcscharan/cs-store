import { baseApi } from './baseApi';
import type { CartItem } from '../types';

/** Cart payload returned by the backend for reads and mutations. */
export interface CartSnapshot {
  items: CartItem[];
  totalAmount: number;
  itemCount: number;
}

export interface CartResponse {
  cart: CartSnapshot;
}

export interface CartMutationResponse {
  message: string;
  cart: CartSnapshot;
}

export const cartApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getCart: builder.query<CartResponse, void>({
      query: () => ({ url: '/cart', method: 'GET' }),
      providesTags: ['Cart'],
      keepUnusedDataFor: 60,
    }),
    addToCart: builder.mutation<CartMutationResponse, { productId: string; quantity?: number }>({
      query: (data) => ({
        url: '/cart',
        method: 'POST',
        data,
      }),
      invalidatesTags: ['Cart'],
    }),
    updateCartItem: builder.mutation<CartMutationResponse, { productId: string; quantity: number }>({
      query: (data) => ({
        url: '/cart',
        method: 'PUT',
        data: data,
      }),
      invalidatesTags: ['Cart'],
    }),
    removeFromCart: builder.mutation<CartMutationResponse, string>({
      query: (productId) => ({
        url: `/cart/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Cart'],
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
} = cartApi;
