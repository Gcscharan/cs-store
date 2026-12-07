const mockHealthCheck = jest.fn();

jest.mock('../../src/queues/queueManager', () => ({
  queueManager: { healthCheck: (...args: unknown[]) => mockHealthCheck(...args) },
}));

jest.mock('../../src/queues/workerManager', () => ({
  workerManager: { getHealth: jest.fn().mockResolvedValue({ healthy: true, workers: [] }) },
}));

import { AlertRules, AlertSeverity } from '../../src/queues/alerts';

describe('queue system health alerts', () => {
  beforeEach(() => mockHealthCheck.mockReset());

  it('reports an unhealthy queue subsystem as critical even when no queue metrics are available', async () => {
    mockHealthCheck.mockResolvedValue({
      status: 'unhealthy',
      queues: {},
      redis: { connected: false, error: 'Redis unavailable' },
    });

    const alert = await AlertRules.checkQueueSystemHealth();

    expect(alert).toMatchObject({
      severity: AlertSeverity.CRITICAL,
      title: 'Queue System Unhealthy',
      message: 'Queue system health check failed: Redis unavailable',
    });
  });

  it('does not report healthy or degraded queue status as a system failure', async () => {
    mockHealthCheck.mockResolvedValue({
      status: 'degraded',
      queues: {},
      redis: { connected: true },
    });

    await expect(AlertRules.checkQueueSystemHealth()).resolves.toBeNull();
  });
});
