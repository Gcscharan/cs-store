import { hasMoreReviewPages, mergeReviewPage, normalizeReviewsResponse } from '../reviewResponse';

describe('normalizeReviewsResponse', () => {
  it('unwraps the API envelope and maps server pagination, stats and reviewer identity', () => {
    const normalized = normalizeReviewsResponse({
      success: true,
      data: {
        reviews: [{
          _id: 'review-1',
          productId: 'product-1',
          userId: 'user-1',
          user: { _id: 'user-1', name: 'Ravi' },
          rating: 5,
          createdAt: '2026-12-01T00:00:00.000Z',
        }],
        pagination: {
          currentPage: 2,
          totalPages: 4,
          totalItems: 37,
          itemsPerPage: 10,
          hasNextPage: true,
          hasPreviousPage: true,
        },
        stats: {
          averageRating: 4.6,
          totalReviews: 37,
          ratingBreakdown: { 1: 1, 2: 2, 3: 3, 4: 8, 5: 23 },
        },
      },
    });

    expect(normalized.total).toBe(37);
    expect(normalized.averageRating).toBe(4.6);
    expect(normalized.reviews[0].userName).toBe('Ravi');
    expect(normalized.reviews[0].comment).toBe('');
    expect(normalized.pagination?.currentPage).toBe(2);
  });

  it('normalizes mutation envelopes while preserving existing comment/image fields', () => {
    const normalized = normalizeReviewsResponse({
      success: true,
      data: {
        reviews: [{
          _id: 'review-2', userId: 'user-2', productId: 'product-2',
          rating: 4, comment: 'Good', images: [], user: { _id: 'user-2', name: 'Mina' }, createdAt: 'now',
        }],
        pagination: { currentPage: 1, totalPages: 1, totalItems: 1, itemsPerPage: 10, hasNextPage: false, hasPreviousPage: false },
        stats: { averageRating: 4, totalReviews: 1, ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 } },
      },
    });
    expect(normalized.reviews[0]).toMatchObject({ userName: 'Mina', comment: 'Good', rating: 4 });
  });
});

describe('review page helpers', () => {
  it('replaces on page one, appends later pages, and deduplicates overlap', () => {
    const first = [{ _id: 'a', rating: 4 }, { _id: 'b', rating: 5 }];
    const next = [{ _id: 'b', rating: 5 }, { _id: 'c', rating: 3 }];
    expect(mergeReviewPage([], first, 1)).toEqual(first);
    expect(mergeReviewPage(first, next, 2)).toEqual([first[0], first[1], next[1]]);
    expect(mergeReviewPage(first, next, 1)).toEqual(next);
  });

  it('determines whether more server pages remain from total count', () => {
    expect(hasMoreReviewPages(10, 11)).toBe(true);
    expect(hasMoreReviewPages(11, 11)).toBe(false);
  });
});
