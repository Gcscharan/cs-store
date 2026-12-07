import { metricsCollector } from '../../src/queues/metrics';

describe('queue metrics rate calculation', () => {
  afterEach(() => {
    metricsCollector.clearHistory();
    jest.restoreAllMocks();
  });

  it('returns finite zero rates when consecutive scrapes share a timestamp', () => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000);
    const calculateRates = (metricsCollector as any).calculateRates.bind(metricsCollector);

    calculateRates('orders', { completed: 1, failed: 0, active: 0 });
    const rates = calculateRates('orders', { completed: 2, failed: 1, active: 0 });

    expect(rates).toEqual({ completedRate: 0, failedRate: 0, processingRate: 0 });
    expect(Object.values(rates).every(Number.isFinite)).toBe(true);
  });
});
