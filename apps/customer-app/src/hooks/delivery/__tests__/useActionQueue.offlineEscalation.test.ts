/** Offline replay tests for the server's one-shot FAILED delivery attempt. */

import { VALID_TRANSITIONS } from '../useActionQueue';
import type { QueuedAction } from '../useActionQueue';

interface ReplayResult {
  removed: string[];
  retained: string[];
  executed: string[];
}

async function simulateReplay(
  items: QueuedAction[],
  fetchOrderStatus: (orderId: string) => Promise<string>,
): Promise<ReplayResult> {
  const removed: string[] = [];
  const retained: string[] = [];
  const executed: string[] = [];

  for (const item of items) {
    const currentStatus = await fetchOrderStatus(item.orderId);
    const validNextStatuses = VALID_TRANSITIONS[currentStatus.toLowerCase()] ?? [];

    if (!validNextStatuses.includes(item.targetStatus.toLowerCase())) {
      removed.push(item.id);
      continue;
    }

    await item.fn(...item.args);
    executed.push(item.id);
    removed.push(item.id);
  }

  return { removed, retained, executed };
}

function makeFailedAttemptAction(
  orderId: string,
  fn: (...args: any[]) => Promise<void>,
  failureReason: 'CUSTOMER_NOT_AVAILABLE' | 'CUSTOMER_REJECTED' | 'ADDRESS_ISSUE' = 'CUSTOMER_NOT_AVAILABLE',
  failureNotes?: string,
): QueuedAction {
  return {
    id: `${orderId}-delivery-failure`,
    action: 'recordFailure',
    orderId,
    targetStatus: 'failed',
    args: [orderId, failureReason, failureNotes],
    fn,
    idempotencyKey: `delivery-failure:${orderId}`,
    enqueuedAt: Date.now(),
    retries: 0,
    nextRetryAt: 0,
  };
}

describe('offline delivery failure report replay', () => {
  it.each(['in_transit', 'out_for_delivery', 'arrived'])(
    'allows the terminal FAILED action from %s',
    (status) => {
      expect(VALID_TRANSITIONS[status]).toContain('failed');
    },
  );

  it('queues the supported one-shot action with stable order identity', () => {
    const action = makeFailedAttemptAction('order-1', jest.fn().mockResolvedValue(undefined));

    expect(action.action).toBe('recordFailure');
    expect(action.targetStatus).toBe('failed');
    expect(action.args).toEqual(['order-1', 'CUSTOMER_NOT_AVAILABLE', undefined]);
    expect(action.idempotencyKey).toBe('delivery-failure:order-1');
  });

  it('replays the FAILED attempt when connectivity returns from arrived state', async () => {
    const recordFailure = jest.fn().mockResolvedValue(undefined);
    const action = makeFailedAttemptAction('order-2', recordFailure);

    const result = await simulateReplay([action], async () => 'arrived');

    expect(recordFailure).toHaveBeenCalledTimes(1);
    expect(recordFailure).toHaveBeenCalledWith('order-2', 'CUSTOMER_NOT_AVAILABLE', undefined);
    expect(result.executed).toEqual([action.id]);
    expect(result.removed).toEqual([action.id]);
  });

  it('replays the original failure reason and notes without changing the payload', async () => {
    const recordFailure = jest.fn().mockResolvedValue(undefined);
    const action = makeFailedAttemptAction(
      'order-3', recordFailure, 'ADDRESS_ISSUE', 'Unit number missing',
    );

    await simulateReplay([action], async () => 'in_transit');

    expect(recordFailure).toHaveBeenCalledWith('order-3', 'ADDRESS_ISSUE', 'Unit number missing');
  });

  it('drops a queued failure if the server already reports the terminal FAILED state', async () => {
    const recordFailure = jest.fn().mockResolvedValue(undefined);
    const action = makeFailedAttemptAction('order-4', recordFailure);

    const result = await simulateReplay([action], async () => 'failed');

    expect(recordFailure).not.toHaveBeenCalled();
    expect(result.executed).toEqual([]);
    expect(result.removed).toEqual([action.id]);
  });

  it('replays multiple independent orders without an escalation route', async () => {
    const recordFirst = jest.fn().mockResolvedValue(undefined);
    const recordSecond = jest.fn().mockResolvedValue(undefined);
    const first = makeFailedAttemptAction('order-5', recordFirst, 'CUSTOMER_REJECTED');
    const second = makeFailedAttemptAction('order-6', recordSecond, 'ADDRESS_ISSUE');

    const result = await simulateReplay([first, second], async () => 'arrived');

    expect(recordFirst).toHaveBeenCalledTimes(1);
    expect(recordSecond).toHaveBeenCalledTimes(1);
    expect(result.executed).toEqual([first.id, second.id]);
  });
});
