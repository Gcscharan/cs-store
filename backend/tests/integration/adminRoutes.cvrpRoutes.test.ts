import { beforeAll, describe, it, expect } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import app from "../../src/app";
import { createTestAdmin, createTestUser, getAuthHeadersForAdmin, getAuthHeaders } from "../helpers/auth";
import { Order } from "../../src/models/Order";
import { DeliveryBoy } from "../../src/models/DeliveryBoy";
import { CodCollection } from "../../src/models/CodCollection";

// CVRP route behavior is under test. Supply deterministic Google matrix and
// optimized-route responses, while exercising the real route service/controller.
jest.mock("../../src/utils/distanceCalculator", () => ({
  ...jest.requireActual("../../src/utils/distanceCalculator"),
  getGoogleRouteDistance: jest.fn(async () => ({
    distanceMeters: 1800,
    distanceKm: 1.8,
    durationSeconds: 360,
    durationMinutes: 6,
    source: "google",
  })),
  getGoogleRouteDistanceMatrix: jest.fn(async (origins: Array<unknown>, destinations: Array<unknown>) =>
    origins.map(() => destinations.map(() => ({
      distanceMeters: 1000,
      distanceKm: 1,
      durationSeconds: 240,
      durationMinutes: 4,
      source: "google",
    })))
  ),
  getGoogleOptimizedRoute: jest.fn(async (_origin: unknown, orders: Array<{ orderId: string }>) => ({
    orderIds: orders.map((order) => order.orderId),
    distanceMeters: Math.max(1000, orders.length * 1000),
    durationSeconds: Math.max(240, orders.length * 240),
    source: "google",
  })),
}));

