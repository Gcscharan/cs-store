import express, { Application, NextFunction, Request, Response } from "express";
import request from "supertest";
import mongoose from "mongoose";
import userRoutes from "../routes/user";
import deliveryFeeRoutes from "../../../routes/deliveryFee";
import { User } from "../../../models/User";
import { Order } from "../../../models/Order";
import { Cart } from "../../../models/Cart";
import { Product } from "../../../models/Product";
import { setServices, resetServices } from "../../../services/serviceRegistry";
import { calculateDeliveryFee } from "../../../utils/deliveryFeeCalculator";
import { assertIsolatedMongoConnection } from "../../../../tests/helpers/isolatedMongoReplSet";

jest.mock("../../../middleware/auth", () => ({
  authenticateToken: (req: Request, _res: Response, next: NextFunction) => {
    const userId = String(req.header("authorization") || "").replace(/^Bearer\s+/i, "");
    (req as any).userId = userId;
    (req as any).user = { _id: userId };
    next();
  },
}));

jest.mock("../../../utils/pincodeResolver", () => ({
  resolvePincodeForAddressSave: jest.fn(async () => ({
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
  })),
  resolvePincodeDetails: jest.fn(async () => ({
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
  })),
  applyDistrictOverride: jest.fn((_state: string, district: string) => district),
}));

jest.mock("../../../config/serviceablePincodes", () => ({
  isPincodeServiceable: jest.fn(() => true),
}));

jest.mock("../../../services/deliveryService", () => ({
  checkDeliveryAvailability: jest.fn(() => true),
}));

jest.mock("../../../utils/deliveryFeeCalculator", () => ({
  calculateDeliveryFee: jest.fn(),
}));

const mockedCalculateDeliveryFee = calculateDeliveryFee as jest.MockedFunction<typeof calculateDeliveryFee>;

const createApp = (): Application => {
  const app = express();
  app.use(express.json());
  app.use("/api/user", userRoutes);
  app.use("/api/delivery-fee", deliveryFeeRoutes);
  return app;
};

const addressPayload = (overrides: Record<string, unknown> = {}) => ({
  name: "Test Recipient",
  label: "Home",
  pincode: "521235",
  city: "Tiruvuru",
  state: "Andhra Pradesh",
  addressLine: "12 Test Street",
  phone: "9876543210",
  lat: 17.0956,
  lng: 80.6089,
  ...overrides,
});

const auth = (userId: string) => ({ Authorization: `Bearer ${userId}` });

// Auth middleware verifies identity against PostgreSQL. The Mongo-only safe
// suite cannot validate these API flows; run them with loopback PostgreSQL.
const describePostgresIntegration = process.env.RUN_POSTGRES_INTEGRATION === "true" ? describe : describe.skip;

