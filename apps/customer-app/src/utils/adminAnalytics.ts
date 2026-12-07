export type MonthlyRevenue = { month: string; revenue: number; orders: number };
export type TopProduct = { name: string; totalQuantity: number; totalRevenue: number };
export type RecentOrder = {
  id: string;
  customerName: string;
  totalAmount: number;
  orderStatus: string;
  createdAt: string;
};

export type AdminAnalyticsView = {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  avgOrderValue: number;
  deliveredOrders: number;
  monthlyRevenue: MonthlyRevenue[];
  topProducts: TopProduct[];
  recentOrders: RecentOrder[];
  period: string;
  startDate: string;
  endDate: string;
};

const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object') : [];

const numberValue = (value: unknown): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const stringValue = (value: unknown, fallback = ''): string =>
  typeof value === 'string' && value.length > 0 ? value : fallback;

/** Adapts the actual /admin/analytics grouped response to the mobile dashboard view. */
export function normalizeAdminAnalyticsResponse(raw: unknown): AdminAnalyticsView {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const daily = records(data.salesData);
  const monthly = records(data.monthlySales);
  const byStatus = records(data.ordersByStatus);
  const userStats = records(data.userStats);
  const totalRevenue = daily.reduce((sum, row) => sum + numberValue(row.totalSales), 0);
  const totalOrders = daily.reduce((sum, row) => sum + numberValue(row.orderCount), 0);
  const totalUsers = userStats.reduce((sum, row) => sum + numberValue(row.count), 0);
  const deliveredOrders = byStatus.reduce(
    (sum, row) => sum + (String(row._id || '').toUpperCase() === 'DELIVERED' ? numberValue(row.count) : 0),
    0,
  );

  return {
    totalRevenue,
    totalOrders,
    totalUsers,
    avgOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
    deliveredOrders,
    monthlyRevenue: monthly.map((row) => ({
      month: stringValue(row._id, 'Unknown'),
      revenue: numberValue(row.totalSales),
      orders: numberValue(row.orderCount),
    })),
    topProducts: records(data.topProducts).map((row) => ({
      name: stringValue(row._id, 'Unnamed product'),
      totalQuantity: numberValue(row.totalQuantity),
      totalRevenue: numberValue(row.totalRevenue),
    })),
    recentOrders: records(data.recentOrders).map((row) => {
      const user = row.userId && typeof row.userId === 'object' ? (row.userId as Record<string, unknown>) : {};
      return {
        id: String(row._id ?? ''),
        customerName: stringValue(user.name, 'Customer'),
        totalAmount: numberValue(row.totalAmount),
        orderStatus: stringValue(row.orderStatus, 'UNKNOWN'),
        createdAt: stringValue(row.createdAt),
      };
    }).filter((row) => row.id.length > 0),
    period: stringValue(data.period, 'month'),
    startDate: stringValue(data.startDate),
    endDate: stringValue(data.endDate),
  };
}

export function formatAnalyticsPeriod(period: string, startDate: string, endDate: string): string {
  const label: Record<string, string> = { day: 'Today', week: 'Last 7 days', month: 'This month', last30: 'Last 30 days' };
  const periodLabel = label[period] || period;
  const start = startDate.slice(0, 10);
  const end = endDate.slice(0, 10);
  return start && end ? `${periodLabel} · ${start} – ${end}` : periodLabel;
}
