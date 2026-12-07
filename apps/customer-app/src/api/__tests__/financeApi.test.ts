import axios from 'axios';
import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../baseApi';
import { financeApi } from '../financeApi';
import { storage } from '../../utils/storage';

jest.mock('axios', () => jest.fn());

describe('financeApi CSV export contract', () => {
  it('uses the authenticated shared query and preserves CSV text exactly', async () => {
    const csv = 'eventType,amount\r\nCAPTURE,120.00\r\n';
    jest.spyOn(storage, 'getItem').mockResolvedValue('finance-test-token');
    (axios as unknown as jest.Mock).mockResolvedValue({ data: csv });

    const store = configureStore({
      reducer: { [baseApi.reducerPath]: baseApi.reducer },
      middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
    });
    const result = await store.dispatch(financeApi.endpoints.getFinanceCsv.initiate({
      report: 'net', from: '2026-12-01', to: '2026-12-07',
    })).unwrap();

    expect(axios).toHaveBeenCalledWith(expect.objectContaining({
      url: expect.stringContaining('/internal/finance/net-revenue.csv'),
      method: 'GET',
      params: { from: '2026-12-01', to: '2026-12-07', currency: 'INR' },
      headers: expect.objectContaining({
        Authorization: 'Bearer finance-test-token',
        Accept: 'text/csv',
      }),
    }));
    expect(result).toBe(csv);
    store.dispatch(baseApi.util.resetApiState());
    jest.restoreAllMocks();
  });
});
