import { describe, expect, it } from 'vitest';
import { normalizeSearchProductsResponse } from '../../utils/searchResponse';

describe('normalizeSearchProductsResponse', () => {
  it('exposes backend data as products and retains pagination metadata', () => {
    const products = [{ _id: 'p1', name: 'Rice' }];
    const response = { data: products, total: 17, page: 2, limit: 12, query: 'rice' };

    expect(normalizeSearchProductsResponse(response)).toEqual({
      ...response,
      products,
    });
  });

  it('preserves an already normalized products array', () => {
    const products = [{ _id: 'p2' }];

    expect(normalizeSearchProductsResponse({ products, total: 1, page: 1 })).toMatchObject({
      products,
      total: 1,
      page: 1,
    });
  });

  it('returns an empty, well-formed result for invalid or empty payloads', () => {
    expect(normalizeSearchProductsResponse(null)).toEqual({ products: [], page: 1, total: 0 });
    expect(normalizeSearchProductsResponse({ data: 'unexpected' })).toEqual({ products: [], page: 1, total: 0, data: 'unexpected' });
  });
});
