export interface NormalizedReview {
  _id: string;
  userId: string;
  userName?: string;
  productId: string;
  rating: number;
  comment?: string;
  images?: string[];
  createdAt: string;
  updatedAt?: string;
  user?: { _id: string; name: string };
}

export interface NormalizedReviewsResponse {
  reviews: NormalizedReview[];
  total: number;
  averageRating: number;
  ratingBreakdown: { 1: number; 2: number; 3: number; 4: number; 5: number };
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

type ReviewEnvelope<T> = { success?: boolean; data?: T };

export const normalizeReview = (review: any): NormalizedReview => ({
  ...review,
  userId: String(review?.userId ?? review?.user?._id ?? ''),
  userName: review?.userName ?? review?.user?.name,
  comment: review?.comment ?? '',
});

export const normalizeReviewsResponse = (
  response: ReviewEnvelope<{
    reviews?: any[];
    pagination?: NormalizedReviewsResponse['pagination'];
    stats?: {
      averageRating?: number;
      totalReviews?: number;
      ratingBreakdown?: NormalizedReviewsResponse['ratingBreakdown'];
    };
  }> | NormalizedReviewsResponse,
): NormalizedReviewsResponse => {
  const wrapped = response as ReviewEnvelope<any>;
  // Also accept the normalized legacy shape to keep consumers/test fixtures compatible.
  if (Array.isArray((response as NormalizedReviewsResponse)?.reviews) && !wrapped.data) {
    return response as NormalizedReviewsResponse;
  }

  const data = wrapped?.data ?? {};
  const pagination = data.pagination;
  const stats = data.stats ?? {};
  return {
    reviews: (data.reviews ?? []).map(normalizeReview),
    total: pagination?.totalItems ?? stats.totalReviews ?? 0,
    averageRating: stats.averageRating ?? 0,
    ratingBreakdown: stats.ratingBreakdown ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    pagination,
  };
};

export const normalizeReviewMutationResponse = (response: ReviewEnvelope<any> | any) =>
  normalizeReview(response?.data ?? response);

export const mergeReviewPage = <T extends { _id: string }>(
  previous: T[],
  incoming: T[],
  page: number,
): T[] => {
  const combined = page === 1 ? incoming : [...previous, ...incoming];
  return Array.from(new Map(combined.map((review) => [review._id, review])).values());
};

export const hasMoreReviewPages = (loadedCount: number, totalCount: number): boolean =>
  loadedCount < totalCount;
