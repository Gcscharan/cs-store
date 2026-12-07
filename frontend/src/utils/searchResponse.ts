export interface NormalizedSearchResponse<T> {
  data?: T[];
  products: T[];
  page: number;
  total: number;
  limit?: number;
  [key: string]: unknown;
}

/** Add the `products` alias expected by web search consumers while retaining
 * the backend's original `data` array and pagination metadata. */
export function normalizeSearchProductsResponse<T = unknown>(
  response: unknown,
): NormalizedSearchResponse<T> {
  const body =
    response && typeof response === 'object' && !Array.isArray(response)
      ? (response as Record<string, unknown>)
      : {};
  const products = Array.isArray(body.products)
    ? (body.products as T[])
    : Array.isArray(body.data)
      ? (body.data as T[])
      : [];

  return {
    ...body,
    products,
    page: typeof body.page === 'number' ? body.page : 1,
    total: typeof body.total === 'number' ? body.total : products.length,
  };
}

export interface NormalizedProductListResponse<T> {
  products: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  pagination?: Record<string, unknown>;
  [key: string]: unknown;
}

/** Flatten the catalog controller's nested pagination metadata without
 * discarding its original pagination object. */
export function normalizeProductListResponse<T = unknown>(
  response: unknown,
): NormalizedProductListResponse<T> {
  const body = response && typeof response === "object" && !Array.isArray(response)
    ? response as Record<string, unknown>
    : {};
  const pagination = body.pagination && typeof body.pagination === "object"
    ? body.pagination as Record<string, unknown>
    : {};
  const products = Array.isArray(body.products) ? body.products as T[] : [];
  const page = numberOr(pagination.page, numberOr(body.page, 1));
  const limit = numberOr(pagination.limit, numberOr(body.limit, products.length));
  const total = numberOr(pagination.total, numberOr(body.total, products.length));
  const totalPages = numberOr(pagination.pages, numberOr(body.totalPages, limit > 0 ? Math.ceil(total / limit) : 0));

  return {
    ...body,
    products,
    pagination: Object.keys(pagination).length ? pagination : undefined,
    page,
    limit,
    total,
    totalPages,
    hasMore: typeof body.hasMore === "boolean" ? body.hasMore : page < totalPages,
  };
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
