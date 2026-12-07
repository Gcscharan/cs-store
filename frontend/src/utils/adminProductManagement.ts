export type AdminProductBulkResult = {
  created: number;
  failed: number;
  errors: string[];
};

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : {};

const finiteCount = (value: unknown, fallback: number): number => {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : fallback;
};

export function normalizeAdminProductBulkResult(
  response: unknown,
  submittedCount: number,
): AdminProductBulkResult {
  const data = asRecord(response);
  const errors = Array.isArray(data.errors)
    ? data.errors.filter((item): item is string => typeof item === "string")
    : [];

  return {
    created: finiteCount(data.created, submittedCount),
    failed: finiteCount(data.failed, errors.length),
    errors,
  };
}

export function getAdminProductActionError(value: unknown, fallback: string): string {
  const error = asRecord(value);
  const data = asRecord(error.data);
  for (const candidate of [data.message, data.error, error.message]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return fallback;
}
