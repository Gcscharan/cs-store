import { detectImpossibleJump, validateLocationPayload } from "../trackingValidation";

const NOW = new Date("2026-12-07T12:00:00.000Z");
const validBody = (overrides: Record<string, unknown> = {}) => ({
  schemaVersion: 1,
  riderId: "rider-1",
  orderId: "order-1",
  seq: 1,
  lat: 17.0956,
  lng: 80.6089,
  accuracyM: 15,
  deviceTs: NOW.toISOString(),
  ...overrides,
});

describe("tracking location payload validation", () => {
  it("accepts a valid sample and canonicalizes its timestamp", () => {
    const result = validateLocationPayload({ body: validBody(), authRiderId: "rider-1", now: NOW });
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        schemaVersion: 1,
        riderId: "rider-1",
        orderId: "order-1",
        seq: 1,
        lat: 17.0956,
        lng: 80.6089,
        accuracyM: 15,
        deviceTs: NOW.toISOString(),
      }),
    });
  });

  it.each([
    ["unsupported schema", { schemaVersion: 2 }, "schema_version"],
    ["rider identity spoofing", { riderId: "other-rider" }, "auth_mismatch"],
    ["missing order", { orderId: "" }, "bad_seq"],
    ["negative sequence", { seq: -1 }, "bad_seq"],
    ["fractional sequence", { seq: 1.5 }, "bad_seq"],
    ["latitude out of range", { lat: 90.01 }, "bad_coords"],
    ["nonfinite longitude", { lng: "Infinity" }, "bad_coords"],
    ["zero accuracy", { accuracyM: 0 }, "bad_accuracy"],
    ["accuracy over schema limit", { accuracyM: 5001 }, "bad_accuracy"],
    ["invalid timestamp", { deviceTs: "not-a-date" }, "bad_timestamp"],
    ["stale timestamp", { deviceTs: "2026-12-07T11:49:59.999Z" }, "timestamp_skew"],
    ["negative speed", { speedMps: -1 }, "impossible_speed"],
    ["out-of-range heading", { headingDeg: 360 }, "bad_timestamp"],
  ] as const)("rejects %s", (_name, overrides, reason) => {
    const result = validateLocationPayload({
      body: validBody(overrides as Record<string, unknown>),
      authRiderId: "rider-1",
      now: NOW,
    });
    expect(result).toEqual({ ok: false, reason });
  });

  it("rejects impossible jumps but allows plausible movement", () => {
    const prev = { lat: 17.0956, lng: 80.6089, deviceTs: NOW.toISOString() };
    expect(detectImpossibleJump({
      prev,
      next: { lat: 18, lng: 80.6089, deviceTs: new Date(NOW.getTime() + 10_000).toISOString() },
    })).toEqual({ ok: false, reason: "impossible_speed" });

    expect(detectImpossibleJump({
      prev,
      next: { lat: 17.096, lng: 80.609, deviceTs: new Date(NOW.getTime() + 60_000).toISOString() },
    })).toEqual({ ok: true });
  });
});