describe("Admin CVRP routes operationalization", () => {
  beforeAll(async () => {
    // The safe isolated test setup disables implicit Mongoose index creation.
    // COD replay is backed by the model's one-collection-per-order unique index.
    await CodCollection.init();
  });

  it("all-order preview excludes already assigned packed orders and returns the preview contract", async () => {
    const admin = await createTestAdmin({ email: "routes-preview-contract-admin@example.com" });
    const headers = getAuthHeadersForAdmin(admin);
    const customer = await createTestUser({ email: "routes-preview-contract-customer@example.com" });
    const rider = await createTestUser({
      email: "routes-preview-contract-rider@example.com",
      phone: "9876543201",
      role: "delivery",
      status: "active",
    });
    const riderProfile = await DeliveryBoy.create({
      name: "Assigned Preview Rider",
      phone: "9876543202",
      vehicleType: "AUTO",
      isActive: true,
      availability: "available",
      userId: rider._id,
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
      currentLoad: 1,
    });

    const makePackedOrder = (suffix: string, assigned: boolean) => Order.create({
      userId: customer._id,
      idempotencyKey: `route_preview_${suffix}`,
      items: [{ productId: new mongoose.Types.ObjectId(), name: "Preview item", price: 100, qty: 1 }],
      totalAmount: 100,
      paymentMethod: "cod",
      paymentStatus: "PENDING",
      orderStatus: "PACKED",
      deliveryStatus: assigned ? "assigned" : "unassigned",
      ...(assigned ? { deliveryBoyId: riderProfile._id } : {}),
      address: {
        name: "Preview Customer",
        phone: `987654${suffix}`,
        label: "Home",
        addressLine: "1 Test Road",
        city: "Tiruvuru",
        state: "AP",
        pincode: "521235",
        lat: 17.095 + Number(suffix.slice(-1)) * 0.001,
        lng: 80.608,
      },
      assignmentHistory: [],
      history: [],
    });

    const assigned = await makePackedOrder("3203", true);
    const unassigned = await makePackedOrder("3204", false);
    const response = await request(app)
      .post("/api/admin/routes/compute?mode=preview")
      .set(headers)
      .send({ vehicle: { type: "AUTO" } })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.mode).toBe("PREVIEW");
    expect(response.body.clusterRules.maxOrdersPerCluster).toBe(5);
    expect(response.body.metadata.eligibleOrders).toBe(1);
    const previewedIds = response.body.clusters.flatMap((cluster: any) =>
      cluster.orders.map((order: any) => String(order.orderId))
    );
    expect(previewedIds).toContain(String(unassigned._id));
    expect(previewedIds).not.toContain(String(assigned._id));
    expect(response.body.clusters.every((cluster: any) => cluster.orderCount <= 5)).toBe(true);

    const repeated = await request(app)
      .post("/api/admin/routes/compute?mode=preview")
      .set(headers)
      .send({ vehicle: { type: "AUTO" } })
      .expect(200);
    expect(repeated.body.clusters).toEqual(response.body.clusters);
    expect(repeated.body.unclusteredOrders).toEqual(response.body.unclusteredOrders);
  });

  it("compute -> persist -> assign -> delivery current route -> complete -> route status", async () => {
    const admin = await createTestAdmin({ email: "routes-admin@example.com" });
    const adminHeaders = getAuthHeadersForAdmin(admin);

    const customer = await createTestUser({ email: "routes-customer@example.com" });

    const deliveryUser = await createTestUser({
      email: "routes-delivery@example.com",
      phone: "9876543299",
      role: "delivery",
      status: "active",
    });
    const deliveryHeaders = getAuthHeaders(deliveryUser);

    const deliveryBoy = await DeliveryBoy.create({
      name: "Auto Driver",
      phone: "9876543288",
      vehicleType: "AUTO",
      isActive: true,
      availability: "available",
      currentLocation: { lat: 17.094, lng: 80.598, lastUpdatedAt: new Date() },
      userId: deliveryUser._id,
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
      currentLoad: 0,
    });

    const orderIds: string[] = [];
    for (let i = 0; i < 20; i++) {
      const o = await Order.create({
        userId: customer._id,
        idempotencyKey: `route_lifecycle_${i}`,
        items: [
          {
            productId: new mongoose.Types.ObjectId(),
            name: "Test Product",
            price: 100,
            qty: 1,
          },
        ],
        totalAmount: 100,
        paymentMethod: "cod",
        paymentStatus: "PENDING",
        orderStatus: "PACKED",
        deliveryStatus: "unassigned",
        address: {
          name: "Test User",
          phone: "9876543210",
          label: "Home",
          addressLine: "123 Test St",
          city: "Tiruvuru",
          state: "AP",
          pincode: "521235",
          lat: 17.094 + i * 0.001,
          lng: 80.598 + i * 0.001,
        },
        assignmentHistory: [],
        history: [],
      });
      orderIds.push(String((o as any)._id));
    }

    const compute = await request(app)
      .post("/api/admin/routes/compute?mode=preview")
      .set(adminHeaders)
      .send({ orderIds, vehicle: { type: "AUTO" } })
      .expect(200);

    expect(compute.body.success).toBe(true);
    expect(Array.isArray(compute.body.clusters)).toBe(true);
    expect(compute.body.clusters.length).toBeGreaterThan(0);
    expect(compute.body.clusterRules.maxOrdersPerCluster).toBe(5);

    // The preview contract caps each assignable cluster at five orders.
    // Verify all 20 test orders appear exactly once across the preview, then
    // assign and execute one valid cluster through the real route lifecycle.
    const allPreviewOrderIds = compute.body.clusters.flatMap((cluster: any) =>
      (Array.isArray(cluster?.orders) ? cluster.orders : []).map((order: any) => String(order.orderId))
    );
    expect(allPreviewOrderIds).toHaveLength(orderIds.length);
    expect(new Set(allPreviewOrderIds).size).toBe(orderIds.length);
    expect(compute.body.clusters.every((cluster: any) => cluster.orderCount <= 5)).toBe(true);

    const firstCluster = compute.body.clusters[0];
    const clusterOrderIds = (Array.isArray(firstCluster?.orders) ? firstCluster.orders : [])
      .map((o: any) => String(o?.orderId || "").trim())
      .filter(Boolean);
    expect(clusterOrderIds.length).toBeGreaterThan(0);
    expect(clusterOrderIds.length).toBeLessThanOrEqual(5);

    const persisted = await request(app)
      .post("/api/admin/routes/assign")
      .set(adminHeaders)
      .send({
        deliveryBoyId: String(deliveryBoy._id),
        orderIds: clusterOrderIds,
        routePath: Array.isArray(firstCluster?.routePath) ? firstCluster.routePath : [],
      })
      .expect(200);

    expect(persisted.body.success).toBe(true);
    const routeId = String(persisted.body.route.routeId);
    expect(routeId).toContain("AUTO-");

    const list = await request(app)
      .get("/api/admin/routes")
      .set(adminHeaders)
      .expect(200);

    expect(list.body.success).toBe(true);
    expect(Array.isArray(list.body.routes)).toBe(true);

    // Route is assigned during /routes/assign

    const current = await request(app)
      .get("/api/delivery/routes/current")
      .set(deliveryHeaders)
      .expect(200);

    expect(current.body.success).toBe(true);
    expect(current.body.route).toBeTruthy();
    expect(current.body.route.routeId).toBe(routeId);
    expect(Array.isArray(current.body.route.routePath)).toBe(true);
    expect(current.body.route.routePath.length).toBeGreaterThanOrEqual(clusterOrderIds.length);
    expect(current.body.route.nextStop).toBeTruthy();

    // Complete all orders via current workflow:
    // arrived -> COD collection -> deliver attempt (OTP) -> verify OTP
    for (let idx = 0; idx < clusterOrderIds.length; idx += 1) {
      const oid = clusterOrderIds[idx];

      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/pickup`)
        .set(deliveryHeaders)
        .send({})
        .expect(200);

      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/start-delivery`)
        .set(deliveryHeaders)
        .send({})
        .expect(200);

      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/arrived`)
        .set(deliveryHeaders)
        .send({})
        .expect(200);

      const codPayload = {
        mode: "CASH",
        idempotencyKey: `test_cvrp_cod_${oid}_${idx}`,
      };
      const codFirst = await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/cod-collection`)
        .set(deliveryHeaders)
        .send(codPayload)
        .expect(201);

      const codReplay = await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/cod-collection`)
        .set(deliveryHeaders)
        .send(codPayload)
        .expect(200);
      expect(String(codReplay.body.codCollection._id)).toBe(String(codFirst.body.codCollection._id));
      expect(await CodCollection.countDocuments({ orderId: oid })).toBe(1);
      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/cod-collection`)
        .set(deliveryHeaders)
        .send({ ...codPayload, mode: "UPI" })
        .expect(409);
      expect(await CodCollection.countDocuments({ orderId: oid })).toBe(1);

      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/deliver`)
        .set(deliveryHeaders)
        .send({})
        .expect(200);

      const orderDoc: any = await Order.findById(oid).select("deliveryOtp").lean();
      const otp = String(orderDoc?.deliveryOtp || "").trim();
      expect(otp).toHaveLength(4);

      await request(app)
        .post(`/api/delivery/orders/${encodeURIComponent(oid)}/verify-otp`)
        .set(deliveryHeaders)
        .send({ otp })
        .expect(200);
    }

    const status = await request(app)
      .get(`/api/admin/routes/${encodeURIComponent(routeId)}/status`)
      .set(adminHeaders)
      .expect(200);

    expect(status.body.success).toBe(true);
    expect(status.body.pendingCount).toBe(0);
    expect(status.body.deliveredCount).toBeGreaterThanOrEqual(clusterOrderIds.length);
    expect(["IN_PROGRESS", "COMPLETED"]).toContain(String(status.body.status));

    // A subsequent status poll should converge to COMPLETED
    const status2 = await request(app)
      .get(`/api/admin/routes/${encodeURIComponent(routeId)}/status`)
      .set(adminHeaders)
      .expect(200);

    expect(status2.body.success).toBe(true);
    expect(status2.body.pendingCount).toBe(0);
    expect(String(status2.body.status)).toBe("COMPLETED");
  }, 120_000);
});
