import { Request, Response } from "express";
import mongoose from "mongoose";
import { logger } from "../utils/logger";
import { SupportRequest, SupportRequesterRole } from "../models/SupportRequest";
import { Order } from "../models/Order";
import { DeliveryBoy } from "../models/DeliveryBoy";
import Notification from "../models/Notification";

async function notifySupportRequester(userId: unknown, requestId: unknown, title: string, message: string): Promise<void> {
  try {
    await Notification.create({
      userId: new mongoose.Types.ObjectId(String(userId)),
      title,
      message,
      body: message,
      eventType: "SUPPORT_REQUEST_UPDATE",
      meta: { supportRequestId: String(requestId) },
      type: "general",
      category: "account",
      priority: "normal",
      isRead: false,
      deepLink: "/help-support",
    });
  } catch (error) {
    // Ticket state remains authoritative if the optional in-app alert cannot be stored.
    logger.error("Support requester in-app notification failed", { error });
  }
}

function normalizeRole(role: any): SupportRequesterRole {
  const r = String(role || "").toLowerCase();
  if (r === "delivery" || r === "admin") return r;
  return "customer";
}

/**
 * POST /api/support/requests
 * Any authenticated user (customer or delivery partner) can raise a support
 * request. Persisted for the admin inbox and surfaced to ops via opsAlert.
 */
export const createSupportRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    if (!user?._id) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const body = req.body as any;
    if (typeof body?.category !== "string" || typeof body?.message !== "string") {
      res.status(400).json({ error: "category and message must be strings" });
      return;
    }
    if (
      (body.subject !== undefined && typeof body.subject !== "string") ||
      (body.contactPhone !== undefined && typeof body.contactPhone !== "string") ||
      (body.orderId !== undefined && typeof body.orderId !== "string")
    ) {
      res.status(400).json({ error: "subject, contactPhone, and orderId must be strings when provided" });
      return;
    }
    const category = body.category.trim();
    const message = body.message.trim();
    const subject = typeof body.subject === "string" ? body.subject.trim() || undefined : undefined;
    const contactPhone = typeof body.contactPhone === "string" ? body.contactPhone.trim() || undefined : undefined;
    const orderIdRaw = typeof body.orderId === "string" ? body.orderId.trim() : "";

    if (!category) {
      res.status(400).json({ error: "category is required" });
      return;
    }
    if (category.length > 80 || (subject && subject.length > 200) || message.length > 4000 || (contactPhone && contactPhone.length > 32)) {
      res.status(400).json({ error: "Support request fields exceed the allowed length" });
      return;
    }
    if (!message || message.length < 3) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    let orderObjectId: mongoose.Types.ObjectId | undefined;
    if (orderIdRaw) {
      if (!mongoose.Types.ObjectId.isValid(orderIdRaw)) {
        res.status(400).json({ error: "Invalid order id" });
        return;
      }
      const role = normalizeRole(user.role);
      let orderQuery: any = { _id: new mongoose.Types.ObjectId(orderIdRaw) };
      if (role === "customer") {
        orderQuery.userId = user._id;
      } else if (role === "delivery") {
        const profile = await DeliveryBoy.findOne({ userId: user._id }).select("_id").lean();
        const riderId = profile?._id;
        orderQuery.$or = [
          { deliveryPartnerId: user._id },
          ...(riderId ? [{ deliveryBoyId: riderId }] : []),
        ];
      }
      const ownedOrder = await Order.findOne(orderQuery).select("_id").lean();
      if (!ownedOrder) {
        res.status(404).json({ error: "Order not found" });
        return;
      }
      orderObjectId = new mongoose.Types.ObjectId(orderIdRaw);
    }

    const role = normalizeRole(user.role);
    const doc = await SupportRequest.create({
      userId: user._id,
      role,
      category,
      subject,
      message,
      contactPhone,
      orderId: orderObjectId,
      status: "OPEN",
      messages: [{ authorId: user._id, authorRole: role, body: message, createdAt: new Date() }],
    });

    // Surface to ops/admin (reuses the existing alerting channel).
    logger.opsAlert("[SUPPORT][NEW] Support request raised", {
      supportRequestId: String(doc._id),
      userId: String(user._id),
      role: doc.role,
      category,
    });

    res.status(201).json({
      success: true,
      requestId: String(doc._id),
      status: doc.status,
    });
  } catch (error) {
    logger.error("Create support request error:", error);
    res.status(500).json({ error: "Failed to submit support request" });
  }
};

function parsePage(value: unknown, fallback: number): number | null {
  if (value === undefined) return fallback;
  const raw = Array.isArray(value) ? "" : String(value);
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

/** GET /api/support/requests — requester-owned ticket history. */
export const listMySupportRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const page = parsePage(req.query.page, 1);
    const limit = parsePage(req.query.limit, 20);
    if (page === null || limit === null) {
      res.status(400).json({ error: "page and limit must be positive integers" });
      return;
    }
    const safeLimit = Math.min(limit, 100);
    const query = { userId: user._id };
    const [requests, total] = await Promise.all([
      SupportRequest.find(query).select("-adminNote -resolvedBy")
        .sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * safeLimit).limit(safeLimit).lean(),
      SupportRequest.countDocuments(query),
    ]);
    res.json({ requests, pagination: { page, limit: safeLimit, total, pages: Math.ceil(total / safeLimit) } });
  } catch (error) {
    logger.error("List own support requests error:", error);
    res.status(500).json({ error: "Failed to fetch support requests" });
  }
};

