import { normalizeProductListResponse } from '../searchResponse';

describe('normalizeProductListResponse', () => {
  it('flattens nested catalog pagination and keeps the source metadata', () => {
    const products = [{ _id: 'p1' }];
    expect(normalizeProductListResponse({ products, pagination: { page: 2, limit: 12, total: 25, pages: 3 } })).toMatchObject({
      products, page: 2, limit: 12, total: 25, totalPages: 3, hasMore: true,
      pagination: { page: 2, limit: 12, total: 25, pages: 3 },
    });
  });

  it('returns consistent defaults for incomplete payloads', () => {
    expect(normalizeProductListResponse(null)).toMatchObject({ products: [], page: 1, total: 0, hasMore: false });
    expect(normalizeProductListResponse({ products: [{ _id: 'p2' }] })).toMatchObject({ total: 1, totalPages: 1 });
  });
});
