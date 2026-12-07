import request from "supertest";
import app from "../../src/app";
import { DeliveryBoy } from "../../src/models/DeliveryBoy";

describe("legacy delivery-personnel tracking routes are admin-only", () => {
  it("allows an admin to list precise personnel locations", async () => {
    const admin = await (global as any).createTestUser({
      email: "tracking-personnel-admin@example.com",
      role: "admin",
    });
    const token = await (global as any).getAuthToken(admin);
    await DeliveryBoy.create({
      name: "Test Rider",
      phone: "9876543210",
      userId: admin._id,
      vehicleType: "AUTO",
      availability: "available",
      isActive: true,
      currentLocation: { lat: 17.0956, lng: 80.6089, lastUpdatedAt: new Date() },
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
      currentLoad: 0,
    });

    const response = await request(app)
      .get("/api/delivery-personnel")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.deliveryBoys).toHaveLength(1);
    expect(response.body.deliveryBoys[0].currentLocation).toEqual(
      expect.objectContaining({ lat: 17.0956, lng: 80.6089 })
    );
  });

  it.each(["customer", "delivery"] as const)("denies %s access to precise location listing and arbitrary writes", async (role) => {
    const user = await (global as any).createTestUser({
      email: `tracking-personnel-${role}@example.com`,
      role,
    });
    const token = await (global as any).getAuthToken(user);
    const rider = await DeliveryBoy.create({
      name: "Protected Rider",
      phone: role === "customer" ? "9876543211" : "9876543212",
      userId: user._id,
      vehicleType: "AUTO",
      availability: "available",
      isActive: true,
      currentLocation: { lat: 17.1, lng: 80.6, lastUpdatedAt: new Date() },
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
      currentLoad: 0,
    });

    await request(app)
      .get("/api/delivery-personnel")
      .set("Authorization", `Bearer ${token}`)
      .expect(403);

    await request(app)
      .put(`/api/delivery-personnel/${String(rider._id)}/location`)
      .set("Authorization", `Bearer ${token}`)
      .send({ lat: 0, lng: 0 })
      .expect(403);

    const unchanged = await DeliveryBoy.findById(rider._id).lean();
    expect(unchanged?.currentLocation.lat).toBe(17.1);
    expect(unchanged?.currentLocation.lng).toBe(80.6);
  });
});
