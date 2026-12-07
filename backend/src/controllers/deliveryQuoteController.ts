import { Response } from "express";
import { User } from "../models/User";
import { Cart } from "../models/Cart";
import { Product } from "../models/Product";
import { AuthRequest } from "../middleware/auth";
import { calculateDeliveryFee } from "../utils/deliveryFeeCalculator";
import { calculateProductPricingContext } from "../domains/operations/services/deliveryPricingService";
import { applyDistrictOverride, resolvePincodeDetails } from "../utils/pincodeResolver";
import { isPincodeServiceable } from "../config/serviceablePincodes";
import { checkDeliveryAvailability } from "../services/deliveryService";
import { logger } from "../utils/logger";

/**
 * Return the same delivery quote used by order creation.
 * POST /api/delivery-fee/quote
 */
export async function calculateDeliveryQuote(userId: unknown, addressId: string, couponCode?: string) {
  if (!addressId) throw Object.assign(new Error("A valid addressId is required"), { statusCode: 400 });
  if (couponCode !== undefined && typeof couponCode !== "string") {
    throw Object.assign(new Error("A valid couponCode is required"), { statusCode: 400 });
  }
  const user = await User.findById(userId);
    if (!user) {
      throw Object.assign(new Error("User not found"), { statusCode: 404 });
    }

    // Only quote an address owned by the authenticated user.
    const address = user.addresses?.find((item) => item._id?.toString() === addressId);
    if (!address) {
      throw Object.assign(new Error("Address not found"), { statusCode: 404 });
    }

    // Keep quote eligibility aligned with createOrderFromCart: format/range,
    // pincode resolution, resolved-state serviceability, and district data.
    // Do not infer serviceability from the customer-entered state or distance.
    const pincode = String(address.pincode || "");
    if (!/^\d{6}$/.test(pincode)) {
      throw Object.assign(new Error("Invalid pincode"), { statusCode: 400 });
    }

    if (!isPincodeServiceable(pincode)) {
      throw Object.assign(new Error("Delivery not available to this pincode"), { statusCode: 400 });
    }

    const resolved = await resolvePincodeDetails(pincode);
    if (!resolved) {
      throw Object.assign(new Error("Pincode not serviceable"), { statusCode: 400 });
    }

    if (!resolved.state || !checkDeliveryAvailability(resolved.state)) {
      throw Object.assign(new Error("Delivery not available to this location"), { statusCode: 400 });
    }

    const postalDistrict = String(resolved.postal_district || "").trim();
    const adminDistrict = String((resolved as any).admin_district || "").trim()
      || applyDistrictOverride(String(resolved.state).trim(), postalDistrict);
    if (!postalDistrict || !adminDistrict) {
      throw Object.assign(new Error("Unable to resolve district for pincode"), { statusCode: 400 });
    }

    // The quote amount comes from persisted cart lines and current product
    // prices, never from a client-supplied orderAmount.
    const cart = await Cart.findOne({ userId });
    const cartItems = Array.isArray(cart?.items) ? cart.items : [];
    if (cartItems.length === 0) {
      throw Object.assign(new Error("Cart is empty"), { statusCode: 400 });
    }

    const pricingLines: Array<{ subtotal: number; gstRate: number }> = [];
    for (const item of cartItems) {
      const productId = (item as any)?.productId;
      const quantity = Number((item as any)?.quantity);
      if (!productId || !Number.isFinite(quantity) || quantity <= 0) {
        throw Object.assign(new Error("Invalid cart item"), { statusCode: 400 });
      }

      const product = await Product.findOne({
        _id: productId,
        deletedAt: null,
        isSellable: { $ne: false },
      });
      if (!product) {
        throw Object.assign(new Error("A cart product is unavailable"), { statusCode: 400 });
      }

      const currentPrice = Number(product.pricePerUnit || product.price);
      const gstRate = Number((product as any).gstRate) || Number(process.env.DEFAULT_GST_RATE || 18);
      const subtotal = Math.round(currentPrice * quantity * 100) / 100;
      if (!Number.isFinite(currentPrice) || currentPrice < 0 || !Number.isFinite(subtotal)) {
        throw Object.assign(new Error("A cart product has invalid pricing"), { statusCode: 400 });
      }
      pricingLines.push({ subtotal, gstRate });
    }

    const pricing = await calculateProductPricingContext(pricingLines, couponCode || undefined);
    const fee = await calculateDeliveryFee(address, pricing.qualifyingSubtotal);
  return {
    productSubtotal: pricing.subtotalBeforeTax,
    subtotalBeforeTax: pricing.subtotalBeforeTax,
    gstAmount: pricing.gstAmount,
    discount: pricing.discount,
    finalFee: fee.finalFee,
    deliveryFee: fee.finalFee,
    grandTotal: Math.round((pricing.qualifyingSubtotal + fee.finalFee) * 100) / 100,
    isFreeDelivery: fee.isFreeDelivery,
    qualifyingSubtotal: pricing.qualifyingSubtotal,
    freeDeliveryThreshold: pricing.freeDeliveryThreshold,
    distanceKm: fee.distance,
    distanceMeters: fee.distanceMeters,
    distanceSource: fee.distanceSource,
    durationMinutes: fee.durationMinutes,
    distanceFrom: fee.distanceFrom,
    requiresAddress: false,
  };
}

export async function getDeliveryQuote(req: AuthRequest, res: Response): Promise<void> {
  const userId = req.user?._id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  const addressId = String(req.body?.addressId || "").trim();
  const couponCode = req.body?.couponCode;
  try {
    const data = await calculateDeliveryQuote(userId, addressId, couponCode);
    res.json({ success: true, data });
  } catch (error: any) {
    const statusCode = Number(error?.statusCode);
    logger.warn("[DeliveryQuote] Could not calculate delivery quote", {
      statusCode: statusCode || 500,
    });
    res.status(statusCode >= 400 && statusCode <= 599 ? statusCode : 500).json({
      success: false,
      message: error?.message || "Failed to calculate delivery quote",
    });
  }
}