describePostgresIntegration("address lifecycle with isolated Mongo persistence", () => {
  const app = createApp();
  let owner: any;
  let otherUser: any;
  let identitySequence = 0;

  beforeEach(async () => {
    assertIsolatedMongoConnection();
    const suffix = String(Date.now() + identitySequence++).slice(-5).padStart(5, "0");
    owner = await User.create({ name: "Owner", phone: `98765${suffix}`, referralCode: `ADR${suffix}A` });
    otherUser = await User.create({ name: "Other", phone: `98764${suffix}`, referralCode: `ADR${suffix}B` });
    setServices({
      geocoding: {
        smartGeocode: async () => ({ lat: 17.0956, lng: 80.6089 }),
        geocodeByPincode: async () => ({ lat: 17.0956, lng: 80.6089 }),
      },
      pincode: {
        validatePincode: async (pincode: string) => ({ valid: true, pincode }),
        resolvePincodeAuthoritatively: async () => ({
          state: "Andhra Pradesh",
          postal_district: "Krishna",
          admin_district: "NTR",
        }),
      },
    });
    mockedCalculateDeliveryFee.mockImplementation(async (address: any) => {
      const distance = address.lng > 80.61 ? 7 : 2;
      const finalFee = distance > 6 ? 68 : 25;
      return {
        distance,
        baseFee: finalFee,
        distanceFee: 0,
        totalFee: finalFee,
        finalFee,
        isFreeDelivery: false,
        distanceFrom: `${distance} km from warehouse`,
        coordsSource: "saved",
        distanceSource: "google",
        distanceMeters: distance * 1000,
        durationMinutes: 12,
      };
    });
  });

  afterEach(() => {
    resetServices();
    jest.clearAllMocks();
  });

  it("creates and persists addresses and keeps exactly one default when explicitly changed", async () => {
    const first = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload());
    expect(first.status).toBe(201);
    expect((await User.findById(owner._id).lean())?.addresses[0].isDefault).toBe(true);

    const second = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ label: "Office", addressLine: "99 Work Road", isDefault: true }));
    expect(second.status).toBe(201);

    const stored = await User.findById(owner._id).lean();
    expect(stored?.addresses).toHaveLength(2);
    expect(stored?.addresses.filter((item: any) => item.isDefault)).toHaveLength(1);
    expect(stored?.addresses.find((item: any) => item.label === "Home")?.isDefault).toBe(false);
    expect(stored?.addresses.find((item: any) => item.label === "Office")?.isDefault).toBe(true);

    const listed = await request(app)
      .get("/api/user/addresses")
      .set(auth(String(owner._id)));
    expect(listed.status).toBe(200);
    expect(listed.body.addresses).toHaveLength(2);
    expect(listed.body.defaultAddressId).toBe(second.body.address.id);
  });

  it("reassigns the default when the current default is explicitly unset", async () => {
    const first = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload());
    const second = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ label: "Office", addressLine: "99 Work Road" }));

    const unset = await request(app)
      .put(`/api/user/addresses/${first.body.address.id}`)
      .set(auth(String(owner._id)))
      .send({ isDefault: false });
    expect(unset.status).toBe(200);

    const stored = await User.findById(owner._id).lean();
    expect(stored?.addresses.filter((item: any) => item.isDefault)).toHaveLength(1);
    expect(stored?.addresses.find((item: any) => item._id.toString() === second.body.address.id)?.isDefault).toBe(true);
  });

  it("sets a selected default and selects a replacement when that default is deleted", async () => {
    const first = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ isDefault: true }));
    const second = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ label: "Office", addressLine: "99 Work Road" }));

    const selected = await request(app)
      .patch(`/api/user/addresses/${second.body.address.id}/default`)
      .set(auth(String(owner._id)))
      .send();
    expect(selected.status).toBe(200);
    expect((await User.findById(owner._id).lean())?.addresses.filter((item: any) => item.isDefault)).toHaveLength(1);

    const deleted = await request(app)
      .delete(`/api/user/addresses/${second.body.address.id}`)
      .set(auth(String(owner._id)));
    expect(deleted.status).toBe(200);
    const remaining = await User.findById(owner._id).lean();
    expect(remaining?.addresses).toHaveLength(1);
    expect(remaining?.addresses[0]._id.toString()).toBe(first.body.address.id);
    expect(remaining?.addresses[0].isDefault).toBe(true);
  });

  it.each(["put", "delete", "patch"] as const)(
    "prevents a different user from using address %s operations",
    async (method) => {
      const created = await request(app)
        .post("/api/user/addresses")
        .set(auth(String(owner._id)))
        .send(addressPayload({ isDefault: true }));
      const addressId = created.body.address.id;
      const path = `/api/user/addresses/${addressId}${method === "patch" ? "/default" : ""}`;
      const attempted = method === "put"
        ? await request(app).put(path).set(auth(String(otherUser._id))).send({ name: "Intruder" })
        : method === "patch"
          ? await request(app).patch(path).set(auth(String(otherUser._id))).send()
          : await request(app).delete(path).set(auth(String(otherUser._id)));

      expect(attempted.status).toBe(404);
      expect((await User.findById(owner._id).lean())?.addresses).toHaveLength(1);
      expect((await User.findById(owner._id).lean())?.addresses[0]._id.toString()).toBe(addressId);
    },
  );

  it("preserves an order address snapshot after the saved address changes", async () => {
    const created = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ isDefault: true }));
    const savedAddress = created.body.address;
    const order = await Order.create({
      userId: owner._id,
      totalAmount: 100,
      paymentMethod: "cod",
      address: {
        name: savedAddress.name,
        phone: savedAddress.phone,
        label: savedAddress.label,
        addressLine: savedAddress.addressLine,
        city: savedAddress.city,
        state: savedAddress.state,
        pincode: savedAddress.pincode,
        lat: savedAddress.lat,
        lng: savedAddress.lng,
      },
    });

    const updated = await request(app)
      .put(`/api/user/addresses/${savedAddress.id}`)
      .set(auth(String(owner._id)))
      .send(addressPayload({ name: "Updated Recipient", addressLine: "44 New Street", lat: 17.2, lng: 80.7 }));
    expect(updated.status).toBe(200);

    const persistedOrder = await Order.findById(order._id).lean();
    expect(persistedOrder?.address.addressLine).toBe("12 Test Street");
    expect(persistedOrder?.address.lat).toBe(17.0956);
    const persistedUser = await User.findById(owner._id).lean();
    expect(persistedUser?.addresses[0].addressLine).toBe("44 New Street");
  });

  it("recalculates an owned address quote after coordinates change", async () => {
    const created = await request(app)
      .post("/api/user/addresses")
      .set(auth(String(owner._id)))
      .send(addressPayload({ isDefault: true }));
    const addressId = created.body.address.id;
    const product = await Product.create({
      name: "Quote test product",
      description: "Persisted item for address quote integration",
      category: "groceries",
      price: 1000,
      pricePerUnit: 1000,
      stock: 10,
      weight: 1,
      images: [],
      tags: [],
    });
    await Cart.create({
      userId: owner._id,
      items: [{
        productId: product._id,
        name: product.name,
        price: 1000,
        image: "https://example.test/quote-product.jpg",
        quantity: 1,
      }],
    });

    const firstQuote = await request(app)
      .post("/api/delivery-fee/quote")
      .set(auth(String(owner._id)))
      .send({ addressId });
    expect(firstQuote.status).toBe(200);
    expect(firstQuote.body.data.distanceKm).toBe(2);

    const updated = await request(app)
      .put(`/api/user/addresses/${addressId}`)
      .set(auth(String(owner._id)))
      .send(addressPayload({ addressLine: "Remote Road", lat: 17.3, lng: 80.7 }));
    expect(updated.status).toBe(200);

    const nextQuote = await request(app)
      .post("/api/delivery-fee/quote")
      .set(auth(String(owner._id)))
      .send({ addressId });
    expect(nextQuote.status).toBe(200);
    expect(nextQuote.body.data.distanceKm).toBe(7);
    expect(nextQuote.body.data.finalFee).not.toBe(firstQuote.body.data.finalFee);
    expect(mockedCalculateDeliveryFee).toHaveBeenLastCalledWith(
      expect.objectContaining({ lat: 17.3, lng: 80.7 }),
      expect.any(Number),
    );
  });
});
