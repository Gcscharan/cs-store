import { Coupon } from "../../../models/Coupon";

const DEFAULT_GST_RATE = Number(process.env.DEFAULT_GST_RATE || 18);
export const DELIVERY_FREE_THRESHOLD = 2000;

export type DeliveryPricingLine = {
  subtotal: number;
  gstRate: number;
};

export type DeliveryPricingContext = {
  subtotalBeforeTax: number;
  gstAmount: number;
  discount: number;
  qualifyingSubtotal: number;
  freeDeliveryThreshold: number;
  couponCode?: string;
};

export class CouponPricingError extends Error {
  readonly statusCode = 400;
  readonly code: "INVALID_OR_EXPIRED_COUPON" | "COUPON_MINIMUM_NOT_MET" | "INVALID_COUPON_CONFIGURATION";

  constructor(
    code: CouponPricingError["code"],
    message: string,
  ) {
    super(message);
    this.name = "CouponPricingError";
    this.code = code;
  }
}

const round2 = (amount: number): number => Math.round(amount * 100) / 100;

export function calculateDeliveryQualificationAmount(
  items: DeliveryPricingLine[],
  discount = 0,
): number {
  if (!Array.isArray(items)) throw new TypeError("Product line items are required");
  const safeDiscount = Number(discount);
  if (!Number.isFinite(safeDiscount) || safeDiscount < 0) {
    throw new TypeError("Discount must be a finite non-negative amount");
  }
  const afterTax = items.reduce((total, item) => {
    const subtotal = Number(item?.subtotal);
    const gstRate = Number(item?.gstRate) || DEFAULT_GST_RATE;
    if (!Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(gstRate) || gstRate < 0) {
      throw new TypeError("Product subtotal and GST rate must be finite and non-negative");
    }
    return total + subtotal + round2(subtotal * (gstRate / 100));
  }, 0);
  return round2(Math.max(0, afterTax - safeDiscount));
}

/**
 * Calculate a shared server pricing context for quote and order creation.
 * Coupon minimums and percentage discounts use the existing product subtotal
 * (before tax), matching POST /coupons/validate. GST is rounded per line, as
 * it is in orderBuilder. Delivery is excluded from free-delivery eligibility.
 */
export async function calculateProductPricingContext(
  items: DeliveryPricingLine[],
  couponCode?: string,
): Promise<DeliveryPricingContext> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new TypeError("At least one product line is required for delivery pricing");
  }

  let subtotalBeforeTax = 0;
  let gstAmount = 0;
  for (const item of items) {
    const subtotal = Number(item?.subtotal);
    const gstRate = Number(item?.gstRate) || DEFAULT_GST_RATE;
    if (!Number.isFinite(subtotal) || subtotal < 0 || !Number.isFinite(gstRate) || gstRate < 0) {
      throw new TypeError("Product subtotal and GST rate must be finite and non-negative");
    }
    subtotalBeforeTax += subtotal;
    gstAmount += round2(subtotal * (gstRate / 100));
  }
  subtotalBeforeTax = round2(subtotalBeforeTax);
  gstAmount = round2(gstAmount);

  const productAmountAfterTax = round2(subtotalBeforeTax + gstAmount);
  let discount = 0;
  const normalizedCouponCode = String(couponCode || "").trim().toUpperCase();

  if (normalizedCouponCode) {
    const now = new Date();
    const coupon = await Coupon.findOne({
      code: normalizedCouponCode,
      isActive: true,
      expiryDate: { $gte: now },
    });

    if (!coupon || !coupon.isActive || new Date(coupon.expiryDate).getTime() < now.getTime()) {
      throw new CouponPricingError("INVALID_OR_EXPIRED_COUPON", "Invalid or expired coupon code");
    }

    const minimum = Number(coupon.minCartValue || 0);
    const discountValue = Number(coupon.discountValue);
    if (!Number.isFinite(minimum) || minimum < 0 || !Number.isFinite(discountValue) || discountValue < 0) {
      throw new CouponPricingError("INVALID_COUPON_CONFIGURATION", "Coupon configuration is invalid");
    }
    if (subtotalBeforeTax < minimum) {
      throw new CouponPricingError(
        "COUPON_MINIMUM_NOT_MET",
        `This coupon requires a minimum cart value of ₹${minimum}`,
      );
    }

    if (coupon.discountType === "percentage") {
      discount = Math.round((subtotalBeforeTax * discountValue) / 100);
    } else if (coupon.discountType === "fixed") {
      discount = discountValue;
    } else {
      throw new CouponPricingError("INVALID_COUPON_CONFIGURATION", "Coupon discount type is invalid");
    }

    // Fixed/percentage coupons may exceed the product amount. Never let the
    // discounted product total become negative, including its tax component.
    discount = Math.min(Math.max(0, discount), productAmountAfterTax);
  }

  return {
    subtotalBeforeTax,
    gstAmount,
    discount: round2(discount),
    qualifyingSubtotal: calculateDeliveryQualificationAmount(items, discount),
    freeDeliveryThreshold: DELIVERY_FREE_THRESHOLD,
    ...(normalizedCouponCode ? { couponCode: normalizedCouponCode } : {}),
  };
}
