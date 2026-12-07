import React from 'react';
import { Share } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AdminFinanceScreen from '../AdminFinanceScreen';

const csv = 'eventType,amount\r\nCAPTURE,120.00\r\n';
const shareSpy = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as any);
const mockExportSpy = jest.fn(() => ({ unwrap: async () => csv }));

jest.mock('../../../api/adminApi', () => {
  const result = { data: { totals: {}, rows: [] }, isFetching: false, refetch: jest.fn() };
  return {
    useGetFinanceDataQuery: () => result,
    useGetFinanceGatewayPerformanceQuery: () => result,
    useGetFinanceRefundLedgerQuery: () => result,
    useGetFinanceRevenueLedgerQuery: () => result,
    useGetFinanceHealthQuery: () => result,
  };
});
jest.mock('../../../api/financeApi', () => ({ useLazyGetFinanceCsvQuery: () => [mockExportSpy] }));
jest.mock('../../../components/admin/AdminHeader', () => () => null);

describe('AdminFinanceScreen CSV sharing', () => {
  beforeEach(() => {
    mockExportSpy.mockClear();
    shareSpy.mockClear();
  });

  it('passes the finance CSV string to Share without changing its bytes', async () => {
    const screen = render(<AdminFinanceScreen />);
    fireEvent.press(screen.getAllByText('📥 Export')[0]);

    await waitFor(() => expect(shareSpy).toHaveBeenCalledWith({
      title: 'Net revenue CSV',
      message: csv,
    }));
    expect(mockExportSpy).toHaveBeenCalledWith(expect.objectContaining({ report: 'net', currency: 'INR' }));
  });
});
