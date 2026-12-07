import express from "express";
import request from "supertest";

jest.mock("../../middleware/auth", () => {
  const actual = jest.requireActual("../../middleware/auth");
  return {
    ...actual,
    authenticateToken: (req: any, res: any, next: () => void) => {
      const authorization = String(req.headers.authorization || "");
      if (!authorization.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
      }
      req.user = { _id: "feature-flag-actor", role: authorization.slice(7) };
      next();
    },
  };
});

jest.mock("../../middleware/auditLog", () => ({
  auditLog: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import featureFlagsRoutes from "../featureFlagsApi";

const app = express();
app.use(express.json());
app.use("/api", featureFlagsRoutes);

describe("feature flag API authorization and validation", () => {
  const originalFlags: Record<string, boolean> = {
    socketEnabled: true,
    paymentRecovery: true,
    realtimeTracking: true,
    offlineQueue: true,
    kycEnabled: true,
    upiVerificationRequired: true,
    sentryEnabled: true,
  };

  afterEach(async () => {
    await request(app)
      .put("/api/admin/feature-flags")
      .set("Authorization", "Bearer admin")
      .send(originalFlags);
  });

  it("allows public reads while requiring an authenticated admin to update flags", async () => {
    const publicResponse = await request(app).get("/api/config/feature-flags");
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.flags).toMatchObject(originalFlags);

    const anonymousWrite = await request(app)
      .put("/api/admin/feature-flags")
      .send({ socketEnabled: false });
    expect(anonymousWrite.status).toBe(401);

    const customerWrite = await request(app)
      .put("/api/admin/feature-flags")
      .set("Authorization", "Bearer customer")
      .send({ socketEnabled: false });
    expect(customerWrite.status).toBe(403);

    const unchanged = await request(app).get("/api/config/feature-flags");
    expect(unchanged.body.flags.socketEnabled).toBe(true);
  });

  it("allows admin updates only for known boolean flags and rejects invalid updates atomically", async () => {
    const changed = await request(app)
      .put("/api/admin/feature-flags")
      .set("Authorization", "Bearer admin")
      .send({ socketEnabled: false });
    expect(changed.status).toBe(200);
    expect(changed.body.flags.socketEnabled).toBe(false);

    const invalid = await request(app)
      .put("/api/admin/feature-flags")
      .set("Authorization", "Bearer admin")
      .send({ paymentRecovery: false, unknownFlag: true });
    expect(invalid.status).toBe(400);

    const afterInvalid = await request(app).get("/api/config/feature-flags");
    expect(afterInvalid.body.flags.paymentRecovery).toBe(true);
    expect(afterInvalid.body.flags.socketEnabled).toBe(false);
  });
});
