export type AnalyticsDateRange = {
  period: string;
  startDate: Date;
  endDate: Date;
};

export type AnalyticsDateRangeResult =
  | { ok: true; value: AnalyticsDateRange }
  | { ok: false; error: "INVALID_DATE_RANGE" };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIMESTAMP_WITH_ZONE =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/i;

function parseIsoBoundary(value: unknown, includeFullDay = false): Date | null {
  if (typeof value !== "string" || (!ISO_DATE.test(value) && !ISO_TIMESTAMP_WITH_ZONE.test(value))) {
    return null;
  }

  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return null;

  // Date-only inputs must be real calendar dates; JS otherwise rolls values such
  // as February 30 into March. Timestamp inputs also need valid calendar fields.
  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split("-").map(Number);
  const calendarCheck = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarCheck.getUTCFullYear() !== year ||
    calendarCheck.getUTCMonth() !== month - 1 ||
    calendarCheck.getUTCDate() !== day
  ) {
    return null;
  }

  if (includeFullDay && ISO_DATE.test(value)) {
    parsed.setUTCHours(23, 59, 59, 999);
  }
  return parsed;
}

/**
 * Resolve analytics boundaries with an explicit UTC convention. Explicit
 * `from`/`to` values retain the API's inclusive `$lte` end-boundary behavior.
 * Date-only `to` values include the full UTC calendar day; zoned timestamps
 * retain their exact instant.
 */
export function resolveAnalyticsDateRange(
  periodInput: unknown,
  fromInput: unknown,
  toInput: unknown,
  now = new Date(),
): AnalyticsDateRangeResult {
  const period = typeof periodInput === "string" && periodInput ? periodInput : "month";
  const hasFrom = fromInput !== undefined;
  const hasTo = toInput !== undefined;

  if (hasFrom !== hasTo) return { ok: false, error: "INVALID_DATE_RANGE" };

  if (hasFrom && hasTo) {
    const startDate = parseIsoBoundary(fromInput);
    const endDate = parseIsoBoundary(toInput, true);
    if (!startDate || !endDate || startDate.getTime() > endDate.getTime()) {
      return { ok: false, error: "INVALID_DATE_RANGE" };
    }
    return { ok: true, value: { period, startDate, endDate } };
  }

  const endDate = new Date(now.getTime());
  let startDate: Date;
  if (period === "day") {
    startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  } else if (period === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "month") {
    startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  } else {
    // Preserve the existing default for unknown period values: rolling 30 days.
    startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  return { ok: true, value: { period, startDate, endDate } };
}
