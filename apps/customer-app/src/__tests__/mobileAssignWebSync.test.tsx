/** Assignment socket delivery into the actual admin list; provider transport is isolated. */
import React from 'react';
import { render, act } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AdminOrdersScreen from '../screens/admin/AdminOrdersScreen';
import { uiSlice } from '../store/slices/uiSlice';

const mockRefetch = jest.fn();
const mockUnsubscribe = jest.fn();
let mockAssignmentHandler: (event: any) => void;
const mockOrder = { _id: 'order123', orderStatus: 'CONFIRMED', status: 'CONFIRMED', allowedActions: ['PACK'], totalAmount: 500, items: [], userId: { name: 'John', phone: '123' } };
const mockData = { orders: [mockOrder] };
jest.mock('../api/adminApi', () => ({
  useGetAdminOrdersQuery: () => ({ data: mockData, isFetching: false, refetch: mockRefetch }),
  useConfirmOrderMutation: () => [jest.fn(), {}],
  usePackOrderMutation: () => [jest.fn(), {}],
  useCancelOrderMutation: () => [jest.fn(), {}],
  adminApi: { util: { invalidateTags: () => ({ type: 'test/invalidate' }) } },
}));
jest.mock('../services/socketClient', () => ({ socketClient: {
  subscribeToOrderStatusChanges: jest.fn(() => mockUnsubscribe),
  subscribeToOrderAssignments: jest.fn((handler) => { mockAssignmentHandler = handler; return mockUnsubscribe; }),
} }));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn() }), useFocusEffect: () => undefined }));
jest.mock('../components/admin/AdminHeader', () => () => null);
jest.mock('../components/admin/StatusBadge', () => ({ __esModule: true, default: ({ status }: any) => { const { Text } = require('react-native'); return <Text testID="order-status">{status}</Text>; } }));

function setup() {
  const store = configureStore({ reducer: { ui: uiSlice.reducer } });
  const view = render(<Provider store={store}><AdminOrdersScreen /></Provider>);
  return { ...view, store };
}
const assignedEvent = () => ({ orderId: 'order123', eventId: 'assignment-1', deliveryPartner: { name: 'Partner One' }, order: { ...mockOrder, orderStatus: 'ASSIGNED', status: 'ASSIGNED', allowedActions: ['UNASSIGN'] } });

beforeEach(() => jest.clearAllMocks());

describe('Admin assignment socket synchronization', () => {
  it('updates the rendered order and toast without a manual refresh', () => {
    const view = setup();
    expect(view.getByText('Pack')).toBeTruthy();
    act(() => mockAssignmentHandler(assignedEvent()));
    expect(view.getByTestId('order-status').props.children).toBe('ASSIGNED');
    expect(view.queryByText('Pack')).toBeNull();
    expect(view.store.getState().ui.toast?.message).toBe('Partner One assigned to order');
    expect(mockRefetch).not.toHaveBeenCalled();
  });

  it('ignores replayed assignment events', () => {
    const view = setup();
    act(() => mockAssignmentHandler(assignedEvent()));
    act(() => mockAssignmentHandler({ ...assignedEvent(), order: { ...mockOrder, orderStatus: 'CANCELLED' } }));
    expect(view.getByTestId('order-status').props.children).toBe('ASSIGNED');
  });

  it('ignores an event for an order absent from this list', () => {
    const view = setup();
    act(() => mockAssignmentHandler({ ...assignedEvent(), orderId: 'other', order: { ...mockOrder, _id: 'other' } }));
    expect(view.getByTestId('order-status').props.children).toBe('CONFIRMED');
    expect(view.store.getState().ui.toast).toEqual({ message: '', visible: false });
  });

  it('ignores incomplete events without changing the displayed order', () => {
    const view = setup();
    act(() => mockAssignmentHandler({ orderId: 'order123' }));
    expect(view.getByText('Pack')).toBeTruthy();
  });

  it('removes both subscriptions when unmounted', () => {
    const view = setup();
    view.unmount();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(2);
  });
});