/** GET /api/support/requests/:id — requester-owned ticket and conversation. */
export const getMySupportRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid request id" });
      return;
    }
    const doc = await SupportRequest.findOne({ _id: id, userId: user._id })
      .select("-adminNote -resolvedBy").lean();
    if (!doc) {
      res.status(404).json({ error: "Support request not found" });
      return;
    }
    res.json({ request: doc });
  } catch (error) {
    logger.error("Get own support request error:", error);
    res.status(500).json({ error: "Failed to fetch support request" });
  }
};

/** Append a requester reply without changing ticket status. */
export const replyToMySupportRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const { id } = req.params;
    const message = typeof (req.body as any)?.message === "string" ? (req.body as any).message.trim() : "";
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid request id" });
      return;
    }
    if (message.length < 3 || message.length > 4000) {
      res.status(400).json({ error: "message must be between 3 and 4000 characters" });
      return;
    }
    const ownerQuery = { _id: id, userId: user._id };
    const existing = await SupportRequest.findOne(ownerQuery).select("status").lean();
    if (!existing) {
      res.status(404).json({ error: "Support request not found" });
      return;
    }
    if ((existing as any).status === "RESOLVED") {
      res.status(409).json({ error: "Resolved support requests cannot receive replies" });
      return;
    }
    const doc = await SupportRequest.findOneAndUpdate(
      { ...ownerQuery, status: { $in: ["OPEN", "IN_PROGRESS"] } },
      { $push: { messages: { authorId: user._id, authorRole: normalizeRole(user.role), body: message, createdAt: new Date() } } },
      { new: true, runValidators: true }
    ).select("-adminNote -resolvedBy").lean();
    if (!doc) {
      res.status(409).json({ error: "Support request status changed; refresh and try again" });
      return;
    }
    res.json({ success: true, request: doc });
    logger.opsAlert("[SUPPORT][REPLY] Requester replied to support request", {
      supportRequestId: String((doc as any)._id),
      requesterRole: normalizeRole(user.role),
    });
  } catch (error) {
    logger.error("Reply to support request error:", error);
    res.status(500).json({ error: "Failed to send support reply" });
  }
};

/** POST /api/admin/support-requests/:id/replies */
export const replyToSupportRequestAsAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const { id } = req.params;
    const message = typeof (req.body as any)?.message === "string" ? (req.body as any).message.trim() : "";
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid request id" });
      return;
    }
    if (message.length < 3 || message.length > 4000) {
      res.status(400).json({ error: "message must be between 3 and 4000 characters" });
      return;
    }
    const doc = await SupportRequest.findByIdAndUpdate(
      id,
      { $push: { messages: { authorId: admin._id, authorRole: "admin", body: message, createdAt: new Date() } } },
      { new: true, runValidators: true }
    ).lean();
    if (!doc) {
      res.status(404).json({ error: "Support request not found" });
      return;
    }
    res.json({ success: true, request: doc });
    await notifySupportRequester((doc as any).userId, (doc as any)._id, "Support replied", "A support agent replied to your request.");
  } catch (error) {
    logger.error("Admin support reply error:", error);
    res.status(500).json({ error: "Failed to send support reply" });
  }
};

/**
 * GET /api/admin/support-requests?status=OPEN&page=1&limit=50
 * Admin inbox of support requests.
 */
export const listSupportRequests = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const statusFilter = String(req.query.status || "").toUpperCase();

    const query: any = {};
    if (["OPEN", "IN_PROGRESS", "RESOLVED"].includes(statusFilter)) {
      query.status = statusFilter;
    }

    const [requests, total] = await Promise.all([
      SupportRequest.find(query)
        .populate("userId", "name phone email role")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      SupportRequest.countDocuments(query),
    ]);

    res.json({
      requests,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    logger.error("List support requests error:", error);
    res.status(500).json({ error: "Failed to fetch support requests" });
  }
};

/**
 * POST /api/admin/support-requests/:id/resolve
 * Body: { status?: "IN_PROGRESS" | "RESOLVED", adminNote?: string }
 */
export const updateSupportRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: "Invalid request id" });
      return;
    }

    const status = String((req.body as any)?.status || "RESOLVED").toUpperCase();
    if (!["IN_PROGRESS", "RESOLVED"].includes(status)) {
      res.status(400).json({ error: "status must be IN_PROGRESS or RESOLVED" });
      return;
    }
    if ((req.body as any)?.adminNote !== undefined && typeof (req.body as any).adminNote !== "string") {
      res.status(400).json({ error: "adminNote must be a string" });
      return;
    }
    const adminNote = String((req.body as any)?.adminNote || "").trim() || undefined;
    if (adminNote && adminNote.length > 2000) {
      res.status(400).json({ error: "adminNote must be at most 2000 characters" });
      return;
    }

    const update: any = { status };
    if (adminNote) update.adminNote = adminNote;
    if (status === "RESOLVED") {
      update.resolvedAt = new Date();
      update.resolvedBy = admin?._id;
    }

    const doc = await SupportRequest.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!doc) {
      res.status(404).json({ error: "Support request not found" });
      return;
    }

    res.json({ success: true, status: (doc as any).status });
    await notifySupportRequester((doc as any).userId, (doc as any)._id, "Support request updated", "Your support request status has been updated.");
  } catch (error) {
    logger.error("Update support request error:", error);
    res.status(500).json({ error: "Failed to update support request" });
  }
};
