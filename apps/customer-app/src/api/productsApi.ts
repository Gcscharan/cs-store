import { baseApi } from './baseApi';
import type { Product, PaginatedResponse, SearchProductsParams } from '../types';
import { normalizeProductListResponse, normalizeSearchProductsResponse } from '../utils/searchResponse';

export type { Product };

export const productsApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getProducts: builder.query<PaginatedResponse<Product>, { 
      page?: number; 
      limit?: number; 
      category?: string; 
      search?: string;
      sort?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
      minPrice?: number;
      maxPrice?: number;
      rating?: number;
      featured?: boolean;
    } | undefined>({
      query: (params) => ({
        url: '/products',
        method: 'GET',
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 12,
          category: params?.category,
          search: params?.search,
          sort: params?.sort,
          sortBy: params?.sortBy,
          sortOrder: params?.sortOrder,
          minPrice: params?.minPrice,
          maxPrice: params?.maxPrice,
          rating: params?.rating,
          featured: params?.featured,
        },
      }),
      transformResponse: (response: unknown) => normalizeProductListResponse<Product>(response),
      providesTags: ['Products'],
    }),
    getCategories: builder.query<{ categories: { name: string; count: number }[] }, void>({
      query: () => ({
        url: '/products/categories',
        method: 'GET',
      }),
    }),
    getProductById: builder.query<Product, string>({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'GET',
      }),
      providesTags: (_result, _error, id) => ['Products', { type: 'Product' as const, id }],
    }),
    getSimilarProducts: builder.query<{ products: Product[] }, { id: string; limit?: number }>({
      query: ({ id, limit = 6 }) => ({
        url: `/products/${id}/similar`,
        method: 'GET',
        params: { limit },
      }),
      providesTags: ['Products'],
    }),
    searchProducts: builder.query<PaginatedResponse<Product>, SearchProductsParams>({
      query: ({ q, page = 1, limit = 12, sortBy = 'relevance', sortOrder = 'desc', minPrice, maxPrice, category, rating }) => ({
        url: '/products/search',
        method: 'GET',
        params: { q, page, limit, sortBy, sortOrder, minPrice, maxPrice, category, rating },
      }),
      transformResponse: (response: unknown) => normalizeSearchProductsResponse<Product>(response),
      providesTags: ['Products'],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useGetProductByIdQuery,
  useLazyGetSimilarProductsQuery,
  useSearchProductsQuery,
  useLazySearchProductsQuery,
} = productsApi;

// Re-export Product type for convenience
