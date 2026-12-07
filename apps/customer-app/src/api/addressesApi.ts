import { baseApi } from './baseApi';
import type { Address } from '../types';

export type { Address };

export interface PincodeCheckResponse {
  deliverable: boolean;
  state?: string;
  postal_district?: string;
  admin_district?: string;
  cities?: string[];
  message?: string;
}

export interface GetAddressesResponse {
  addresses: Address[];
  defaultAddressId: string | null;
}

export interface DeliveryQuote {
  finalFee: number;
  isFreeDelivery: boolean;
  distanceKm: number;
  distanceMeters: number;
  distanceSource: 'google';
  durationMinutes: number;
  subtotalBeforeTax: number;
  gstAmount: number;
  discount: number;
  qualifyingSubtotal: number;
  freeDeliveryThreshold: number;
  grandTotal: number;
  requiresAddress: false;
}

export const addressesApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getAddresses: builder.query<GetAddressesResponse, void>({
      query: () => ({ url: '/user/addresses', method: 'GET' }),
      transformResponse: (response: any) => {
        return {
          addresses: response?.addresses || [],
          defaultAddressId: response?.defaultAddressId || null,
        };
      },
      providesTags: ['Addresses'],
    }),

    getDeliveryQuote: builder.query<DeliveryQuote, { addressId: string; couponCode?: string }>({
      query: (body) => ({
        url: '/delivery-fee/quote',
        method: 'POST',
        data: body,
      }),
      transformResponse: (response: any) => response?.data,
      providesTags: ['Addresses', 'Cart', 'Products'],
    }),

    addAddress: builder.mutation<Address, Address>({
      query: (body) => ({
        url: '/user/addresses',
        method: 'POST',
        data: body,
      }),
      invalidatesTags: ['Addresses'],
      onQueryStarted: async (args, { queryFulfilled, dispatch }) => {
        try {
          await queryFulfilled;
          // Force immediate refetch of addresses
          dispatch(baseApi.util.invalidateTags(['Addresses']));
        } catch {
          // RTK Query exposes the mutation error to the screen; avoid logging address payloads.
        }
      },
    }),

    updateAddress: builder.mutation<Address, Address>({
      query: (body) => ({
        url: `/user/addresses/${body._id}`,
        method: 'PUT',
        data: body,
      }),
      invalidatesTags: ['Addresses'],
    }),

    deleteAddress: builder.mutation<void, string>({
      query: (addressId) => ({
        url: `/user/addresses/${addressId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Addresses'],
    }),

    setDefaultAddress: builder.mutation<void, string>({
      query: (addressId) => ({
        url: `/user/addresses/${addressId}/default`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Addresses'],
    }),

    checkPincode: builder.query<PincodeCheckResponse, string>({
      query: (pincode) => ({
        url: `/pincode/check/${pincode}`,
        method: 'GET',
      }),
    }),
  }),
});

export const {
  useGetAddressesQuery,
  useGetDeliveryQuoteQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useCheckPincodeQuery,
  useLazyCheckPincodeQuery,
} = addressesApi;
