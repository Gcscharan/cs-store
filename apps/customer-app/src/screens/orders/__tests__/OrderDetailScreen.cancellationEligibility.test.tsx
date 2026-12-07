import React from 'react';
import { render, screen } from '@testing-library/react-native';

const mockGetOrder = jest.fn();
const mockCancelOrder = jest.fn();
const mockRequestRefund = jest.fn();

jest.mock('../../../api/ordersApi', () => ({
  useGetOrderByIdQuery: (...args: any[]) => mockGetOrder(...args),
  useCancelOrderMutation: () => [mockCancelOrder, { isLoading: false }],
  useRequestRefundMutation: () => [mockRequestRefund, { isLoading: false }],
}));

jest.mock('../../../components/ScreenHeader', () => ({
  ScreenHeader: () => null,
}));

import OrderDetailScreen from '../OrderDetailScreen';

describe('OrderDetailScreen cancellation eligibility', () => {
  const renderOrder = (orderStatus: string) => {
    mockGetOrder.mockReturnValue({
      data: {
        _id: 'order-test-1',
        orderStatus,
        paymentStatus: 'PENDING',
        items: [],
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: jest.fn(),
    });

    return render(
      <OrderDetailScreen
        route={{ params: { orderId: 'order-test-1' } }}
        navigation={{ goBack: jest.fn() }}
      />,
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(['CREATED', 'PENDING', 'PENDING_PAYMENT'])(
    'offers customer cancellation for the backend-eligible %s state',
    (status) => {
      renderOrder(status);
      expect(screen.getByText('Cancel Order')).toBeTruthy();
    },
  );

  it.each([
    'CONFIRMED',
    'PACKED',
    'ASSIGNED',
    'PICKED_UP',
    'IN_TRANSIT',
    'DELIVERED',
    'CANCELLED',
    'FAILED',
  ])('hides customer cancellation for %s', (status) => {
    renderOrder(status);
    expect(screen.queryByText('Cancel Order')).toBeNull();
  });

  it('routes refund questions to support instead of offering the unmatched customer refund endpoint', () => {
    renderOrder('DELIVERED');

    expect(screen.getByText('Contact Support')).toBeTruthy();
    expect(screen.queryByText(/request refund/i)).toBeNull();
    expect(mockRequestRefund).not.toHaveBeenCalled();
  });
});
