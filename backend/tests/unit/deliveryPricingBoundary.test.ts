import {
  calculateDeliveryFee,
  getAdminAddress,
} from "../../src/utils/deliveryFeeCalculator";
import { getGoogleRouteDistance } from "../../src/utils/distanceCalculator";
import { IAddress, User } from "../../src/models/User";
import { Cart } from "../../src/models/Cart";
import { Product } from "../../src/models/Product";
import { Coupon } from "../../src/models/Coupon";
import { calculateProductPricingContext } from "../../src/domains/operations/services/deliveryPricingService";
import { getDeliveryQuote } from "../../src/controllers/deliveryQuoteController";

jest.mock("../../src/utils/distanceCalculator", () => ({
  getGoogleRouteDistance: jest.fn(),
}));
jest.mock("../../src/models/User", () => ({ User: { findById: jest.fn() } }));
jest.mock("../../src/models/Cart", () => ({ Cart: { findOne: jest.fn() } }));
jest.mock("../../src/models/Product", () => ({ Product: { findOne: jest.fn() } }));
jest.mock("../../src/models/Coupon", () => ({ Coupon: { findOne: jest.fn() } }));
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

const routeDistanceMock = getGoogleRouteDistance as jest.MockedFunction<typeof getGoogleRouteDistance>;
const couponFindOneMock = Coupon.findOne as jest.Mock;

const customerAddress = {
  lat: 17.2,
  lng: 80.7,
  city: "Tiruvuru",
  state: "Andhra Pradesh",
  pincode: "521235",
} as IAddress;

function googleDistance(distanceKm: number) {
  return {
    distanceKm,
    distanceMeters: Math.round(distanceKm * 1000),
    durationMinutes: 20,
    source: "google" as const,
  };
}

