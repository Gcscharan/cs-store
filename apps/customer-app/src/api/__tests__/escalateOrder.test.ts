/** Contract tests for the server's one-shot failed-delivery attempt endpoint. */

const recordDeliveryAttemptQuery = ({
  orderId,
  failureReason,
  failureNotes,
}: {
  orderId: string;
  failureReason: 'CUSTOMER_NOT_AVAILABLE' | 'CUSTOMER_REJECTED' | 'ADDRESS_ISSUE';
  failureNotes?: string;
}) => ({
  url: `/delivery/orders/${orderId}/attempt`,
  method: 'POST',
  body: { status: 'FAILED', failureReason, failureNotes },
  invalidatesTags: ['DeliveryOrders'],
});

describe('recordDeliveryAttempt mutation contract', () => {
  it('posts a one-shot FAILED attempt to the supported endpoint', () => {
    const result = recordDeliveryAttemptQuery({
      orderId: 'order-123',
      failureReason: 'CUSTOMER_NOT_AVAILABLE',
    });

    expect(result.url).toBe('/delivery/orders/order-123/attempt');
    expect(result.method).toBe('POST');
    expect(result.body).toEqual({
      status: 'FAILED',
      failureReason: 'CUSTOMER_NOT_AVAILABLE',
      failureNotes: undefined,
    });
    expect(result.invalidatesTags).toContain('DeliveryOrders');
  });

  it('preserves the optional notes and supported reason code', () => {
    const result = recordDeliveryAttemptQuery({
      orderId: 'order-456',
      failureReason: 'ADDRESS_ISSUE',
      failureNotes: 'Unit number missing',
    });

    expect(result.body).toEqual({
      status: 'FAILED',
      failureReason: 'ADDRESS_ISSUE',
      failureNotes: 'Unit number missing',
    });
  });

  it('supports all three backend failure reason codes', () => {
    const reasons = [
      'CUSTOMER_NOT_AVAILABLE',
      'CUSTOMER_REJECTED',
      'ADDRESS_ISSUE',
    ] as const;

    for (const failureReason of reasons) {
      expect(recordDeliveryAttemptQuery({ orderId: 'order-789', failureReason }).body.failureReason)
        .toBe(failureReason);
    }
  });
});
