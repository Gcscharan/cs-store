import { resolveAnalyticsDateRange } from "../analyticsDateRange";

describe("resolveAnalyticsDateRange", () => {
  const now = new Date("2026-12-07T15:30:00.000Z");

  it("uses UTC calendar boundaries for day and month periods", () => {
    const day = resolveAnalyticsDateRange("day", undefined, undefined, now);
    const month = resolveAnalyticsDateRange("month", undefined, undefined, now);
    expect(day.ok && day.value.startDate.toISOString()).toBe("2026-12-07T00:00:00.000Z");
    expect(month.ok && month.value.startDate.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(day.ok && day.value.endDate.toISOString()).toBe(now.toISOString());
  });

  it("retains inclusive explicit ISO boundary timestamps", () => {
    const result = resolveAnalyticsDateRange(
      "month",
      "2026-12-01T00:00:00Z",
      "2026-12-07T23:59:59.999Z",
      now,
    );
    expect(result).toEqual({
      ok: true,
      value: {
        period: "month",
        startDate: new Date("2026-12-01T00:00:00Z"),
        endDate: new Date("2026-12-07T23:59:59.999Z"),
      },
    });
  });

  it("includes the full UTC day for date-only end values", () => {
    const result = resolveAnalyticsDateRange("day", "2026-12-01", "2026-12-07", now);
    expect(result.ok && result.value.startDate.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(result.ok && result.value.endDate.toISOString()).toBe("2026-12-07T23:59:59.999Z");
  });

  it.each([
    ["missing from", "2026-12-01", undefined],
    ["missing to", undefined, "2026-12-07"],
    ["non-ISO date", "12/01/2026", "2026-12-07"],
    ["invalid calendar day", "2026-02-30", "2026-03-01"],
    ["un-zoned timestamp", "2026-12-01T00:00:00", "2026-12-07T00:00:00Z"],
    ["reversed range", "2026-12-08", "2026-12-07"],
  ])("rejects %s", (_label, from, to) => {
    expect(resolveAnalyticsDateRange("month", from, to, now)).toEqual({
      ok: false,
      error: "INVALID_DATE_RANGE",
    });
  });
});
