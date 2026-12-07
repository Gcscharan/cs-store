import mongoose from "mongoose";
import { Cart } from "../../src/models/Cart";
import { Coupon } from "../../src/models/Coupon";
import { Order } from "../../src/models/Order";
import { Product } from "../../src/models/Product";
import { User } from "../../src/models/User";
import { calculateDeliveryFee } from "../../src/utils/deliveryFeeCalculator";
import { createOrderFromCart } from "../../src/domains/operations/services/orderBuilder";

jest.mock("../../src/models/User", () => ({ User: { findById: jest.fn() } }));
jest.mock("../../src/models/Cart", () => ({
  Cart: { findOne: jest.fn(), findOneAndUpdate: jest.fn() },
}));
jest.mock("../../src/models/Product", () => ({ Product: { findOne: jest.fn(), findById: jest.fn() } }));
jest.mock("../../src/models/Coupon", () => ({ Coupon: { findOne: jest.fn() } }));
jest.mock("../../src/models/Order", () => ({
  Order: class MockOrder {
    _id = { toString: () => "order-pricing-parity" };
    createdAt = new Date();
    items: unknown[] = [];
    save = jest.fn().mockResolvedValue(undefined);
    static findOne = jest.fn();
    static findByIdAndUpdate = jest.fn();

    constructor(data: Record<string, unknown>) {
      Object.assign(this, data);
    }
  },
}));
jest.mock("../../src/utils/deliveryFeeCalculator", () => ({
  calculateDeliveryFee: jest.fn(),
}));
jest.mock("../../src/utils/pincodeResolver", () => ({
  applyDistrictOverride: jest.fn((_state: string, district: string) => district),
  resolvePincodeDetails: jest.fn().mockResolvedValue({
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
  }),
}));
jest.mock("../../src/config/serviceablePincodes", () => ({ isPincodeServiceable: jest.fn(() => true) }));
jest.mock("../../src/services/deliveryService", () => ({ checkDeliveryAvailability: jest.fn(() => true) }));
jest.mock("../../src/domains/events/eventBus", () => ({ publish: jest.fn().mockResolvedValue(undefined) }));
jest.mock("../../src/domains/events/eventId", () => ({ stableEventId: jest.fn(() => "event-id") }));
jest.mock("../../src/domains/events/order.events", () => ({ createOrderCreatedEvent: jest.fn(() => ({})) }));
jest.mock("../../src/domains/orders/services/inventoryReservationService", () => ({
  inventoryReservationService: { reserveForOrder: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock("../../src/domains/payments/services/paymentMetricsService", () => ({
  paymentMetricsService: {
    trackOrderCreationAttempt: jest.fn(),
    trackOrderCreationIdempotentReturn: jest.fn(),
  },
}));
jest.mock("../../src/domains/payments/services/paymentIntentService", () => ({
  createRazorpayPaymentIntent: jest.fn(),
}));

const mockedFee = calculateDeliveryFee as jest.MockedFunction<typeof calculateDeliveryFee>;
const couponFindOneMock = Coupon.findOne as jest.Mock;

describe("order creation uses the quote pricing context", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    couponFindOneMock.mockResolvedValue({
      code: "ADJUST-CENT",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: "fixed",
      discountValue: 0.01,
      minCartValue: 0,
    });

    (User.findById as jest.Mock).mockResolvedValue({
      _id: "user-pricing-parity",
      addresses: [{
        _id: "address-pricing-parity",
        name: "Test Customer",
        phone: "9876543210",
        label: "HOME",
        addressLine: "1 Test Road",
        city: "Tiruvuru",
        state: "Andhra Pradesh",
        pincode: "521235",
        postal_district: "Krishna",
        admin_district: "NTR",
        lat: 17.2,
        lng: 80.7,
        isDefault: true,
      }],
    });
    (Cart.findOne as jest.Mock).mockResolvedValue({
      items: [{ productId: "product-pricing-parity", quantity: 1 }],
    });
    (Product.findOne as jest.Mock).mockResolvedValue({
      _id: { toString: () => "product-pricing-parity" },
      name: "Test Product",
      pricePerUnit: 1694.92,
      gstRate: 18,
    });
    (Order.findOne as unknown as jest.Mock).mockResolvedValue(null);
    (Cart.findOneAndUpdate as jest.Mock).mockResolvedValue({});
    mockedFee.mockResolvedValue({
      distance: 3,
      baseFee: 0,
      distanceFee: 0,
      totalFee: 0,
      finalFee: 0,
      isFreeDelivery: true,
      distanceFrom: "approved warehouse",
      coordsSource: "saved",
      distanceSource: "google",
      distanceMeters: 3000,
      durationMinutes: 15,
    });
  });

  it("passes the same post-tax, post-coupon subtotal to the fee engine and persists that payable total", async () => {
    const session = {
      withTransaction: jest.fn(async (callback: () => Promise<unknown>) => callback()),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(mongoose, "startSession").mockResolvedValue(session as unknown as mongoose.ClientSession);

    const userId = new mongoose.Types.ObjectId();
    const result = await createOrderFromCart({
      userId,
      paymentMethod: "cod",
      couponCode: "ADJUST-CENT",
      idempotencyKey: "pricing-parity-key",
    });

    expect(mockedFee).toHaveBeenCalledWith(
      expect.objectContaining({ lat: 17.2, lng: 80.7 }),
      2000,
    );
    expect(result.order).toMatchObject({
      subtotalBeforeTax: 1694.92,
      gstAmount: 305.09,
      discount: 0.01,
      grandTotal: 2000,
      totalAmount: 2000,
      deliveryFee: 0,
    });
    expect(result.created).toBe(true);
    expect(session.endSession).toHaveBeenCalledTimes(1);
  });
});
