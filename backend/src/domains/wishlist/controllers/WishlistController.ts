import { Request, Response } from "express";
import { WishlistService } from "../services/WishlistService";

const wishlistService = new WishlistService();

function userIdFromRequest(req: Request): string | null {
  const user = (req as any).user;
  const value = user?._id ?? user?.id;
  return value ? String(value) : null;
}

function sendError(res: Response, error: unknown): Response {
  const err = error as { statusCode?: number; code?: string; message?: string };
  const status = Number.isInteger(err?.statusCode) ? Number(err.statusCode) : 500;
  return res.status(status).json({
    success: false,
    code: err?.code || "WISHLIST_ERROR",
    message: status < 500 ? (err?.message || "Wishlist request failed") : "Wishlist is temporarily unavailable",
  });
}

export async function getWishlist(req: Request, res: Response): Promise<Response> {
  const userId = userIdFromRequest(req);
  if (!userId) return res.status(401).json({ success: false, code: "AUTHENTICATION_REQUIRED", message: "Authentication required" });
  try {
    const data = await wishlistService.get(userId);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function addWishlistProduct(req: Request, res: Response): Promise<Response> {
  const userId = userIdFromRequest(req);
  if (!userId) return res.status(401).json({ success: false, code: "AUTHENTICATION_REQUIRED", message: "Authentication required" });
  try {
    const result = await wishlistService.add(userId, String(req.params.productId || ""));
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}

export async function removeWishlistProduct(req: Request, res: Response): Promise<Response> {
  const userId = userIdFromRequest(req);
  if (!userId) return res.status(401).json({ success: false, code: "AUTHENTICATION_REQUIRED", message: "Authentication required" });
  try {
    const result = await wishlistService.remove(userId, String(req.params.productId || ""));
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    return sendError(res, error);
  }
}
