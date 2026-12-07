import express from "express";
import mongoose from "mongoose";
import { logger } from "../utils/logger";
import { authenticateToken, requireRole } from "../middleware/auth";
import { OutboxEvent } from "../models/OutboxEvent";
import { InventoryReservation } from "../models/InventoryReservation";
import { Product } from "../models/Product";
import { InventoryStockAdjustment } from "../models/InventoryStockAdjustment";
import { adjustPhysicalStock, availableStock } from "../domains/orders/services/inventoryStockAdjustmentService";
import { STOCK_THRESHOLD, CRITICAL_THRESHOLD, stockMonitorService } from "../services/stockMonitorService";
import { renderPrometheusMetrics } from "../ops/opsMetrics";
import { getTrackingKillSwitchMode, setTrackingKillSwitchMode } from "../domains/tracking/services/trackingKillSwitch";
import { auditLog } from "../middleware/auditLog";

const router = express.Router();

function pageValue(value: unknown, fallback: number, max: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, max) : fallback;
}

router.get("/inventory", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const page = pageValue(req.query.page, 1, 1_000_000);
  const limit = pageValue(req.query.limit, 50, 200);
  const skip = (page - 1) * limit;
  const filter = { deletedAt: null };
  const [rows, total] = await Promise.all([
    Product.find(filter).select("name sku stock reservedStock status isActive isSellable updatedAt")
      .sort({ updatedAt: -1, _id: 1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    page,
    limit,
    total,
    items: (rows as any[]).map((product) => {
      const physical = Number(product.stock || 0);
      const reserved = Number(product.reservedStock || 0);
      const availability = availableStock(physical, reserved);
      return {
        id: String(product._id),
        productId: String(product._id),
        name: String(product.name || ""),
        sku: product.sku ? String(product.sku) : null,
        stock: physical,
        reservedStock: reserved,
        availableStock: availability.availableStock,
        lowStockThreshold: STOCK_THRESHOLD,
        criticalStockThreshold: CRITICAL_THRESHOLD,
        isLowStock: availability.availableStock < STOCK_THRESHOLD,
        isCriticalStock: availability.availableStock < CRITICAL_THRESHOLD,
        invariantViolation: availability.invariantViolation,
        status: product.status || (product.isActive ? "published" : "inactive"),
        isActive: Boolean(product.isActive),
        isSellable: Boolean(product.isSellable),
      };
    }),
  });
});

router.post("/inventory/adjustments", authenticateToken, requireRole(["admin"]), auditLog, async (req, res) => {
  try {
    const result = await adjustPhysicalStock({
      productId: String(req.body?.productId || ""),
      delta: req.body?.delta,
      reason: req.body?.reason,
      actorId: String((req as any).user?.id || (req as any).user?._id || (req as any).user?.userId || ""),
      idempotencyKey: String(req.get("Idempotency-Key") || ""),
    });

    if (result.kind === "not-found") {
      res.status(404).json({ success: false, code: "PRODUCT_NOT_FOUND" });
      return;
    }
    if (result.kind === "below-reserved") {
      res.status(409).json({ success: false, code: "STOCK_BELOW_RESERVED", message: "Physical stock cannot be lower than reserved stock." });
      return;
    }
    if (result.kind === "idempotency-conflict") {
      res.status(409).json({ success: false, code: "IDEMPOTENCY_KEY_REUSED", message: "This idempotency key was already used for a different adjustment." });
      return;
    }

    const adjustment = result.adjustment;
    const availability = availableStock(result.product?.stock, result.product?.reservedStock);
    if (result.kind === "updated") {
      try {
        await stockMonitorService.evaluateStockLevel(String(result.product._id), availability.availableStock);
      } catch (monitorError: any) {
        // Stock alerts are a best-effort side effect; the committed adjustment must remain successful.
        logger.warn("[InventoryAdjustment] Stock monitoring failed (non-blocking)", {
          productId: String(result.product?._id || adjustment.productId),
          error: monitorError?.message || String(monitorError),
        });
      }
    }
    res.status(result.kind === "replayed" ? 200 : 201).json({
      success: true,
      replayed: result.kind === "replayed",
      adjustment: {
        id: String(adjustment._id),
        productId: String(adjustment.productId),
        delta: Number(adjustment.delta),
        beforeStock: Number(adjustment.beforeStock),
        afterStock: Number(adjustment.afterStock),
        reservedStock: Number(adjustment.reservedStock),
        availableStock: availability.availableStock,
        reason: String(adjustment.reason),
        actorId: String(adjustment.actorId),
        createdAt: adjustment.createdAt,
      },
    });
  } catch (error: any) {
    const validationErrors: Record<string, string> = {
      INVALID_PRODUCT_ID: "A valid productId is required.",
      INVALID_STOCK_DELTA: "delta must be a finite, non-zero number.",
      INVALID_STOCK_ADJUSTMENT_REASON: "reason is required and must be at most 200 characters.",
      INVALID_STOCK_ADJUSTMENT_ACTOR: "An authenticated admin identity is required.",
      INVALID_IDEMPOTENCY_KEY: "A non-empty Idempotency-Key header (up to 128 characters) is required.",
    };
    if (validationErrors[error?.message]) {
      res.status(400).json({ success: false, code: error.message, message: validationErrors[error.message] });
      return;
    }
    if (error?.statusCode === 409) {
      res.status(409).json({ success: false, code: "INVENTORY_TRANSACTION_CONFLICT", message: "The inventory changed concurrently. Refresh and retry with a new idempotency key." });
      return;
    }
    res.status(503).json({ success: false, code: "INVENTORY_ADJUSTMENT_UNAVAILABLE", message: "Inventory adjustment could not be completed safely." });
  }
});

router.get("/inventory/adjustments", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const page = pageValue(req.query.page, 1, 1_000_000);
  const limit = pageValue(req.query.limit, 50, 200);
  const skip = (page - 1) * limit;
  const productId = req.query.productId ? String(req.query.productId) : undefined;
  if (productId && !mongoose.isValidObjectId(productId)) {
    res.status(400).json({ success: false, code: "INVALID_PRODUCT_ID" });
    return;
  }
  const filter = productId ? { productId } : {};
  const [rows, total] = await Promise.all([
    InventoryStockAdjustment.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit)
      .populate("productId", "name sku").lean(),
    InventoryStockAdjustment.countDocuments(filter),
  ]);
  res.json({
    success: true,
    page,
    limit,
    total,
    items: (rows as any[]).map((record) => {
      const product = record.productId && typeof record.productId === "object" ? record.productId : null;
      return {
        id: String(record._id),
        productId: String(product?._id || record.productId),
        productName: product?.name ? String(product.name) : null,
        sku: product?.sku ? String(product.sku) : null,
        delta: Number(record.delta),
        beforeStock: Number(record.beforeStock),
        afterStock: Number(record.afterStock),
        reservedStock: Number(record.reservedStock),
        availableStock: availableStock(record.afterStock, record.reservedStock).availableStock,
        reason: String(record.reason),
        actorId: String(record.actorId),
        createdAt: record.createdAt,
      };
    }),
  });
});

