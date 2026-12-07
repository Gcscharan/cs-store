import express from "express";
import request from "supertest";

const mockProductFind = jest.fn();
const mockProductCount = jest.fn();
const mockReservationAggregate = jest.fn();
const mockOutboxFind = jest.fn();

jest.mock("../../src/middleware/auth", () => {
  const auth = jest.requireActual("../../src/middleware/auth");
  return {
    ...auth,
    authenticateToken: (req: any, res: any, next: () => void) => {
      const authorization = String(req.headers.authorization || "");
      if (!authorization.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
      }
      req.user = { role: authorization.slice("Bearer ".length), id: "test-actor" };
      next();
    },
  };
});

jest.mock("../../src/models/Product", () => ({
  Product: {
    find: (...args: unknown[]) => {
      mockProductFind(...args);
      return {
        select: () => ({ sort: () => ({ skip: () => ({ limit: () => ({ lean: async () => [] }) }) }) }),
      };
    },
    countDocuments: (...args: unknown[]) => mockProductCount(...args),
  },
}));

jest.mock("../../src/models/InventoryReservation", () => ({
  InventoryReservation: {
    aggregate: (...args: unknown[]) => mockReservationAggregate(...args),
  },
}));

jest.mock("../../src/models/OutboxEvent", () => ({
  OutboxEvent: {
    find: (...args: unknown[]) => {
      mockOutboxFind(...args);
      return { sort: () => ({ limit: () => ({ lean: async () => [] }) }) };
    },
  },
}));

import adminOpsRoutes from "../../src/routes/adminOps";

const app = express();
app.use(express.json());
app.use("/api/admin/ops", adminOpsRoutes);

describe("admin operations authorization and data scope", () => {
  beforeEach(() => {
    mockProductFind.mockReset();
    mockProductCount.mockReset().mockResolvedValue(0);
    mockReservationAggregate.mockReset().mockResolvedValue([]);
    mockOutboxFind.mockReset();
  });

  it("requires authentication before exposing inventory data", async () => {
    const response = await request(app).get("/api/admin/ops/inventory");
    expect(response.status).toBe(401);
    expect(mockProductFind).not.toHaveBeenCalled();
  });

  it.each([
    "/api/admin/ops/inventory",
    "/api/admin/ops/outbox/failures",
    "/api/admin/ops/reservations/stuck",
    "/api/admin/ops/inventory/drift",
  ])("denies customer access to scoped operations data at %s", async (path) => {
    const response = await request(app)
      .get(path)
      .set("Authorization", "Bearer customer");

    expect(response.status).toBe(403);
    expect(mockProductFind).not.toHaveBeenCalled();
    expect(mockOutboxFind).not.toHaveBeenCalled();
    expect(mockReservationAggregate).not.toHaveBeenCalled();
  });

  it("allows admins to read the paginated inventory projection", async () => {
    const response = await request(app)
      .get("/api/admin/ops/inventory?page=2&limit=25")
      .set("Authorization", "Bearer admin");

    expect(response.status).toBe(200);
    expect(mockProductFind).toHaveBeenCalledWith({ deletedAt: null });
    expect(response.body).toMatchObject({ success: true, page: 2, limit: 25, total: 0, items: [] });
  });
});
