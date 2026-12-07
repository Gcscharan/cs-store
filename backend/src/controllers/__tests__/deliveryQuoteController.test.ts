import { getDeliveryQuote } from "../deliveryQuoteController";
import { User } from "../../models/User";
import { Cart } from "../../models/Cart";
import { Product } from "../../models/Product";
import { calculateDeliveryFee } from "../../utils/deliveryFeeCalculator";
import { calculateProductPricingContext } from "../../domains/operations/services/deliveryPricingService";
import { applyDistrictOverride, resolvePincodeDetails } from "../../utils/pincodeResolver";
import { isPincodeServiceable } from "../../config/serviceablePincodes";
import { checkDeliveryAvailability } from "../../services/deliveryService";

jest.mock("../../models/User", () => ({ User: { findById: jest.fn() } }));
jest.mock("../../models/Cart", () => ({ Cart: { findOne: jest.fn() } }));
jest.mock("../../models/Product", () => ({ Product: { findOne: jest.fn() } }));
jest.mock("../../utils/deliveryFeeCalculator", () => ({ calculateDeliveryFee: jest.fn() }));
jest.mock("../../domains/operations/services/deliveryPricingService", () => ({
  calculateProductPricingContext: jest.fn(),
}));
jest.mock("../../utils/pincodeResolver", () => ({
  applyDistrictOverride: jest.fn((_state: string, district: string) => district),
  resolvePincodeDetails: jest.fn(),
}));
jest.mock("../../config/serviceablePincodes", () => ({ isPincodeServiceable: jest.fn() }));
jest.mock("../../services/deliveryService", () => ({ checkDeliveryAvailability: jest.fn() }));

const mockedUser = User as unknown as { findById: jest.Mock };
const mockedCart = Cart as unknown as { findOne: jest.Mock };
const mockedProduct = Product as unknown as { findOne: jest.Mock };
const mockedCalculateDeliveryFee = calculateDeliveryFee as jest.Mock;
const mockedPricingContext = calculateProductPricingContext as jest.Mock;
const mockedResolvePincodeDetails = resolvePincodeDetails as jest.Mock;
const mockedApplyDistrictOverride = applyDistrictOverride as jest.Mock;
const mockedIsPincodeServiceable = isPincodeServiceable as jest.Mock;
const mockedCheckDeliveryAvailability = checkDeliveryAvailability as jest.Mock;

