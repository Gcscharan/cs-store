import { baseApi } from './baseApi';

export interface SupportRequestInput {
  category: string;
  subject?: string;
  message: string;
  orderId?: string;
}

export interface SupportRequestCreated {
  success: boolean;
  requestId: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
}

export interface SupportMessage {
  _id?: string;
  authorId: string;
  authorRole: 'customer' | 'delivery' | 'admin';
  body: string;
  createdAt: string;
}

export interface SupportRequestItem {
  _id: string;
  category: string;
  subject?: string;
  message: string;
  orderId?: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: string;
  updatedAt: string;
  messages?: SupportMessage[];
}

export interface SupportRequestsPage {
  requests: SupportRequestItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface SupportRequestDetail {
  request: SupportRequestItem;
}

export const supportApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getSupportRequests: builder.query<SupportRequestsPage, { page?: number; limit?: number } | void>({
      query: (params) => ({ url: '/support/requests', method: 'GET', params: params || undefined }),
      providesTags: ['SupportRequests'],
    }),
    getSupportRequest: builder.query<SupportRequestDetail, string>({
      query: (id) => ({ url: `/support/requests/${id}`, method: 'GET' }),
      providesTags: ['SupportRequests'],
    }),
    createSupportRequest: builder.mutation<SupportRequestCreated, SupportRequestInput>({
      query: (data) => ({
        url: '/support/requests',
        method: 'POST',
        data,
      }),
      invalidatesTags: ['SupportRequests'],
    }),
    replyToSupportRequest: builder.mutation<{ success: boolean; request?: SupportRequestItem }, { id: string; message: string }>({
      query: ({ id, message }) => ({
        url: `/support/requests/${id}/replies`,
        method: 'POST',
        data: { message },
      }),
      invalidatesTags: ['SupportRequests'],
    }),
  }),
});

export const {
  useGetSupportRequestsQuery,
  useGetSupportRequestQuery,
  useCreateSupportRequestMutation,
  useReplyToSupportRequestMutation,
} = supportApi;
