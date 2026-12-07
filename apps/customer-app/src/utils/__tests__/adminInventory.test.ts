import { buildInventoryAdjustment, getInventoryValues } from '../adminInventory';

describe('admin inventory display and adjustment input', () => {
  it('derives a safe available quantity when the API omits it', () => {
    expect(getInventoryValues({ stock: 9, reservedStock: 4, availableStock: NaN, lowStockThreshold: 5 })).toEqual({
      stock: 9,
      reservedStock: 4,
      availableStock: 5,
      lowStockThreshold: 5,
    });
  });

  it('does not allow available stock to become negative when reservations exceed stock', () => {
    expect(getInventoryValues({ stock: 2, reservedStock: 3, availableStock: -1, lowStockThreshold: 1 }).availableStock).toBe(0);
  });

  it('requires a non-zero finite delta and an explanation', () => {
    expect(buildInventoryAdjustment('p1', '0', 'cycle count', 'key').error).toMatch(/non-zero numeric/);
    expect(buildInventoryAdjustment('p1', 'Infinity', 'cycle count', 'key').error).toMatch(/non-zero numeric/);
    expect(buildInventoryAdjustment('p1', '-2', '   ', 'key').error).toMatch(/reason/);
  });

  it('allows fractional stock deltas where products are measured fractionally', () => {
    expect(buildInventoryAdjustment('p1', '0.5', 'weighted receipt', 'key').value?.delta).toBe(0.5);
  });

  it('builds the adjustment request without changing product identifiers or reason text', () => {
    expect(buildInventoryAdjustment('p1', '-3', 'damaged items removed', 'idempotency-1').value).toEqual({
      productId: 'p1',
      delta: -3,
      reason: 'damaged items removed',
      idempotencyKey: 'idempotency-1',
    });
  });
});
