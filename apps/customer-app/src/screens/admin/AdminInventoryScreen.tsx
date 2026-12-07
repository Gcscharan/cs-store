import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors } from '../../constants/colors';
import AdminHeader from '../../components/admin/AdminHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { LoadingState } from '../../components/common/LoadingState';
import {
  useCreateInventoryAdjustmentMutation,
  useGetAdminInventoryQuery,
  useGetInventoryAdjustmentsQuery,
} from '../../api/adminInventoryApi';
import type { AdminInventoryItem } from '../../api/adminInventoryApi';
import { buildInventoryAdjustment, createInventoryAdjustmentKey, getInventoryValues } from '../../utils/adminInventory';

const PAGE_SIZE = 30;

function getErrorMessage(error: unknown): string {
  const value = error as { data?: { message?: string; error?: string }; message?: string } | undefined;
  return value?.data?.message || value?.data?.error || value?.message || 'Please try again.';
}

const AdminInventoryScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<AdminInventoryItem | null>(null);
  const [deltaInput, setDeltaInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const pendingAdjustment = useRef<{ signature: string; key: string } | null>(null);
  const [historyProductId, setHistoryProductId] = useState<string | null>(null);
  const inventoryQuery = useGetAdminInventoryQuery({ page, limit: PAGE_SIZE });
  const historyQuery = useGetInventoryAdjustmentsQuery(
    { productId: historyProductId || '', page: 1, limit: 10 },
    { skip: !historyProductId },
  );
  const [createAdjustment, adjustmentState] = useCreateInventoryAdjustmentMutation();

  const items = inventoryQuery.data?.items || [];
  const lowStockCount = useMemo(() => items.filter((item) => item.isLowStock || item.isCriticalStock).length, [items]);
  const totalPages = Math.max(1, Math.ceil((inventoryQuery.data?.total || 0) / PAGE_SIZE));

  const openAdjustment = (item: AdminInventoryItem) => {
    setSelectedProduct(item);
    setDeltaInput('');
    setReasonInput('');
    pendingAdjustment.current = null;
  };

  const submitAdjustment = async () => {
    if (!selectedProduct) return;
    const signature = `${selectedProduct.productId}\u0000${deltaInput.trim()}\u0000${reasonInput.trim()}`;
    if (!pendingAdjustment.current || pendingAdjustment.current.signature !== signature) {
      pendingAdjustment.current = { signature, key: createInventoryAdjustmentKey() };
    }
    const input = buildInventoryAdjustment(selectedProduct.productId, deltaInput, reasonInput, pendingAdjustment.current.key);
    if (input.error || !input.value) {
      Alert.alert('Check adjustment', input.error || 'Enter a valid adjustment.');
      return;
    }

    try {
      const result = await createAdjustment(input.value).unwrap();
      pendingAdjustment.current = null;
      setSelectedProduct(null);
      Alert.alert(
        result.replayed ? 'Adjustment already recorded' : 'Stock updated',
        `${result.adjustment.beforeStock} → ${result.adjustment.afterStock} units. Available: ${result.adjustment.availableStock}.`,
      );
    } catch (error) {
      Alert.alert('Stock was not changed', getErrorMessage(error));
    }
  };

  const renderHistory = (productId: string) => {
    if (historyProductId !== productId) return null;
    if (historyQuery.isLoading) return <ActivityIndicator style={styles.historyLoading} color={Colors.primary} />;
    if (historyQuery.error) {
      return <Text style={styles.historyError}>Could not load adjustment history. Pull to refresh and try again.</Text>;
    }
    const records = historyQuery.data?.items || [];
    if (!records.length) return <Text style={styles.emptyHistory}>No stock adjustments recorded.</Text>;
    return (
      <View style={styles.historyWrap}>
        <Text style={styles.historyTitle}>Recent adjustments</Text>
        {records.map((record) => (
          <View key={record.id} style={styles.historyRow}>
            <View style={styles.historyMain}>
              <Text style={[styles.delta, record.delta > 0 ? styles.deltaPositive : styles.deltaNegative]}>
                {record.delta > 0 ? '+' : ''}{record.delta}
              </Text>
              <Text style={styles.historyReason}>{record.reason}</Text>
            </View>
            <Text style={styles.historyDate}>{new Date(record.createdAt).toLocaleDateString()}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderItem = ({ item }: { item: AdminInventoryItem }) => {
    const values = getInventoryValues(item);
    const invariantViolation = Boolean(item.invariantViolation) || values.reservedStock > values.stock;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeading}>
          <View style={styles.productInfo}>
            <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
            {item.sku ? <Text style={styles.sku}>SKU {item.sku}</Text> : null}
          </View>
          {item.isLowStock || item.isCriticalStock ? (
            <View style={[styles.lowStockBadge, item.isCriticalStock && styles.criticalBadge]}>
              <Text style={[styles.lowStockText, item.isCriticalStock && styles.criticalText]}>
                {item.isCriticalStock ? 'CRITICAL' : 'LOW STOCK'}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.metrics}>
          <Metric label="Physical" value={values.stock} />
          <Metric label="Reserved" value={values.reservedStock} />
          <Metric label="Available" value={values.availableStock} emphasize />
        </View>
        <Text style={styles.threshold}>
          Low: {values.lowStockThreshold} · Critical: {item.criticalStockThreshold ?? '—'} units
        </Text>
        {invariantViolation ? (
          <View style={styles.invariantWarning}>
            <Ionicons name="warning-outline" size={16} color={Colors.error} />
            <Text style={styles.invariantText}>Reserved quantity exceeds physical stock. New adjustments are blocked by the server.</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <Pressable style={styles.secondaryButton} onPress={() => setHistoryProductId(historyProductId === item.productId ? null : item.productId)}>
            <Ionicons name="time-outline" size={16} color={Colors.primary} />
            <Text style={styles.secondaryButtonText}>{historyProductId === item.productId ? 'Hide history' : 'History'}</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={() => openAdjustment(item)}>
            <Ionicons name="create-outline" size={16} color={Colors.white} />
            <Text style={styles.primaryButtonText}>Adjust stock</Text>
          </Pressable>
        </View>
        {renderHistory(item.productId)}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <AdminHeader title="Inventory" onBack={() => navigation.goBack()} />
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Products</Text>
          <Text style={styles.summaryValue}>{inventoryQuery.data?.total ?? '—'}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Low stock on page</Text>
          <Text style={[styles.summaryValue, lowStockCount > 0 && styles.summaryWarning]}>{lowStockCount}</Text>
        </View>
        <Pressable style={styles.refreshButton} onPress={inventoryQuery.refetch} accessibilityLabel="Refresh inventory">
          <Ionicons name="refresh-outline" size={20} color={Colors.primary} />
        </Pressable>
      </View>

      {inventoryQuery.isLoading ? <LoadingState /> : inventoryQuery.error ? (
        <ErrorState message="Failed to load inventory" onRetry={inventoryQuery.refetch} screenName="AdminInventory" />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.productId}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={inventoryQuery.isFetching} onRefresh={inventoryQuery.refetch} />}
          ListEmptyComponent={<EmptyState title="No products in inventory" description="Products will appear here when available." />}
          ListFooterComponent={inventoryQuery.data?.total ? (
            <View style={styles.pagination}>
              <Pressable disabled={page <= 1} onPress={() => setPage((value) => Math.max(1, value - 1))} style={[styles.pageButton, page <= 1 && styles.pageDisabled]}>
                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>
              <Text style={styles.pageLabel}>Page {page} of {totalPages}</Text>
              <Pressable disabled={page >= totalPages} onPress={() => setPage((value) => Math.min(totalPages, value + 1))} style={[styles.pageButton, page >= totalPages && styles.pageDisabled]}>
                <Text style={styles.pageButtonText}>Next</Text>
              </Pressable>
            </View>
          ) : null}
        />
      )}

      <Modal transparent animationType="slide" visible={Boolean(selectedProduct)} onRequestClose={() => setSelectedProduct(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adjust stock</Text>
            <Text style={styles.modalProduct}>{selectedProduct?.name}</Text>
            {selectedProduct ? (
              <Text style={styles.modalAvailable}>
                Physical {getInventoryValues(selectedProduct).stock} · Reserved {getInventoryValues(selectedProduct).reservedStock} · Available {getInventoryValues(selectedProduct).availableStock}
              </Text>
            ) : null}
            <TextInput
              style={styles.input}
              value={deltaInput}
              onChangeText={setDeltaInput}
              keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
              placeholder="Quantity change (e.g. 12 or -3)"
              accessibilityLabel="Stock quantity change"
            />
            <TextInput
              style={[styles.input, styles.reasonInput]}
              value={reasonInput}
              onChangeText={setReasonInput}
              placeholder="Reason for adjustment"
              maxLength={200}
              multiline
              accessibilityLabel="Adjustment reason"
            />
            <Text style={styles.inputHint}>Use a positive number to add stock or a negative number to remove it.</Text>
            {adjustmentState.error ? <Text style={styles.modalError}>{getErrorMessage(adjustmentState.error)}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable style={styles.cancelButton} onPress={() => setSelectedProduct(null)} disabled={adjustmentState.isLoading}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.primaryButton, adjustmentState.isLoading && styles.buttonDisabled]} onPress={submitAdjustment} disabled={adjustmentState.isLoading}>
                {adjustmentState.isLoading ? <ActivityIndicator size="small" color={Colors.white} /> : <Text style={styles.primaryButtonText}>Save adjustment</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const Metric: React.FC<{ label: string; value: number; emphasize?: boolean }> = ({ label, value, emphasize }) => (
  <View style={styles.metric}>
    <Text style={styles.metricLabel}>{label}</Text>
    <Text style={[styles.metricValue, emphasize && styles.metricEmphasis]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  summaryRow: { flexDirection: 'row', alignItems: 'stretch', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  summaryCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.border },
  summaryLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  summaryValue: { color: Colors.textPrimary, fontSize: 20, fontWeight: '900', marginTop: 4 },
  summaryWarning: { color: Colors.error },
  refreshButton: { width: 46, borderRadius: 12, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 12, paddingBottom: 24, flexGrow: 1 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: Colors.border },
  cardHeading: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontWeight: '900', color: Colors.textPrimary },
  sku: { fontSize: 11, color: Colors.textMuted, marginTop: 3 },
  lowStockBadge: { backgroundColor: '#fff7ed', borderColor: '#fed7aa', borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  lowStockText: { fontSize: 9, fontWeight: '900', color: '#c2410c' },
  criticalBadge: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  criticalText: { color: Colors.error },
  metrics: { flexDirection: 'row', marginTop: 14, paddingVertical: 10, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.border },
  metric: { flex: 1, alignItems: 'center' },
  metricLabel: { color: Colors.textSecondary, fontSize: 10, fontWeight: '700' },
  metricValue: { color: Colors.textPrimary, fontSize: 18, fontWeight: '900', marginTop: 4 },
  metricEmphasis: { color: Colors.primary },
  threshold: { color: Colors.textMuted, fontSize: 11, marginTop: 9 },
  invariantWarning: { flexDirection: 'row', gap: 6, backgroundColor: '#fef2f2', padding: 9, borderRadius: 8, marginTop: 10 },
  invariantText: { color: Colors.error, fontSize: 11, fontWeight: '700', flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 12 },
  secondaryButton: { minHeight: 40, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  secondaryButtonText: { color: Colors.primary, fontSize: 12, fontWeight: '800' },
  primaryButton: { minHeight: 40, backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  primaryButtonText: { color: Colors.white, fontSize: 12, fontWeight: '900' },
  historyWrap: { borderTopWidth: 1, borderColor: Colors.border, paddingTop: 10, marginTop: 12 },
  historyTitle: { fontSize: 12, fontWeight: '900', color: Colors.textPrimary, marginBottom: 6 },
  historyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderColor: Colors.background },
  historyMain: { flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 },
  delta: { minWidth: 42, fontWeight: '900', fontSize: 13 },
  deltaPositive: { color: '#15803d' },
  deltaNegative: { color: Colors.error },
  historyReason: { color: Colors.textPrimary, fontSize: 11, flex: 1 },
  historyDate: { color: Colors.textMuted, fontSize: 10 },
  historyLoading: { padding: 12 },
  historyError: { color: Colors.error, fontSize: 11, paddingVertical: 8 },
  emptyHistory: { color: Colors.textMuted, fontSize: 11, paddingVertical: 8 },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  pageButton: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  pageDisabled: { opacity: 0.45 },
  pageButtonText: { color: Colors.primary, fontSize: 11, fontWeight: '800' },
  pageLabel: { color: Colors.textSecondary, fontSize: 11, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: Colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 28 },
  modalTitle: { color: Colors.textPrimary, fontSize: 19, fontWeight: '900' },
  modalProduct: { color: Colors.primary, fontSize: 14, fontWeight: '800', marginTop: 6 },
  modalAvailable: { color: Colors.textSecondary, fontSize: 11, marginTop: 5, marginBottom: 14 },
  input: { minHeight: 48, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 12, color: Colors.textPrimary, fontSize: 14, marginTop: 10 },
  reasonInput: { minHeight: 76, paddingTop: 12, textAlignVertical: 'top' },
  inputHint: { color: Colors.textMuted, fontSize: 10, marginTop: 6 },
  modalError: { color: Colors.error, fontSize: 11, fontWeight: '700', marginTop: 8 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 18 },
  cancelButton: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14 },
  cancelText: { color: Colors.textSecondary, fontWeight: '800' },
  buttonDisabled: { opacity: 0.6 },
});

export default AdminInventoryScreen;
