import type { AdminInventoryItem, CreateInventoryAdjustment } from '../api/adminInventoryApi';

export function getInventoryValues(item: Pick<AdminInventoryItem, 'stock' | 'reservedStock' | 'availableStock' | 'lowStockThreshold'>) {
  const stock = Number.isFinite(Number(item.stock)) ? Math.max(0, Number(item.stock)) : 0;
  const reservedStock = Number.isFinite(Number(item.reservedStock)) ? Math.max(0, Number(item.reservedStock)) : 0;
  const availableStock = Number.isFinite(Number(item.availableStock))
    ? Math.max(0, Number(item.availableStock))
    : Math.max(0, stock - reservedStock);
  const lowStockThreshold = Number.isFinite(Number(item.lowStockThreshold))
    ? Math.max(0, Number(item.lowStockThreshold))
    : 0;

  return { stock, reservedStock, availableStock, lowStockThreshold };
}

export function buildInventoryAdjustment(
  productId: string,
  deltaInput: string,
  reasonInput: string,
  idempotencyKey: string,
): { value?: CreateInventoryAdjustment; error?: string } {
  const deltaText = deltaInput.trim();
  const delta = Number(deltaText);
  const reason = reasonInput.trim();

  if (!productId.trim()) return { error: 'Select a product before adjusting stock.' };
  if (!deltaText || !Number.isFinite(delta) || delta === 0) {
    return { error: 'Enter a non-zero numeric stock adjustment.' };
  }
  if (!reason) return { error: 'Enter a reason for this stock adjustment.' };
  if (!idempotencyKey.trim()) return { error: 'Could not prepare a safe adjustment request. Try again.' };

  return { value: { productId, delta, reason, idempotencyKey } };
}

export function createInventoryAdjustmentKey(): string {
  return `inventory-adjustment-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
