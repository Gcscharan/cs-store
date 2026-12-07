import { normalizeSearchProductsResponse } from '../searchResponse';

describe('normalizeSearchProductsResponse', () => {
  it('maps the backend data array to products without losing paging data', () => {
    const products = [{ _id: 'p1', name: 'Rice' }];
    const response = { data: products, total: 17, page: 2, limit: 12, query: 'rice' };

    expect(normalizeSearchProductsResponse(response)).toEqual({
      ...response,
      products,
    });
  });

  it('uses existing products and provides safe defaults for missing metadata', () => {
    const products = [{ _id: 'p2' }];

    expect(normalizeSearchProductsResponse({ products })).toMatchObject({
      products,
      page: 1,
      total: 1,
    });
  });

  it('returns an empty product list for an invalid payload', () => {
    expect(normalizeSearchProductsResponse(null)).toEqual({ products: [], page: 1, total: 0 });
  });
});
