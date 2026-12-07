export interface CartStockFields {
  stock?: unknown;
  reservedStock?: unknown;
  availableStock?: unknown;
}

function finiteNonNegative(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const numberValue = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numberValue) && numberValue >= 0 ? numberValue : null;
}

/** Physical stock alone is not availability because some units may be reserved. */
export function getAvailableCartStock(fields: CartStockFields): number | null {
  const explicitAvailable = finiteNonNegative(fields.availableStock);
  if (explicitAvailable !== null) return explicitAvailable;

  const physical = finiteNonNegative(fields.stock);
  const reserved = finiteNonNegative(fields.reservedStock);
  if (physical === null || reserved === null) return null;
  return Math.max(0, physical - reserved);
}

export function canIncreaseCartQuantity(quantity: number, available: number | null, maximum = 99): boolean {
  if (!Number.isFinite(quantity) || quantity >= maximum) return false;
  return available === null || quantity < available;
}

export function getCartAvailabilityMessage(quantity: number, available: number | null): 'out-of-stock' | 'insufficient-stock' | null {
  if (available === null) return null;
  if (available <= 0) return 'out-of-stock';
  if (quantity > available) return 'insufficient-stock';
  return null;
}
