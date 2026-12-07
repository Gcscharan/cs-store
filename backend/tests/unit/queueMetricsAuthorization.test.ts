import express from 'express';
import request from 'supertest';

const mockCollectAllMetrics = jest.fn();
const mockCollectQueueMetrics = jest.fn();
const mockGetPrometheusMetrics = jest.fn();

jest.mock('../../src/queues/metrics', () => ({
  metricsCollector: {
    collectAllMetrics: (...args: unknown[]) => mockCollectAllMetrics(...args),
    collectQueueMetrics: (...args: unknown[]) => mockCollectQueueMetrics(...args),
    getPrometheusMetrics: (...args: unknown[]) => mockGetPrometheusMetrics(...args),
  },
}));

jest.mock('../../src/middleware/auth', () => {
  const auth = jest.requireActual('../../src/middleware/auth');
  return {
    ...auth,
    authenticateToken: (req: any, res: any, next: () => void) => {
      const authorization = String(req.headers.authorization || '');
      if (!authorization.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authentication required' });
      }
      req.user = { role: authorization.slice('Bearer '.length) };
      next();
    },
  };
});

import queueMetricsRoutes from '../../src/routes/queueMetrics';

const app = express();
app.use('/api/metrics', queueMetricsRoutes);

describe('queue metrics route authorization', () => {
  beforeEach(() => {
    mockCollectAllMetrics.mockReset().mockResolvedValue({ queues: [] });
    mockCollectQueueMetrics.mockReset().mockResolvedValue({ name: 'orders' });
    mockGetPrometheusMetrics.mockReset().mockResolvedValue('queue_jobs 0');
  });

  it.each([
    '/api/metrics/queues',
    '/api/metrics/queues/orders',
    '/api/metrics/queues/prometheus',
  ])('GET %s requires authentication', async (path) => {
    const response = await request(app).get(path);
    expect(response.status).toBe(401);
  });

  it('denies a customer role on queue metrics', async () => {
    const response = await request(app)
      .get('/api/metrics/queues')
      .set('Authorization', 'Bearer customer');

    expect(response.status).toBe(403);
    expect(mockCollectAllMetrics).not.toHaveBeenCalled();
  });

  it('allows an admin role to read queue metrics', async () => {
    const response = await request(app)
      .get('/api/metrics/queues')
      .set('Authorization', 'Bearer admin');

    expect(response.status).toBe(200);
    expect(mockCollectAllMetrics).toHaveBeenCalledTimes(1);
  });
});
