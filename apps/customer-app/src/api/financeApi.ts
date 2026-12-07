import { baseApi } from './baseApi';

export type FinanceCsvReport = 'revenue' | 'refund' | 'net' | 'gateway';

export interface FinanceCsvArgs {
  report: FinanceCsvReport;
  from: string;
  to: string;
  currency?: string;
}

const CSV_PATHS: Record<FinanceCsvReport, string> = {
  revenue: '/internal/finance/revenue-ledger.csv',
  refund: '/internal/finance/refund-ledger.csv',
  net: '/internal/finance/net-revenue.csv',
  gateway: '/internal/finance/gateway-performance.csv',
};

/**
 * Finance CSVs use the shared authenticated base query, including its stored
 * Bearer token and refresh handling. Keep the CSV response untouched so the
 * backend remains the source of truth for each report's schema and values.
 */
export const financeApi = baseApi.injectEndpoints({
  overrideExisting: true,
  endpoints: (builder) => ({
    getFinanceCsv: builder.query<string, FinanceCsvArgs>({
      query: ({ report, from, to, currency = 'INR' }) => ({
        url: CSV_PATHS[report],
        method: 'GET',
        params: { from, to, currency },
        headers: { Accept: 'text/csv' },
      }),
    }),
  }),
});

export const { useLazyGetFinanceCsvQuery } = financeApi;
