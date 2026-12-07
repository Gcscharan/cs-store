import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../../constants/colors';
import AdminHeader from '../../components/admin/AdminHeader';
import StatCard from '../../components/admin/StatCard';
import StatusBadge from '../../components/admin/StatusBadge';
import { useGetAnalyticsQuery } from '../../api/adminApi';
import { formatAnalyticsPeriod, normalizeAdminAnalyticsResponse } from '../../utils/adminAnalytics';

const AdminAnalyticsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'last30'>('month');
  const { currentData, isFetching, error, refetch } = useGetAnalyticsQuery({ period });

  const {
    totalRevenue    = 0,
    totalOrders     = 0,
    totalUsers      = 0,
    avgOrderValue   = 0,
    monthlyRevenue  = [],
    topProducts     = [],
    recentOrders    = [],
    startDate,
    endDate,
    period: responsePeriod,
  } = normalizeAdminAnalyticsResponse(currentData);

  const maxMonthly = Math.max(1, ...monthlyRevenue.map((m) => m.revenue));

  if (isFetching && !currentData) {
    return (
      <View style={styles.safe}>
        <AdminHeader title="Sales Analytics" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text style={styles.loadingText}>Loading analytics...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.safe}>
        <AdminHeader title="Sales Analytics" onBack={() => navigation.goBack()} />
        <View style={styles.center}>
          <Text style={styles.errorText}>Failed to load analytics</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={refetch} activeOpacity={0.9}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <AdminHeader title="Sales Analytics" onBack={() => navigation.goBack()} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        <View style={styles.periodBadge}>
          <Text style={styles.periodText}>Revenue from paid orders · {formatAnalyticsPeriod(responsePeriod, startDate, endDate)}</Text>
        </View>

        <View style={styles.periodOptions} accessibilityRole="tablist">
          {([
            ['day', 'Today'],
            ['week', '7 days'],
            ['month', 'This month'],
            ['last30', '30 days'],
          ] as const).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              accessibilityRole="tab"
              accessibilityState={{ selected: period === value }}
              style={[styles.periodOption, period === value && styles.periodOptionSelected]}
              onPress={() => setPeriod(value)}
              disabled={isFetching}
            >
              <Text style={[styles.periodOptionText, period === value && styles.periodOptionTextSelected]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Summary Cards ── */}
        <View style={styles.gridRow}>
          <StatCard
            title="Paid Order Revenue"
            value={`₹${totalRevenue.toLocaleString('en-IN')}`}
            iconName="cash-outline"
          />
          <View style={styles.gap} />
          <StatCard
            title="Total Orders"
            value={totalOrders}
            iconName="cart-outline"
          />
        </View>
        <View style={[styles.gridRow, { marginBottom: 16 }]}>
          <StatCard
            title="User Accounts"
            value={totalUsers}
            iconName="people-outline"
          />
          <View style={styles.gap} />
          <StatCard
            title="Avg Order Value"
            value={`₹${avgOrderValue.toLocaleString('en-IN')}`}
            iconName="trending-up-outline"
          />
        </View>

        {/* ── Monthly Revenue ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Monthly Revenue</Text>
          {monthlyRevenue.length === 0 ? (
            <Text style={styles.muted}>No revenue data available</Text>
          ) : (
            monthlyRevenue.map((m) => {
              const pct = (m.revenue / maxMonthly) * 100;
              return (
                <View key={m.month} style={styles.monthRow}>
                  <Text style={styles.monthLabel}>{m.month}</Text>
                  <View style={styles.barWrap}>
                    <View style={[styles.bar, { width: `${pct}%` }]} />
                  </View>
                  <Text style={styles.monthValue}>
                    ₹{m.revenue.toLocaleString('en-IN')}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* ── Top Products ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Top Selling Products</Text>
          {topProducts.length === 0 ? (
            <Text style={styles.muted}>No product data available</Text>
          ) : (
            topProducts.map((p, idx) => (
              <View key={`${p.name}-${idx}`} style={styles.topProductRow}>
                <Text style={styles.rank}>#{idx + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.topName} numberOfLines={1}>{p.name}</Text>
                  <Text style={styles.muted}>
                    {p.totalQuantity} sold · ₹{p.totalRevenue.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* ── Recent Orders ── */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Recent Orders</Text>
          {recentOrders.length === 0 ? (
            <Text style={styles.muted}>No recent orders</Text>
          ) : (
            recentOrders.map((o) => (
              <View key={o.id} style={styles.recentRow}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.recentCustomer} numberOfLines={1}>
                    {o.customerName}
                  </Text>
                  <Text style={styles.muted}>
                    ₹{o.totalAmount.toLocaleString('en-IN')} · {o.createdAt.slice(0, 10)}
                  </Text>
                </View>
                <StatusBadge status={String(o.orderStatus || '').toUpperCase()} />
              </View>
            ))
          )}
        </View>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safe:            { flex: 1, backgroundColor: Colors.background },
  scroll:          { flex: 1 },
  content:         { padding: 16, paddingBottom: 32 },
  periodBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eef2ff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e0e7ff',
  },
  periodText: { fontSize: 12, fontWeight: '700', color: '#6366f1' },
  periodOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  periodOption: { borderWidth: 1, borderColor: Colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.white },
  periodOptionSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  periodOptionText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '800' },
  periodOptionTextSelected: { color: Colors.white },
  gridRow:         { flexDirection: 'row', marginBottom: 12 },
  gap:             { width: 12 },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle:    { fontSize: 14, fontWeight: '900', color: Colors.textPrimary, marginBottom: 12 },
  muted:           { fontSize: 12, color: Colors.textMuted, fontWeight: '700' },
  monthRow:        { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  monthLabel:      { width: 64, fontSize: 11, fontWeight: '800', color: Colors.textSecondary },
  barWrap:         { flex: 1, height: 8, borderRadius: 999, backgroundColor: Colors.background, overflow: 'hidden' },
  bar:             { height: '100%', borderRadius: 999, backgroundColor: Colors.primary },
  monthValue:      { width: 90, textAlign: 'right', fontSize: 11, fontWeight: '900', color: Colors.textPrimary },
  topProductRow:   { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  rank:            { width: 32, fontSize: 12, fontWeight: '900', color: Colors.textSecondary },
  topName:         { fontSize: 13, fontWeight: '900', color: Colors.textPrimary },
  recentRow:       { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  recentCustomer:  { fontSize: 13, fontWeight: '900', color: Colors.textPrimary },
  center:          { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText:     { marginTop: 12, fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  errorText:       { fontSize: 14, fontWeight: '900', color: Colors.error },
  retryBtn:        { marginTop: 12, height: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  retryText:       { color: Colors.white, fontWeight: '900' },
});

export default AdminAnalyticsScreen;
