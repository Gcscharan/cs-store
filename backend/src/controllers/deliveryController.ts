import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth";
import { calculateDeliveryQuote } from "./deliveryQuoteController";

/** Legacy fee URL now shares the canonical quote/order calculation. */
export const calculateDeliveryFeeController = async (req: AuthRequest, res: Response): Promise<void> => {
  const userId = req.user?._id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Authentication required" });
    return;
  }
  try {
    const addressId = String(req.body?.addressId || "").trim();
    const data = await calculateDeliveryQuote(userId, addressId, req.body?.couponCode);
    res.json({ success: true, data });
  } catch (error: any) {
    const status = Number(error?.statusCode);
    res.status(status >= 400 && status <= 599 ? status : 500).json({
      success: false,
      message: error?.message || "Failed to calculate delivery quote",
    });
  }
};

/** Kept for older display clients; numbers come from the canonical server slabs. */
export const getDeliveryFeeTiersController = async (_req: Request, res: Response): Promise<void> => {
  res.json({
    success: true,
    data: {
      freeDeliveryThreshold: 2000,
      maximumRoadDistanceKm: 200,
      tiers: [
        { maxDistanceKm: 2, fee: 25 },
        { minDistanceKm: 2, maxDistanceKm: 6, startsAtFee: 35, endsAtFee: 60, progressive: true },
        { minDistanceKm: 6, startsAtFee: 60, perKmAfterThreshold: 8, maximumFee: 150 },
      ],
    },
  });
};
