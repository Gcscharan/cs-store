import request from "supertest";
import app from "../helpers/testApp";
import { createTestUser, createTestAdmin, getAuthHeaders } from "../helpers/auth";
import "../types/global.d.ts";

// Order creation requires Google's road distance, but this isolated contract
// suite must not make a live provider request. Keep the production fee and
// serviceability code active while supplying one deterministic valid route.
jest.mock("../../src/utils/distanceCalculator", () => ({
  ...jest.requireActual("../../src/utils/distanceCalculator"),
  getGoogleRouteDistance: jest.fn().mockResolvedValue({
    distanceMeters: 1000,
    distanceKm: 1,
    durationSeconds: 300,
    durationMinutes: 5,
    source: "google",
  }),
}));

describe("Orders Endpoints", () => {
  let user: any;
  let authHeaders: any;
  let product: any;
  let order: any;

  beforeEach(async () => {
    const { Pincode } = await import("../../src/models/Pincode");

    user = await createTestUser({
      addresses: [
        {
          name: "Test User",
          phone: "9876543210",
          label: "Home",
          addressLine: "123 Test Street",
          city: "Hyderabad",
          state: "Telangana",
          // Keep the standard fixture within the configured 200 km road
          // distance from the dispatch warehouse (Boya Bazar). Hyderabad is
          // outside that policy and makes otherwise valid order tests fail.
          pincode: "521235",
          postal_district: "Hyderabad",
          admin_district: "Hyderabad",
          lat: 17.0956,
          lng: 80.6089,
          isDefault: true,
          isGeocoded: true,
          coordsSource: "saved",
        },
      ],
    });
    authHeaders = getAuthHeaders(user);

    await Pincode.create({
      pincode: "521235",
      state: "Andhra Pradesh",
      district: "NTR",
      taluka: "Vijayawada Rural",
    });

    product = await global.createTestProduct({
      name: "Test Product",
      price: 100,
      stock: 10,
    });
  });

  describe("POST /api/orders/create", () => {
    beforeEach(async () => {
      // Add product to cart
      await request(app)
        .post("/api/cart/add")
        .set(authHeaders)
        .send({ productId: product._id, quantity: 2 });
    });

    it("should create order from cart", async () => {
      const response = await request(app)
        .post("/api/orders/create")
        .set(authHeaders)
        .set("x-idempotency-key", "orders-create-happy")
        .send({ paymentMethod: "cod" });

      if (response.status !== 200) {
        console.error("Order creation failed:", {
          status: response.status,
          body: response.body,
        });
      }

      expect(response.status).toBe(200);

      expect(response.body).toHaveProperty("message", "Order placed with Cash on Delivery");
      expect(response.body).toHaveProperty("order");
      expect(response.body.order.userId.toString()).toBe(user._id.toString());
      expect(response.body.order.items).toHaveLength(1);
      expect(response.body.order.items[0].qty).toBe(2);
      expect(response.body.order.items[0].priceAtOrderTime).toBe(100);
      expect(response.body.order.items[0].subtotal).toBe(200);
      expect(response.body.order.itemsTotal).toBe(200);
      expect(response.body.order.totalAmount).toBeGreaterThanOrEqual(200);
      expect(response.body.order.orderStatus).toBe("CREATED");
      expect(response.body.order.address).toHaveProperty("pincode", "521235");
      expect(response.body.order.address).toHaveProperty("postal_district");
      expect(response.body.order.address).toHaveProperty("admin_district");
      expect(response.body.order.paymentMethod).toBe("cod");

      // Verify cart is cleared
      const cartResponse = await request(app)
        .get("/api/cart")
        .set(authHeaders);

      expect(cartResponse.body.cart.items).toHaveLength(0);
    });

    it("uses the selected owned address and keeps address and item snapshots", async () => {
      user.addresses.push({
        name: "Test User",
        phone: "9876543210",
        label: "Work",
        addressLine: "42 Original Road",
        city: "Boya Bazar",
        state: "Andhra Pradesh",
        pincode: "521235",
        postal_district: "NTR",
        admin_district: "NTR",
        lat: 17.0956,
        lng: 80.6089,
        isDefault: false,
        isGeocoded: true,
        coordsSource: "saved",
      });
      await user.save();
      const selectedAddress = user.addresses[user.addresses.length - 1];

      const created = await request(app)
        .post("/api/orders/create")
        .set(authHeaders)
        .set("x-idempotency-key", "orders-create-address-snapshot")
        .send({ paymentMethod: "cod", addressId: String(selectedAddress._id) })
        .expect(200);

      expect(created.body.order.address.addressLine).toBe("42 Original Road");
      expect(created.body.order.items[0].productName).toBe("Test Product");
      expect(created.body.order.items[0].priceAtOrderTime).toBe(100);

      selectedAddress.addressLine = "Changed after checkout";
      await user.save();
      const { Product } = await import("../../src/models/Product");
      await Product.findByIdAndUpdate(product._id, { name: "Renamed Product", price: 999 });

      const reread = await request(app)
        .get(`/api/orders/${created.body.order._id}`)
        .set(authHeaders)
        .expect(200);

      expect(reread.body.order.address.addressLine).toBe("42 Original Road");
      expect(reread.body.order.items[0].productName).toBe("Test Product");
      expect(reread.body.order.items[0].priceAtOrderTime).toBe(100);
    });

    it("replays an order creation request with the same idempotency key", async () => {
      const key = "orders-create-idempotent-replay";
      const first = await request(app)
        .post("/api/orders/create")
        .set(authHeaders)
        .set("x-idempotency-key", key)
        .send({ paymentMethod: "cod" })
        .expect(200);

      const replay = await request(app)
        .post("/api/orders/create")
        .set(authHeaders)
        .set("x-idempotency-key", key)
        .send({ paymentMethod: "cod" })
        .expect(200);

      expect(String(replay.body.order._id)).toBe(String(first.body.order._id));
      const { Order } = await import("../../src/models/Order");
      expect(await Order.countDocuments({ userId: user._id, idempotencyKey: key })).toBe(1);
    });

    it("should not create order with empty cart", async () => {
      // Clear cart first
      await request(app)
        .delete("/api/cart/clear")
        .set(authHeaders);

      const response = await request(app)
        .post("/api/orders/create")
        .set(authHeaders)
        .set("x-idempotency-key", "orders-create-empty-cart")
        .send({ paymentMethod: "cod" })
        .expect(400);

      expect(response.body).toHaveProperty("message", "Cart is empty");
    });

    it("should validate delivery address", async () => {
      const userNoAddress = await createTestUser({ email: "noaddr@example.com", addresses: [] });
      const userNoAddressHeaders = getAuthHeaders(userNoAddress);

      await request(app)
        .post("/api/cart/add")
        .set(userNoAddressHeaders)
        .send({ productId: product._id, quantity: 1 });

      const response = await request(app)
        .post("/api/orders/create")
        .set(userNoAddressHeaders)
        .set("x-idempotency-key", "orders-create-no-address")
        .send({ paymentMethod: "cod" })
        .expect(400);

      expect(response.body).toHaveProperty("message", "Default address is required");
    });

    it("should not create order without authentication", async () => {
      const response = await request(app)
        .post("/api/orders/create")
        .send({ paymentMethod: "cod" })
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });

    it("should check pincode serviceability", async () => {
      const userBadPincode = await createTestUser({
        email: "badpincode@example.com",
        addresses: [
          {
            name: "Test User",
            phone: "9876543210",
            label: "Home",
            addressLine: "123 Test Street",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "999999",
            postal_district: "Hyderabad",
            admin_district: "Hyderabad",
            lat: 17.385,
            lng: 78.4867,
            isDefault: true,
            isGeocoded: true,
            coordsSource: "saved",
          },
        ],
      });

      const badAuthHeaders = getAuthHeaders(userBadPincode);

      const response = await request(app)
        .post("/api/orders/create")
        .set(badAuthHeaders)
        .set("x-idempotency-key", "orders-create-bad-pincode")
        .send({
          addressId: (userBadPincode as any).addresses[0]._id,
          paymentMethod: "cod",
          pincode: "999999" // Non-serviceable pincode
        })
        .expect(400);

      expect(response.body).toHaveProperty("message", "Delivery not available to this pincode");
    });
  });

  describe("GET /api/orders", () => {
    beforeEach(async () => {
      // Create test orders
      await global.createTestOrder(user._id, {
        orderStatus: "CREATED",
      });
      await global.createTestOrder(user._id, {
        orderStatus: "CONFIRMED",
      });
      await global.createTestOrder(user._id, {
        orderStatus: "DELIVERED",
      });
    });

    it("should get user orders", async () => {
      const response = await request(app)
        .get("/api/orders")
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("orders");
      expect(response.body.orders).toHaveLength(3);
      expect(response.body).toHaveProperty("pagination");
      response.body.orders.forEach((order: any) => {
        expect(order.userId).toBe(user._id.toString());
      });
    });

    it("paginates the customer history and never includes another customer's orders", async () => {
      const otherUser = await createTestUser({ email: "history-owner@example.com" });
      await global.createTestOrder(otherUser._id, { orderStatus: "CREATED" });

      const response = await request(app)
        .get("/api/orders?page=2&limit=1")
        .set(authHeaders)
        .expect(200);

      expect(response.body.orders).toHaveLength(1);
      expect(response.body.pagination).toMatchObject({ page: 2, limit: 1, total: 3, pages: 3 });
      expect(response.body.orders[0].userId).toBe(String(user._id));
    });

    it("should filter orders by status", async () => {
      // Create orders with different statuses
      await global.createTestOrder(user._id, { orderStatus: "CREATED" });
      await global.createTestOrder(user._id, { orderStatus: "DELIVERED" });

      const response = await request(app)
        .get("/api/orders?status=CREATED")
        .set(authHeaders)
        .expect(200);

      expect(Array.isArray(response.body.orders)).toBe(true);
      expect(response.body.orders.length).toBeGreaterThan(0);
      for (const o of response.body.orders) {
        expect(String(o?.status || "").toLowerCase()).toBe("created");
      }
    });

    it("should not get orders without authentication", async () => {
      const response = await request(app)
        .get("/api/orders")
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("GET /api/orders/:id", () => {
    let order: any;

    beforeEach(async () => {
      order = await global.createTestOrder(user._id);
    });

    it("should get order by ID", async () => {
      const response = await request(app)
        .get(`/api/orders/${order._id}`)
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("order");
      expect(response.body.order._id).toBe(order._id.toString());
      expect(response.body.order.userId).toBe(user._id.toString());
      expect(response.body.order).toHaveProperty("timeline");
      expect(Array.isArray(response.body.order.timeline)).toBe(true);
    });

    it("should not get order of another user", async () => {
      const otherUser = await createTestUser({ email: "other@example.com" });
      const otherOrder = await global.createTestOrder(otherUser._id);
      const otherAuthHeaders = getAuthHeaders(otherUser);

      const response = await request(app)
        .get(`/api/orders/${order._id}`)
        .set(otherAuthHeaders)
        .expect(404);

      expect(response.body).toHaveProperty("message", "Order not found");
    });

    it("should return 404 for non-existent order", async () => {
      const response = await request(app)
        .get("/api/orders/507f1f77bcf86cd799439011")
        .set(authHeaders)
        .expect(404);

      expect(response.body).toHaveProperty("message", "Order not found");
    });

    it("should return 400 for invalid order ID", async () => {
      const response = await request(app)
        .get("/api/orders/not-a-valid-objectid")
        .set(authHeaders)
        .expect(400);

      expect(response.body).toHaveProperty("message", "Invalid order ID");
    });

    it("should not get order without authentication", async () => {
      const response = await request(app)
        .get(`/api/orders/${order._id}`)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("PUT /api/orders/:id/cancel", () => {
    let order: any;
    let productForCancel: any;

    beforeEach(async () => {
      productForCancel = await global.createTestProduct({ stock: 10 });
      order = await global.createTestOrder(user._id, productForCancel, {
        orderStatus: "CREATED",
      });
    });

    it("should cancel pending order", async () => {
      const response = await request(app)
        .put(`/api/orders/${order._id}/cancel`)
        .set(authHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("message", "Order cancelled");
      expect(response.body.order.orderStatus).toBe("CANCELLED");
    });

    it("should cancel confirmed order", async () => {
      // Create a confirmed order
      const confirmedOrder = await global.createTestOrder(user._id, productForCancel, {
        orderStatus: "CONFIRMED",
      });

      const response = await request(app)
        .put(`/api/orders/${confirmedOrder._id}/cancel`)
        .set(authHeaders)
        .expect(403);

      expect(response.body).toHaveProperty("message");
    });

    it("should not cancel order of another user", async () => {
      const otherUser = await createTestUser({ email: "other@example.com" });
      const otherAuthHeaders = getAuthHeaders(otherUser);

      const response = await request(app)
        .put(`/api/orders/${order._id}/cancel`)
        .set(otherAuthHeaders)
        .expect(403);

      expect(response.body).toHaveProperty("message");
    });

    it("should not cancel order without authentication", async () => {
      const response = await request(app)
        .put(`/api/orders/${order._id}/cancel`)
        .expect(401);

      expect(response.body).toHaveProperty("message", "Authentication required");
    });
  });

  describe("GET /api/orders/:id/tracking", () => {
    let order: any;
    const prevMode = process.env.TRACKING_KILL_SWITCH_MODE;

    beforeEach(async () => {
      process.env.TRACKING_KILL_SWITCH_MODE = "OFF";
      order = await global.createTestOrder(user._id, {
        status: "confirmed",
      });
    });

    afterAll(() => {
      if (prevMode === undefined) {
        delete process.env.TRACKING_KILL_SWITCH_MODE;
      } else {
        process.env.TRACKING_KILL_SWITCH_MODE = prevMode;
      }
    });

    it("returns HIDDEN when customer tracking is disabled (Phase 0)", async () => {
      const response = await request(app)
        .get(`/api/orders/${order._id}/tracking`)
        .set(authHeaders)
        .expect(200);

      expect(response.body).toEqual({ trackingState: "HIDDEN" });
    });

    it("returns OFFLINE contract when customer tracking is enabled (Phase 0)", async () => {
      process.env.TRACKING_KILL_SWITCH_MODE = "CUSTOMER_READ_ENABLED";

      const response = await request(app)
        .get(`/api/orders/${order._id}/tracking`)
        .set(authHeaders)
        .expect(200);

      expect(response.body.trackingState).toBe("OFFLINE");
      expect(response.body.lastUpdatedAt).toBe(null);
      expect(response.body.freshnessState).toBe("OFFLINE");
      expect("riderId" in response.body).toBe(false);
    });

    it("should return 404 for non-existent order", async () => {
      const response = await request(app)
        .get("/api/orders/507f1f77bcf86cd799439011/tracking")
        .set(authHeaders)
        .expect(404);

      expect(response.body).toHaveProperty("message", "Order not found");
    });
  });

  describe("Admin order action endpoints", () => {
    let admin: any;
    let adminHeaders: any;
    let order: any;

    beforeEach(async () => {
      admin = await createTestAdmin();
      adminHeaders = getAuthHeaders(admin);
      order = await global.createTestOrder(user._id, {
        status: "pending",
      });
    });

    it("should confirm order as admin", async () => {
      const response = await request(app)
        .post(`/api/admin/orders/${order._id}/confirm`)
        .set(adminHeaders)
        .expect(200);

      expect(response.body).toHaveProperty("success", true);
      expect(String(response.body?.order?.orderStatus || "").toUpperCase()).toBe("CONFIRMED");
    });

    it("should not allow regular user to confirm order", async () => {
      const response = await request(app)
        .post(`/api/admin/orders/${order._id}/confirm`)
        .set(authHeaders)
        .expect(403);

      expect(response.body).toHaveProperty("message", "Admin role required");
    });

    it("should return 409 for invalid transition (pack before confirm)", async () => {
      const response = await request(app)
        .post(`/api/admin/orders/${order._id}/pack`)
        .set(adminHeaders)
        .expect(409);

      expect(response.body).toHaveProperty("message");
      expect(String(response.body.message)).toContain("Invalid state transition");
    });
  });
});
