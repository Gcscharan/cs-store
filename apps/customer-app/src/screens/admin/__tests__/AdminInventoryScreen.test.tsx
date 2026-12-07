import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AdminInventoryScreen from '../AdminInventoryScreen';

const mockGetAdminInventory = jest.fn();
const mockGetAdjustments = jest.fn();
const mockCreateAdjustment = jest.fn();

jest.mock('@expo/vector-icons/Ionicons', () => ({ __esModule: true, default: () => null }));
jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  Object.defineProperty(RN, 'Modal', { configurable: true, value: ({ visible, children }: any) => visible ? React.createElement(RN.View, null, children) : null });
  Object.defineProperty(RN, 'Platform', { configurable: true, value: { OS: 'ios', select: (options: any) => options.ios ?? options.default } });
  Object.defineProperty(RN, 'Alert', { configurable: true, value: { alert: jest.fn() } });
  return RN;
});
jest.mock('react-native/Libraries/Lists/FlatList', () => {
  const ReactNative = jest.requireActual('react-native');
  return { __esModule: true, default: ({ data, renderItem, ListEmptyComponent, ListFooterComponent }: any) => ReactNative.View ? React.createElement(ReactNative.View, null, data?.length ? data.map((item: unknown, index: number) => React.createElement(ReactNative.View, { key: index }, renderItem({ item, index }))) : ListEmptyComponent, ListFooterComponent) : null };
});
jest.mock('../../../components/admin/AdminHeader', () => ({ __esModule: true, default: () => null }));
jest.mock('../../../components/common/EmptyState', () => ({ EmptyState: () => null }));
jest.mock('../../../components/common/ErrorState', () => ({ ErrorState: () => null }));
jest.mock('../../../components/common/LoadingState', () => ({ LoadingState: () => null }));

jest.mock('../../../api/adminInventoryApi', () => ({
  useGetAdminInventoryQuery: (...args: unknown[]) => mockGetAdminInventory(...args),
  useGetInventoryAdjustmentsQuery: (...args: unknown[]) => mockGetAdjustments(...args),
  useCreateInventoryAdjustmentMutation: () => [mockCreateAdjustment, { isLoading: false, error: undefined }],
}));

const stockItem = {
  id: 'stock-row-1',
  productId: 'product-1',
  name: 'Test flour',
  sku: 'FLOUR-1',
  stock: 12,
  reservedStock: 4,
  availableStock: 8,
  lowStockThreshold: 10,
  criticalStockThreshold: 3,
  isLowStock: true,
  isCriticalStock: false,
};

describe('AdminInventoryScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAdminInventory.mockReturnValue({
      data: { success: true, page: 1, limit: 30, total: 1, items: [stockItem] },
      isLoading: false,
      isFetching: false,
      error: undefined,
      refetch: jest.fn(),
    });
    mockGetAdjustments.mockReturnValue({ data: { success: true, items: [] }, isLoading: false, error: undefined });
  });

  it('shows physical, reserved and available inventory with a low-stock indicator', () => {
    const screen = render(<AdminInventoryScreen />);
    expect(screen.getByText('Physical')).toBeTruthy();
    expect(screen.getByText('Reserved')).toBeTruthy();
    expect(screen.getByText('Available')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('8')).toBeTruthy();
    expect(screen.getByText('LOW STOCK')).toBeTruthy();
    expect(screen.getByText('Low: 10 · Critical: 3 units')).toBeTruthy();
  });

  it('submits a reasoned adjustment with an idempotency key', async () => {
    mockCreateAdjustment.mockReturnValue({
      unwrap: () => Promise.resolve({
        success: true,
        replayed: false,
        adjustment: { beforeStock: 12, afterStock: 14, availableStock: 10 },
      }),
    });

    const screen = render(<AdminInventoryScreen />);
    fireEvent.press(screen.getByText('Adjust stock'));
    fireEvent.changeText(screen.getByLabelText('Stock quantity change'), '2');
    fireEvent.changeText(screen.getByLabelText('Adjustment reason'), 'Received supplier delivery');
    fireEvent.press(screen.getByText('Save adjustment'));

    await waitFor(() => expect(mockCreateAdjustment).toHaveBeenCalledTimes(1));
    const [request] = mockCreateAdjustment.mock.calls[0];
    expect(request).toMatchObject({ productId: 'product-1', delta: 2, reason: 'Received supplier delivery' });
    expect(request.idempotencyKey).toEqual(expect.any(String));
    expect(request.idempotencyKey.length).toBeGreaterThan(0);
  });
});
