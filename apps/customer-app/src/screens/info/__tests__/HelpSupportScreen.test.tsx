import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

const mockCreate = jest.fn();
const mockReply = jest.fn();
const mockGetRequests = jest.fn();
const mockGetRequest = jest.fn();

jest.mock('../../../api/supportApi', () => ({
  useGetSupportRequestsQuery: (...args: any[]) => mockGetRequests(...args),
  useGetSupportRequestQuery: (...args: any[]) => mockGetRequest(...args),
  useCreateSupportRequestMutation: () => [mockCreate, { isLoading: false }],
  useReplyToSupportRequestMutation: () => [mockReply, { isLoading: false }],
}));

jest.mock('../../../components/ScreenHeader', () => ({ ScreenHeader: () => null }));

import HelpSupportScreen from '../HelpSupportScreen';

const request = {
  _id: 'support-ticket-1',
  category: 'order',
  subject: 'Missing item',
  message: 'One item was missing',
  status: 'IN_PROGRESS',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T11:00:00.000Z',
};

describe('HelpSupportScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRequests.mockReturnValue({
      data: { requests: [request], pagination: { page: 1, limit: 10, total: 1, pages: 1 } },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockGetRequest.mockReturnValue({
      data: { request: { ...request, messages: [
        { _id: 'message-1', authorId: 'customer-1', authorRole: 'customer', body: 'One item was missing', createdAt: request.createdAt },
        { _id: 'message-2', authorId: 'admin-1', authorRole: 'admin', body: 'We are reviewing this request', createdAt: request.updatedAt },
      ] } },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });
    mockCreate.mockReturnValue({ unwrap: jest.fn().mockResolvedValue({ success: true, requestId: 'support-ticket-2', status: 'OPEN' }) });
    mockReply.mockReturnValue({ unwrap: jest.fn().mockResolvedValue({ success: true }) });
  });

  it('shows the customer ticket history and support replies without SLA promises', () => {
    render(<HelpSupportScreen navigation={{ goBack: jest.fn() }} route={{ params: {} }} />);
    expect(screen.getByText('Missing item')).toBeTruthy();
    expect(screen.queryByText(/24.hour|business day|reach out shortly|within/i)).toBeNull();
  });

  it('creates a support request using the existing authenticated support contract', async () => {
    render(<HelpSupportScreen navigation={{ goBack: jest.fn() }} route={{ params: { orderId: '0123456789abcdef01234567' } }} />);
    fireEvent.changeText(screen.getByLabelText('Support request subject'), 'Wrong item');
    fireEvent.changeText(screen.getByLabelText('Support request message'), 'I received a different item');
    fireEvent.press(screen.getByText('Submit request'));

    await waitFor(() => expect(mockCreate).toHaveBeenCalledWith({
      category: 'order',
      subject: 'Wrong item',
      message: 'I received a different item',
      orderId: '0123456789abcdef01234567',
    }));
  });

  it('sends a customer reply only for the selected support request', async () => {
    render(<HelpSupportScreen navigation={{ goBack: jest.fn() }} route={{ params: {} }} />);
    fireEvent.press(screen.getByText('Missing item'));
    fireEvent.changeText(screen.getByLabelText('Reply to support request'), 'Thanks for the update');
    fireEvent.press(screen.getByText('Send reply'));

    await waitFor(() => expect(mockReply).toHaveBeenCalledWith({ id: request._id, message: 'Thanks for the update' }));
  });
});
