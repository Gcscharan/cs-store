import { baseApi } from './baseApi';
import { normalizeWishlistResponse, type WishlistItem, type WishlistResponse } from '../utils/wishlist';
export type { WishlistItem, WishlistProduct, WishlistResponse } from '../utils/wishlist';

export const wishlistApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getWishlist: builder.query<WishlistResponse, void>({
      query: () => ({ url: '/wishlist', method: 'GET' }),
      transformResponse: normalizeWishlistResponse,
      providesTags: ['Wishlist'],
    }),
    addToWishlist: builder.mutation<{ added: boolean; item?: WishlistItem }, string>({
      query: (productId) => ({ url: `/wishlist/${encodeURIComponent(productId)}`, method: 'POST' }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: ['Wishlist'],
    }),
    removeFromWishlist: builder.mutation<{ removed: boolean }, string>({
      query: (productId) => ({ url: `/wishlist/${encodeURIComponent(productId)}`, method: 'DELETE' }),
      transformResponse: (response: any) => response?.data ?? response,
      invalidatesTags: ['Wishlist'],
    }),
  }),
});

export const {
  useGetWishlistQuery,
  useAddToWishlistMutation,
  useRemoveFromWishlistMutation,
} = wishlistApi;
