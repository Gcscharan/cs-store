import { Coupon } from "../../src/models/Coupon";
import { calculateProductPricingContext } from "../../src/domains/operations/services/deliveryPricingService";

jest.mock("../../src/models/Coupon", () => ({
  Coupon: { findOne: jest.fn() },
}));

const findCoupon = Coupon.findOne as jest.Mock;

describe("calculateProductPricingContext", () => {
  beforeEach(() => findCoupon.mockReset());

  it("uses per-line tax rounding and excludes delivery from the threshold basis", async () => {
    const result = await calculateProductPricingContext([
      { subtotal: 1000, gstRate: 18 },
      { subtotal: 0.15, gstRate: 5 },
    ]);

    expect(result).toMatchObject({
      subtotalBeforeTax: 1000.15,
      gstAmount: 180.01,
      discount: 0,
      qualifyingSubtotal: 1180.16,
      freeDeliveryThreshold: 2000,
    });
    expect(findCoupon).not.toHaveBeenCalled();
  });

  it("applies the existing percentage coupon rule against pre-tax product subtotal", async () => {
    findCoupon.mockResolvedValue({
      code: "SAVE10",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      minCartValue: 500,
      discountType: "percentage",
      discountValue: 10,
    });

    const result = await calculateProductPricingContext(
      [{ subtotal: 1000, gstRate: 18 }],
      " save10 ",
    );

    expect(findCoupon).toHaveBeenCalledWith(expect.objectContaining({
      code: "SAVE10",
      isActive: true,
    }));
    expect(result).toMatchObject({
      subtotalBeforeTax: 1000,
      gstAmount: 180,
      discount: 100,
      qualifyingSubtotal: 1080,
      couponCode: "SAVE10",
    });
  });

  it("clamps a fixed coupon to the product amount after tax", async () => {
    findCoupon.mockResolvedValue({
      code: "TOOBIG",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      minCartValue: 0,
      discountType: "fixed",
      discountValue: 50_000,
    });

    const result = await calculateProductPricingContext(
      [{ subtotal: 100, gstRate: 18 }],
      "TOOBIG",
    );

    expect(result.discount).toBe(118);
    expect(result.qualifyingSubtotal).toBe(0);
  });

  it("rejects invalid, expired, and minimum-unmet coupons", async () => {
    findCoupon.mockResolvedValue(null);
    await expect(calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], "NOPE"))
      .rejects.toMatchObject({ statusCode: 400, code: "INVALID_OR_EXPIRED_COUPON" });

    findCoupon.mockResolvedValue({
      code: "OLD",
      isActive: true,
      expiryDate: new Date(Date.now() - 1000),
      minCartValue: 0,
      discountType: "fixed",
      discountValue: 1,
    });
    await expect(calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], "OLD"))
      .rejects.toMatchObject({ statusCode: 400, code: "INVALID_OR_EXPIRED_COUPON" });

    findCoupon.mockResolvedValue({
      code: "MIN",
      isActive: true,
      expiryDate: new Date(Date.now() + 60_000),
      minCartValue: 200,
      discountType: "fixed",
      discountValue: 1,
    });
    await expect(calculateProductPricingContext([{ subtotal: 100, gstRate: 18 }], "MIN"))
      .rejects.toMatchObject({ statusCode: 400, code: "COUPON_MINIMUM_NOT_MET" });
  });
});
