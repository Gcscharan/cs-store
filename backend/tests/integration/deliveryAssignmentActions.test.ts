import request from "supertest";
import mongoose from "mongoose";
import app from "../../src/app";
import { Order } from "../../src/models/Order";
import { DeliveryBoy } from "../../src/models/DeliveryBoy";
import { createTestUser, getAuthHeaders } from "../helpers/auth";
import { assignPackedOrderToDeliveryBoy } from "../../src/controllers/orderAssignmentController";

describe("delivery assignment accept/reject ownership contract", () => {
  async function makeRider(tag: string) {
    const user = await createTestUser({
      name: `Assignment rider ${tag}`,
      phone: `987${String(Date.now()).slice(-6)}${tag === "a" ? "1" : "2"}`,
      role: "delivery",
      status: "active",
    });
    const boy = await DeliveryBoy.create({
      name: `Assignment rider ${tag}`,
      phone: user.phone,
      userId: user._id,
      vehicleType: "bike",
      isActive: true,
      availability: "available",
      currentLocation: { lat: 17.0956, lng: 80.6089, lastUpdatedAt: new Date() },
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
      currentLoad: 0,
    });
    return { user, boy, headers: getAuthHeaders(user) };
  }

  async function makeOrder(riderId?: mongoose.Types.ObjectId, status = "ASSIGNED") {
    const customer = await createTestUser({
      name: "Assignment customer",
      phone: `986${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 10)}`,
    });
    const rider = riderId ? await DeliveryBoy.findById(riderId).lean() : null;
    return Order.create({
      userId: customer._id,
      items: [{ productId: new mongoose.Types.ObjectId(), name: "Item", price: 100, qty: 1 }],
      totalAmount: 100,
      paymentMethod: "cod",
      paymentStatus: "PENDING",
      orderStatus: status,
      deliveryStatus: riderId ? "assigned" : "unassigned",
      ...(riderId ? { deliveryBoyId: riderId, deliveryPartnerId: (rider as any)?.userId } : {}),
      address: {
        label: "Home",
        addressLine: "Boya Bazar",
        city: "Boya Bazar",
        state: "Andhra Pradesh",
        pincode: "521235",
        lat: 17.0956,
        lng: 80.6089,
      },
      assignmentHistory: riderId
        ? [{ riderId, offeredAt: new Date(), status: "offered" }]
        : [],
      history: [],
    });
  }

  it("accepts an assigned order for its rider and treats a repeated accept as idempotent", async () => {
    const rider = await makeRider("a");
    const order = await makeOrder(rider.boy._id);
    const path = `/api/delivery/orders/${order._id}/accept`;

    const concurrentAccepts = await Promise.all([
      request(app).post(path).set(rider.headers).send({}),
      request(app).post(path).set(rider.headers).send({}),
    ]);
    expect(concurrentAccepts.map((response) => response.status)).toEqual([200, 200]);
    await request(app).post(path).set(rider.headers).send({}).expect(200);

    const saved = await Order.findById(order._id).lean();
    const accepted = ((saved as any)?.assignmentHistory || []).filter(
      (entry: any) => String(entry.riderId) === String(rider.boy._id) && entry.status === "accepted"
    );
    expect(accepted).toHaveLength(1);
    expect(accepted[0].acceptedAt).toBeTruthy();
  });

  it("keeps reassignment history keyed to DeliveryBoy IDs and revokes the prior rider", async () => {
    const previousRider = await makeRider("a");
    const currentRider = await makeRider("b");
    const admin = await createTestUser({
      name: "Assignment admin",
      phone: `985${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 10)}`,
      role: "admin",
      isAdmin: true,
    });
    const order = await makeOrder(undefined, "PACKED");

    await assignPackedOrderToDeliveryBoy({
      orderId: String(order._id),
      deliveryBoyId: String(previousRider.boy._id),
      actorId: String(admin._id),
    });
    await assignPackedOrderToDeliveryBoy({
      orderId: String(order._id),
      deliveryBoyId: String(currentRider.boy._id),
      actorId: String(admin._id),
      allowReassign: true,
    });

    await request(app)
      .post(`/api/delivery/orders/${order._id}/accept`)
      .set(previousRider.headers)
      .send({})
      .expect(403);
    await request(app)
      .post(`/api/delivery/orders/${order._id}/accept`)
      .set(currentRider.headers)
      .send({})
      .expect(200);

    const saved = await Order.findById(order._id).lean();
    const history: any[] = (saved as any)?.assignmentHistory || [];
    expect(history).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ riderId: previousRider.boy._id, status: "offered" }),
        expect.objectContaining({ riderId: currentRider.boy._id, status: "accepted" }),
      ])
    );
    expect(String((saved as any)?.deliveryBoyId)).toBe(String(currentRider.boy._id));
  });

  it("does not allow a different active rider to accept or reject another rider's order", async () => {
    const owner = await makeRider("a");
    const other = await makeRider("b");
    const order = await makeOrder(owner.boy._id);

    await request(app)
      .post(`/api/delivery/orders/${order._id}/accept`)
      .set(other.headers)
      .send({})
      .expect(403);
    await request(app)
      .post(`/api/delivery/orders/${order._id}/reject`)
      .set(other.headers)
      .send({ reason: "not my assignment" })
      .expect(403);

    const unchanged = await Order.findById(order._id).lean();
    expect(String((unchanged as any)?.deliveryBoyId)).toBe(String(owner.boy._id));
    expect((unchanged as any)?.assignmentHistory).toHaveLength(1);
    expect((unchanged as any)?.assignmentHistory[0].status).toBe("offered");
  });

  it("records rejection by the assigned rider without changing assignment or lifecycle status", async () => {
    const rider = await makeRider("a");
    const order = await makeOrder(rider.boy._id);

    await request(app)
      .post(`/api/delivery/orders/${order._id}/reject`)
      .set(rider.headers)
      .send({ reason: "cannot take this delivery" })
      .expect(200);

    const saved = await Order.findById(order._id).lean();
    expect(String((saved as any)?.deliveryBoyId)).toBe(String(rider.boy._id));
    expect(String((saved as any)?.orderStatus)).toBe("ASSIGNED");
    expect((saved as any)?.assignmentHistory).toHaveLength(1);
    expect((saved as any)?.assignmentHistory[0]).toMatchObject({
      status: "rejected",
      riderId: rider.boy._id,
    });
    expect((saved as any)?.assignmentHistory[0].rejectedAt).toBeTruthy();
  });

  it("does not allow acceptance or rejection after assignment status is no longer active", async () => {
    const rider = await makeRider("a");
    const order = await makeOrder(rider.boy._id, "PICKED_UP");

    await request(app)
      .post(`/api/delivery/orders/${order._id}/accept`)
      .set(rider.headers)
      .send({})
      .expect(409);
    await request(app)
      .post(`/api/delivery/orders/${order._id}/reject`)
      .set(rider.headers)
      .send({ reason: "too late" })
      .expect(409);
  });
});
