import { formatAnalyticsPeriod, normalizeAdminAnalyticsResponse } from '../adminAnalytics';

describe('admin analytics response adapter', () => {
  it('maps the API grouped fields and derives revenue/order totals from paid daily rows', () => {
    const normalized = normalizeAdminAnalyticsResponse({
      period: 'week',
      startDate: '2026-12-01T00:00:00.000Z',
      endDate: '2026-12-07T00:00:00.000Z',
      salesData: [
        { _id: '2026-12-01', totalSales: 1200, orderCount: 2 },
        { _id: '2026-12-02', totalSales: 900, orderCount: 1 },
      ],
      monthlySales: [{ _id: '2026-12', totalSales: 2100, orderCount: 3 }],
      ordersByStatus: [{ _id: 'DELIVERED', count: 2 }, { _id: 'CANCELLED', count: 1 }],
      userStats: [{ _id: 'customer', count: 5 }, { _id: 'admin', count: 1 }],
      topProducts: [{ _id: 'Rice', totalQuantity: 4, totalRevenue: 800 }],
      recentOrders: [{ _id: 'order-1', userId: { name: 'Buyer' }, totalAmount: 1200, orderStatus: 'DELIVERED', createdAt: '2026-12-01T00:00:00.000Z' }],
    });

    expect(normalized).toMatchObject({
      totalRevenue: 2100,
      totalOrders: 3,
      totalUsers: 6,
      avgOrderValue: 700,
      deliveredOrders: 2,
      monthlyRevenue: [{ month: '2026-12', revenue: 2100, orders: 3 }],
      topProducts: [{ name: 'Rice', totalQuantity: 4, totalRevenue: 800 }],
      recentOrders: [{ id: 'order-1', customerName: 'Buyer', orderStatus: 'DELIVERED' }],
    });
    expect(formatAnalyticsPeriod(normalized.period, normalized.startDate, normalized.endDate))
      .toBe('Last 7 days · 2026-12-01 – 2026-12-07');
  });

  it('returns safe empty values for missing or malformed fields', () => {
    expect(normalizeAdminAnalyticsResponse({ salesData: [{ totalSales: 'bad', orderCount: null }], topProducts: [null] })).toMatchObject({
      totalRevenue: 0,
      totalOrders: 0,
      totalUsers: 0,
      avgOrderValue: 0,
      monthlyRevenue: [],
      topProducts: [],
      recentOrders: [],
    });
  });
});