router.get("/metrics", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const body = await renderPrometheusMetrics();
  res.setHeader("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
  res.status(200).send(body);
});

router.get("/tracking/killswitch", authenticateToken, requireRole(["admin"]), auditLog, async (req, res) => {
  const mode = await getTrackingKillSwitchMode();
  res.json({ success: true, mode });
});

router.post("/tracking/killswitch", authenticateToken, requireRole(["admin"]), auditLog, async (req, res) => {
  const mode = String((req as any)?.body?.mode || "").toUpperCase();
  await setTrackingKillSwitchMode({
    mode: mode as any,
    actor: {
      userId: String((req as any)?.user?._id || ""),
      email: String((req as any)?.user?.email || ""),
      ip: String(req.ip || ""),
    },
  });
  res.json({ success: true, mode: await getTrackingKillSwitchMode() });
});

router.get("/outbox/failures", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const limit = Math.max(1, Math.min(500, Number(req.query.limit || 50)));
  const rows = await OutboxEvent.find({ status: "FAILED" })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean();

  res.json({
    success: true,
    count: rows.length,
    items: rows.map((r: any) => ({
      eventId: String(r.eventId),
      eventType: String(r.eventType),
      attempts: Number(r.attempts || 0),
      lastError: r.lastError,
      occurredAt: r.occurredAt,
      updatedAt: r.updatedAt,
    })),
  });
});

router.get("/reservations/stuck", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const limit = Math.max(1, Math.min(500, Number(req.query.limit || 50)));
  const now = new Date();

  const rows = await InventoryReservation.find({
    status: "ACTIVE",
    expiresAt: { $lte: now },
  })
    .sort({ expiresAt: 1 })
    .limit(limit)
    .lean();

  res.json({
    success: true,
    count: rows.length,
    items: rows.map((r: any) => ({
      orderId: String(r.orderId),
      productId: String(r.productId),
      qty: Number(r.qty || 0),
      expiresAt: r.expiresAt,
      updatedAt: r.updatedAt,
    })),
  });
});

router.get("/inventory/drift", authenticateToken, requireRole(["admin"]), async (req, res) => {
  const active = await InventoryReservation.aggregate([
    { $match: { status: "ACTIVE" } },
    { $group: { _id: "$productId", qty: { $sum: "$qty" } } },
  ]);

  const activeMap = new Map<string, number>();
  for (const row of active as any[]) {
    activeMap.set(String(row._id), Number(row.qty || 0));
  }

  const activeIds = activeMap.size ? Array.from(activeMap.keys()) : [];
  const products = await Product.find({
    $or: [
      { reservedStock: { $gt: 0 } },
      ...(activeIds.length ? [{ _id: { $in: activeIds } }] : []),
    ],
  })
    .select("name reservedStock")
    .lean();

  const drifted = (products as any[])
    .map((p) => {
      const expected = activeMap.get(String(p._id)) || 0;
      const actual = Number(p.reservedStock || 0);
      const diff = actual - expected;
      return {
        productId: String(p._id),
        name: String(p.name || ""),
        reservedStock: actual,
        expectedActiveQty: expected,
        drift: diff,
      };
    })
    .filter((d) => d.drift !== 0);

  res.json({
    success: true,
    driftedCount: drifted.length,
    drifted,
  });
});

export default router;
