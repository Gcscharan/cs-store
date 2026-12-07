import { baseApi } from './baseApi';

export interface ReferralCode {
  code: string;
  link?: string;
  rewardsStatus: 'active' | 'not_configured';
}

export const referralApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getReferralCode: builder.query<ReferralCode, void>({
      query: () => ({
        url: '/user/referral',
        method: 'GET',
      }),
    }),
  }),
});

export const {
  useGetReferralCodeQuery,
} = referralApi;
