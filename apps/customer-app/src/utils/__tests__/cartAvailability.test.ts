import { canIncreaseCartQuantity, getAvailableCartStock, getCartAvailabilityMessage } from '../cartAvailability';

describe('cart availability uses unreserved stock', () => {
  it('prefers the server computed available quantity', () => {
    expect(getAvailableCartStock({ stock: 10, reservedStock: 4, availableStock: 3 })).toBe(3);
  });

  it('derives availability only when both physical and reserved stock are known', () => {
    expect(getAvailableCartStock({ stock: 10, reservedStock: 4 })).toBe(6);
    expect(getAvailableCartStock({ stock: 10 })).toBeNull();
  });

  it('never reports negative available stock', () => {
    expect(getAvailableCartStock({ stock: 2, reservedStock: 3 })).toBe(0);
    expect(getCartAvailabilityMessage(1, 0)).toBe('out-of-stock');
  });

  it('blocks increments at available quantity and flags stale cart quantities', () => {
    expect(canIncreaseCartQuantity(4, 4)).toBe(false);
    expect(canIncreaseCartQuantity(3, 4)).toBe(true);
    expect(getCartAvailabilityMessage(5, 4)).toBe('insufficient-stock');
    expect(getCartAvailabilityMessage(3, 4)).toBeNull();
  });
});