describe("getDeliveryQuote serviceability", () => {
  const addressId = "address-1";
  const address = { _id: { toString: () => addressId }, pincode: "521235", lat: 17.1, lng: 80.6 };
  const fee = {
    finalFee: 25,
    isFreeDelivery: false,
    distance: 2,
    distanceMeters: 2000,
    distanceSource: "google",
    durationMinutes: 10,
    distanceFrom: "configured origin",
  };

  let req: any;
  let res: any;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { user: { _id: "user-1" }, body: { addressId, orderAmount: 500 } };
    res = {
      status: jest.fn(),
      json: jest.fn(),
    };
    res.status.mockReturnValue(res);
    mockedUser.findById.mockResolvedValue({ addresses: [address] });
    mockedCart.findOne.mockResolvedValue({ items: [{ productId: "product-1", quantity: 2 }] });
    mockedProduct.findOne.mockResolvedValue({ price: 100, pricePerUnit: 100, gstRate: 18 });
    mockedPricingContext.mockResolvedValue({
      subtotalBeforeTax: 200,
      gstAmount: 36,
      discount: 0,
      qualifyingSubtotal: 236,
      freeDeliveryThreshold: 2000,
    });
    mockedIsPincodeServiceable.mockReturnValue(true);
    mockedResolvePincodeDetails.mockResolvedValue({
      state: "Andhra Pradesh",
      postal_district: "Krishna",
      cities: ["Tiruvuru"],
    });
    mockedApplyDistrictOverride.mockImplementation((_state: string, district: string) => district);
    mockedCheckDeliveryAvailability.mockReturnValue(true);
    mockedCalculateDeliveryFee.mockResolvedValue(fee);
  });

  it("rejects malformed pincodes before resolving or calculating a quote", async () => {
    const malformedAddress = { ...address, pincode: " 521235" };
    mockedUser.findById.mockResolvedValue({ addresses: [malformedAddress] });

    await getDeliveryQuote(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: "Invalid pincode" });
    expect(mockedResolvePincodeDetails).not.toHaveBeenCalled();
    expect(mockedCalculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("rejects pincodes outside the existing order range", async () => {
    mockedIsPincodeServiceable.mockReturnValue(false);

    await getDeliveryQuote(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Delivery not available to this pincode",
    });
    expect(mockedResolvePincodeDetails).not.toHaveBeenCalled();
    expect(mockedCalculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("rejects pincodes absent from the configured resolver", async () => {
    mockedResolvePincodeDetails.mockResolvedValue(null);

    await getDeliveryQuote(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: "Pincode not serviceable" });
    expect(mockedCalculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("rejects resolved states excluded by the current delivery policy", async () => {
    mockedResolvePincodeDetails.mockResolvedValue({
      state: "Karnataka",
      postal_district: "Bengaluru Urban",
      cities: [],
    });
    mockedCheckDeliveryAvailability.mockReturnValue(false);

    await getDeliveryQuote(req, res);

    expect(mockedCheckDeliveryAvailability).toHaveBeenCalledWith("Karnataka");
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Delivery not available to this location",
    });
    expect(mockedCalculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("rejects unresolved district data as order creation does", async () => {
    mockedResolvePincodeDetails.mockResolvedValue({
      state: "Andhra Pradesh",
      postal_district: "",
      cities: [],
    });
    mockedApplyDistrictOverride.mockReturnValue("");

    await getDeliveryQuote(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: "Unable to resolve district for pincode",
    });
    expect(mockedCalculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("calculates the quote after the same pincode and resolved-state gates pass", async () => {
    await getDeliveryQuote(req, res);

    expect(mockedIsPincodeServiceable).toHaveBeenCalledWith("521235");
    expect(mockedResolvePincodeDetails).toHaveBeenCalledWith("521235");
    expect(mockedCheckDeliveryAvailability).toHaveBeenCalledWith("Andhra Pradesh");
    expect(mockedCart.findOne).toHaveBeenCalledWith({ userId: "user-1" });
    expect(mockedProduct.findOne).toHaveBeenCalledWith({
      _id: "product-1",
      deletedAt: null,
      isSellable: { $ne: false },
    });
    expect(mockedPricingContext).toHaveBeenCalledWith([{ subtotal: 200, gstRate: 18 }], undefined);
    expect(mockedCalculateDeliveryFee).toHaveBeenCalledWith(address, 236);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        productSubtotal: 200,
        subtotalBeforeTax: 200,
        gstAmount: 36,
        discount: 0,
        finalFee: 25,
        deliveryFee: 25,
        grandTotal: 261,
        isFreeDelivery: false,
        qualifyingSubtotal: 236,
        freeDeliveryThreshold: 2000,
        distanceKm: 2,
        distanceMeters: 2000,
        distanceSource: "google",
        durationMinutes: 10,
        distanceFrom: "configured origin",
        requiresAddress: false,
      },
    });
  });

  it("uses the optional coupon code for server-side quote pricing", async () => {
    req.body = { addressId, couponCode: "save20", orderAmount: 999999 };

    await getDeliveryQuote(req, res);

    expect(mockedPricingContext).toHaveBeenCalledWith([{ subtotal: 200, gstRate: 18 }], "save20");
    expect(mockedCalculateDeliveryFee).toHaveBeenCalledWith(address, 236);
  });

  it.each([
    { statusCode: 400, message: "Delivery is unavailable beyond 200 km by road" },
    { statusCode: 502, message: "Unable to verify delivery distance" },
    { statusCode: 503, message: "Unable to verify delivery distance right now" },
  ])("preserves distance-policy failure status $statusCode", async ({ statusCode, message }) => {
    mockedCalculateDeliveryFee.mockRejectedValue(Object.assign(new Error(message), { statusCode }));

    await getDeliveryQuote(req, res);

    expect(res.status).toHaveBeenCalledWith(statusCode);
    expect(res.json).toHaveBeenCalledWith({ success: false, message });
  });
});