describe("authoritative delivery pricing boundaries", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    routeDistanceMock.mockImplementation(async () => googleDistance(1));
    couponFindOneMock.mockResolvedValue(null);
  });

  it("uses the same shared server pricing context for coupon and free-delivery eligibility", async () => {
    couponFindOneMock.mockResolvedValue({
      code: "SAVE10",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: "percentage",
      discountValue: 10,
      minCartValue: 1000,
    });

    const context = await calculateProductPricingContext(
      [{ subtotal: 1694.92, gstRate: 18 }],
      " save10 ",
    );

    expect(context).toMatchObject({
      subtotalBeforeTax: 1694.92,
      gstAmount: 305.09,
      discount: 169,
      qualifyingSubtotal: 1831.01,
      freeDeliveryThreshold: 2000,
      couponCode: "SAVE10",
    });
    expect(couponFindOneMock).toHaveBeenCalledWith(expect.objectContaining({ code: "SAVE10", isActive: true }));
  });

  it("normalizes coupon codes and rejects a coupon that is not returned as active and unexpired", async () => {
    couponFindOneMock.mockResolvedValue(null);

    await expect(calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], " save10 "))
      .rejects.toMatchObject({ code: "INVALID_OR_EXPIRED_COUPON", statusCode: 400 });

    expect(couponFindOneMock).toHaveBeenCalledWith(expect.objectContaining({
      code: "SAVE10",
      isActive: true,
      expiryDate: expect.objectContaining({ $gte: expect.any(Date) }),
    }));
  });

  it("applies the existing coupon minimum to product subtotal before tax", async () => {
    couponFindOneMock.mockResolvedValue({
      code: "MINIMUM",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: "fixed",
      discountValue: 10,
      minCartValue: 1000,
    });

    await expect(calculateProductPricingContext([{ subtotal: 999.99, gstRate: 18 }], "MINIMUM"))
      .rejects.toMatchObject({ code: "COUPON_MINIMUM_NOT_MET", statusCode: 400 });
  });

  it("caps an existing percentage coupon at payable product amount and never creates a negative qualifying subtotal", async () => {
    couponFindOneMock.mockResolvedValue({
      code: "LARGE-PERCENT",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: "percentage",
      discountValue: 500,
      minCartValue: 0,
    });

    const context = await calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], "LARGE-PERCENT");

    expect(context.discount).toBe(118);
    expect(context.qualifyingSubtotal).toBe(0);
  });

  it("rejects malformed coupon configuration instead of silently changing the discount", async () => {
    couponFindOneMock.mockResolvedValue({
      code: "BAD-CONFIG",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      discountType: "fixed",
      discountValue: Number.NaN,
      minCartValue: 0,
    });

    await expect(calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], "BAD-CONFIG"))
      .rejects.toMatchObject({ code: "INVALID_COUPON_CONFIGURATION", statusCode: 400 });
  });

  it("uses persisted cart prices for the quote and ignores a client-supplied amount", async () => {
    const addressId = "address-owned-by-customer";
    const address = {
      _id: { toString: () => addressId },
      pincode: "521235",
      lat: 17.2,
      lng: 80.7,
      city: "Tiruvuru",
      state: "Andhra Pradesh",
    };
    (User.findById as jest.Mock).mockResolvedValue({ addresses: [address] });
    (Cart.findOne as jest.Mock).mockResolvedValue({ items: [{ productId: "product-1", quantity: 1 }] });
    (Product.findOne as jest.Mock).mockResolvedValue({ pricePerUnit: 1694.92, gstRate: 18 });
    routeDistanceMock.mockImplementation(async () => googleDistance(3));

    const req = {
      user: { _id: "user-1" },
      body: { addressId, orderAmount: 0 },
    } as unknown as Parameters<typeof getDeliveryQuote>[0];
    const responseMock = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const res = responseMock as unknown as Parameters<typeof getDeliveryQuote>[1];

    await getDeliveryQuote(req, res);

    expect(Cart.findOne).toHaveBeenCalledWith({ userId: "user-1" });
    expect(Product.findOne).toHaveBeenCalledWith(expect.objectContaining({ _id: "product-1" }));
    expect(routeDistanceMock).toHaveBeenCalledWith(
      { lat: 17.0956, lng: 80.6089 },
      { lat: 17.2, lng: 80.7 },
    );
    expect(responseMock.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      data: expect.objectContaining({
        qualifyingSubtotal: 2000.01,
        freeDeliveryThreshold: 2000,
        isFreeDelivery: true,
        finalFee: 0,
      }),
    }));
  });

  it("uses the approved Boya Bazar origin for every customer quote", async () => {
    await calculateDeliveryFee(customerAddress, 1000);

    expect(routeDistanceMock).toHaveBeenCalledWith(
      { lat: 17.0956, lng: 80.6089 },
      { lat: customerAddress.lat, lng: customerAddress.lng },
    );
    expect(getAdminAddress()).toMatchObject({ lat: 17.0956, lng: 80.6089, pincode: "521235" });
  });

  it.each([
    [0, 25],
    [2, 25],
    [2.0001, 35],
    [4, 48],
    [6, 60],
    [6.01, 60],
    [20, 150],
    [200, 150],
  ])("uses the approved fee slab at %s road km", async (distanceKm, expectedFee) => {
    routeDistanceMock.mockImplementation(async () => googleDistance(distanceKm));

    const quote = await calculateDeliveryFee(customerAddress, 1999.99);

    expect(quote.finalFee).toBe(expectedFee);
    expect(quote.distanceSource).toBe("google");
  });

  it.each([
    [1694.91, undefined, 1999.99, false],
    [1694.92, "ADJUST-CENT", 2000, true],
    [1694.92, undefined, 2000.01, true],
  ])("applies free delivery at the approved post-discount, post-tax amount boundary (%s)", async (subtotal, couponCode, qualifyingAmount, isFree) => {
    routeDistanceMock.mockImplementation(async () => googleDistance(3));
    if (couponCode) {
      couponFindOneMock.mockResolvedValue({
        code: "ADJUST-CENT",
        isActive: true,
        expiryDate: new Date(Date.now() + 60_000),
        discountType: "fixed",
        discountValue: 0.01,
        minCartValue: 0,
      });
    }
    const pricing = await calculateProductPricingContext([{ subtotal, gstRate: 18 }], couponCode);

    expect(pricing.qualifyingSubtotal).toBe(qualifyingAmount);
    const quote = await calculateDeliveryFee(customerAddress, pricing.qualifyingSubtotal);

    expect(quote.isFreeDelivery).toBe(isFree);
    expect(quote.finalFee).toBe(isFree ? 0 : 41);
  });

  it("rejects a quote beyond the 200km Google road-distance limit", async () => {
    routeDistanceMock.mockImplementation(async () => googleDistance(200.001));

    await expect(calculateDeliveryFee(customerAddress, 3000)).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("rejects when Google Routes fails instead of pricing from an estimate", async () => {
    const providerError = Object.assign(new Error("Google Routes unavailable"), { statusCode: 503 });
    routeDistanceMock.mockRejectedValue(providerError);

    await expect(calculateDeliveryFee(customerAddress, 3000)).rejects.toMatchObject({
      statusCode: 503,
      message: "Google Routes unavailable",
    });
    expect(routeDistanceMock).toHaveBeenCalledTimes(1);
  });
});
