import express from "express";
import request from "supertest";

jest.mock("../../../../middleware/auth", () => ({
  authenticateToken: (req: any, _res: any, next: () => void) => {
    const role = req.header("x-test-role");
    if (role) req.user = { _id: "test-admin", role };
    next();
  },
  requireRole: (roles: string[]) => (req: any, res: any, next: () => void) => {
    if (!req.user) return res.status(401).json({ message: "Authentication required" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ message: "Forbidden" });
    next();
  },
}));

jest.mock("../../providers/CloudinaryProvider", () => ({
  ...jest.requireActual("../../providers/CloudinaryProvider"),
  CloudinaryProvider: {
    uploadBuffer: jest.fn(),
    uploadRemote: jest.fn(),
    deleteAsset: jest.fn(),
    url: jest.fn(),
  },
}));

import uploadsRouter from "../../../uploads/routes/uploads";

const app = express();
app.use(express.json());
app.use("/api/uploads", uploadsRouter);

describe("product media route authorization", () => {
  it.each(["/cloudinary", "/images", "/video"])("denies customer upload access to %s", async (path) => {
    const response = await request(app).post(`/api/uploads${path}`).set("x-test-role", "customer");
    expect(response.status).toBe(403);
  });

  it("requires authentication before upload handling", async () => {
    const response = await request(app).post("/api/uploads/images");
    expect(response.status).toBe(401);
  });

  it("rejects non-product asset IDs before querying or deleting media", async () => {
    const response = await request(app)
      .delete("/api/uploads/images")
      .set("x-test-role", "admin")
      .send({ publicId: "users/customer/avatar" });

    expect(response.status).toBe(400);
  });
});
