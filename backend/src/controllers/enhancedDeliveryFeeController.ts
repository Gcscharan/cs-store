import { Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { User } from "../models/User";
import { DISPATCH_WAREHOUSE } from "../config/warehouse";
import { calculateDeliveryQuote } from "./deliveryQuoteController";

function sendError(res: Response, error: any, fallback: string): void {
  const status = Number(error?.statusCode);
  res.status(status >= 400 && status <= 599 ? status : 500).json({
    success: false,
    message: error?.message || fallback,
  });
}

/** Legacy URL retained; it now returns the canonical persisted-cart quote. */
export const calculateDeliveryFeeForUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ success: false, message: "User not found" });
      return;
    }
    const address = user.addresses?.find((item) => item.isDefault);
    if (!address?._id) {
      res.status(400).json({ success: false, message: "Select a saved delivery address to quote" });
      return;
    }
    const couponCode = req.query.couponCode;
    const data = await calculateDeliveryQuote(userId, address._id.toString(), couponCode as string | undefined);
    res.json({ success: true, data });
  } catch (error: any) {
    sendError(res, error, "Failed to calculate delivery quote");
  }
};

/** Legacy URL retained; client amounts are ignored in favor of persisted cart pricing. */
export const calculateDeliveryFeeForSpecificAddress = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user?._id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  const addressId = String(req.body?.addressId || "").trim();
  try {
    const data = await calculateDeliveryQuote(userId, addressId, req.body?.couponCode);
    res.json({ success: true, data });
  } catch (error: any) {
    sendError(res, error, "Failed to calculate delivery quote");
  }
};

/** Return only the active server policy; the old multi-warehouse tiers are retired. */
export const getDeliveryFeeConfig = async (_req: AuthRequest, res: Response): Promise<void> => {
  res.json({
    success: true,
    data: {
      origin: {
        name: DISPATCH_WAREHOUSE.name,
        lat: DISPATCH_WAREHOUSE.lat,
        lng: DISPATCH_WAREHOUSE.lng,
        pincode: DISPATCH_WAREHOUSE.pincode,
      },
      freeDeliveryThreshold: 2000,
      thresholdBasis: "product subtotal after discount and tax, excluding delivery",
      maximumRoadDistanceKm: 200,
      distanceSource: "google",
      tiers: [
        { maxDistanceKm: 2, fee: 25 },
        { minDistanceKm: 2, maxDistanceKm: 6, startsAtFee: 35, endsAtFee: 60, progressive: true },
        { minDistanceKm: 6, startsAtFee: 60, perKmAfterThreshold: 8, maximumFee: 150 },
      ],
    },
  });
};

/** Guest estimates cannot use client totals or approximate pincode coordinates. */
export const estimateDeliveryFee = async (_req: AuthRequest, res: Response): Promise<void> => {
  res.status(400).json({
    success: false,
    message: "A delivery quote requires a saved address and the current server cart. Sign in and request a quote.",
  });
};

/** This legacy cache belongs to the retired multi-warehouse fee provider. */
export const clearDeliveryFeeCache = async (req: AuthRequest, res: Response): Promise<void> => {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ success: false, message: "Admin access required" });
    return;
  }
  res.status(410).json({
    success: false,
    message: "Legacy delivery fee cache is retired; canonical Google route entries expire automatically.",
  });
};
