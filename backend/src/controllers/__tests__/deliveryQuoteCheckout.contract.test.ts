import { User } from "../../models/User";
import { Cart } from "../../models/Cart";
import { Product } from "../../models/Product";
import { calculateDeliveryFee } from "../../utils/deliveryFeeCalculator";
import { calculateProductPricingContext } from "../../domains/operations/services/deliveryPricingService";
import { calculateDeliveryQuote } from "../deliveryQuoteController";

jest.mock("../../models/User", () => ({ User: { findById: jest.fn() } }));
jest.mock("../../models/Cart", () => ({ Cart: { findOne: jest.fn() } }));
jest.mock("../../models/Product", () => ({ Product: { findOne: jest.fn() } }));
jest.mock("../../utils/deliveryFeeCalculator", () => ({ calculateDeliveryFee: jest.fn() }));
jest.mock("../../domains/operations/services/deliveryPricingService", () => ({
  calculateProductPricingContext: jest.fn(),
}));
jest.mock("../../utils/pincodeResolver", () => ({
  applyDistrictOverride: jest.fn((_state: string, district: string) => district),
  resolvePincodeDetails: jest.fn().mockResolvedValue({
    state: "Andhra Pradesh",
    postal_district: "Krishna",
    admin_district: "NTR",
  }),
}));
jest.mock("../../config/serviceablePincodes", () => ({ isPincodeServiceable: jest.fn(() => true) }));
jest.mock("../../services/deliveryService", () => ({ checkDeliveryAvailability: jest.fn(() => true) }));

const USER_ID = "checkout-owner";
const ADDRESS_ID = "checkout-address";
const PRODUCT_ID = "checkout-product";
const address = {
  _id: { toString: () => ADDRESS_ID },
  pincode: "521235",
  lat: 17.2,
  lng: 80.7,
};
const pricing = {
  subtotalBeforeTax: 1000,
  gstAmount: 180,
  discount: 100,
  qualifyingSubtotal: 1080,
  freeDeliveryThreshold: 2000,
};

describe("checkout delivery quote contract", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (User.findById as jest.Mock).mockResolvedValue({ addresses: [address] });
    (Cart.findOne as jest.Mock).mockResolvedValue({
      items: [{ productId: PRODUCT_ID, quantity: 2 }],
    });
    (Product.findOne as jest.Mock).mockResolvedValue({ pricePerUnit: 500, gstRate: 18 });
    (calculateProductPricingContext as jest.Mock).mockResolvedValue(pricing);
    (calculateDeliveryFee as jest.Mock).mockResolvedValue({
      distance: 3,
      distanceMeters: 3000,
      distanceSource: "google",
      durationMinutes: 15,
      distanceFrom: "approved warehouse",
      finalFee: 35,
      isFreeDelivery: false,
    });
  });

  it("prices from the authenticated user's address and persisted current product/cart data", async () => {
    const quote = await calculateDeliveryQuote(USER_ID, ADDRESS_ID, "SAVE100");

    expect(User.findById).toHaveBeenCalledWith(USER_ID);
    expect(Cart.findOne).toHaveBeenCalledWith({ userId: USER_ID });
    expect(Product.findOne).toHaveBeenCalledWith({
      _id: PRODUCT_ID,
      deletedAt: null,
      isSellable: { $ne: false },
    });
    expect(calculateProductPricingContext).toHaveBeenCalledWith(
      [{ subtotal: 1000, gstRate: 18 }],
      "SAVE100",
    );
    expect(calculateDeliveryFee).toHaveBeenCalledWith(address, 1080);
    expect(quote).toMatchObject({
      subtotalBeforeTax: 1000,
      gstAmount: 180,
      discount: 100,
      qualifyingSubtotal: 1080,
      deliveryFee: 35,
      grandTotal: 1115,
      distanceSource: "google",
    });
  });

  it("rejects an address not owned by the authenticated user before reading cart or quoting", async () => {
    (User.findById as jest.Mock).mockResolvedValue({ addresses: [] });
    await expect(calculateDeliveryQuote("another-user", ADDRESS_ID)).rejects.toMatchObject({
      statusCode: 404,
      message: "Address not found",
    });
    expect(Cart.findOne).not.toHaveBeenCalled();
    expect(calculateDeliveryFee).not.toHaveBeenCalled();
  });

  it("fails closed when the road-distance provider fails instead of returning an estimated quote", async () => {
    (calculateDeliveryFee as jest.Mock).mockRejectedValue(new Error("Google Routes unavailable"));

    await expect(calculateDeliveryQuote(USER_ID, ADDRESS_ID)).rejects.toThrow("Google Routes unavailable");
    expect(calculateDeliveryFee).toHaveBeenCalledTimes(1);
  });

  it("rejects a cart whose product is no longer available instead of quoting stale client prices", async () => {
    (Product.findOne as jest.Mock).mockResolvedValue(null);

    await expect(calculateDeliveryQuote(USER_ID, ADDRESS_ID)).rejects.toMatchObject({
      statusCode: 400,
      message: "A cart product is unavailable",
    });
    expect(calculateProductPricingContext).not.toHaveBeenCalled();
    expect(calculateDeliveryFee).not.toHaveBeenCalled();
  });
});
