import { describe, expect, it } from 'vitest';
import { canIncreaseCartQuantity, getAvailableCartStock, getCartAvailabilityMessage } from '../../utils/cartAvailability';

describe('cart stock availability', () => {
  it('prefers the server available-stock value', () => {
    expect(getAvailableCartStock({ stock: 10, reservedStock: 4, availableStock: 3 })).toBe(3);
  });

  it('derives availability only when both stock fields exist', () => {
    expect(getAvailableCartStock({ stock: 10, reservedStock: 4 })).toBe(6);
    expect(getAvailableCartStock({ stock: 10 })).toBeNull();
  });

  it('clamps corrupt negative availability to zero and reports stale cart quantities', () => {
    expect(getAvailableCartStock({ stock: 2, reservedStock: 3 })).toBe(0);
    expect(getCartAvailabilityMessage(1, 0)).toBe('out-of-stock');
    expect(getCartAvailabilityMessage(5, 4)).toBe('insufficient-stock');
  });

  it('disables quantity increases at the available quantity', () => {
    expect(canIncreaseCartQuantity(4, 4)).toBe(false);
    expect(canIncreaseCartQuantity(3, 4)).toBe(true);
    expect(canIncreaseCartQuantity(3, null)).toBe(true);
  });
});
