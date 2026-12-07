import { logger } from '../utils/logger';
import express from "express";
import {
  getStats,
  exportOrders,
  getAdminProfile,
  getUsers,
  getAdminProducts,
  getAdminOrders,
  getAdminDeliveryBoys,
  getDashboardStats,
  makeDeliveryBoy,
  approveDeliveryBoy,
  suspendDeliveryBoy,
  computeRoutes,
  listRoutes,
  assignRoute,
  assignComputedCluster,
  getRouteStatus,
  listRecentAssignedRoutes,
  getRouteDetail,
  purgeOrders,
  getGstReportHandler,
  getRouteOverview,
} from "../controllers/adminController";
import { createProduct, deleteProduct as deleteCatalogProduct, updateProduct as updateCatalogProduct } from "../domains/catalog/controllers/productController";
import { assignDeliveryBoyToOrder } from "../controllers/orderAssignmentController";
import { assignOrderToAdminController } from "../domains/operations/controllers/adminAssignmentController";
import { authenticateToken, requireRole } from "../middleware/auth";
import { auditLog } from "../middleware/auditLog";
import { invalidateCache } from "../middleware/cache";
import { reviewKyc } from "../controllers/deliveryKycController";
import { listSupportRequests, replyToSupportRequestAsAdmin, updateSupportRequest } from "../controllers/supportRequestController";
import jwt from "jsonwebtoken";
import { orderStateService } from "../domains/orders/services/orderStateService";
import { OrderStatus } from "../domains/orders/enums/OrderStatus";
import { enqueueAutoAssignment } from "../domains/delivery/services/autoAssignmentRunner";
import { getAdminCodCollection, getAdminOrderAttempt } from "../domains/operations/controllers/deliveryOrderController";
import { getNotificationAnalytics } from "../domains/communication/controllers/notificationAnalyticsController";
import { UserAccountService } from "../domains/user/services/UserAccountService";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { parseProductStock, updateProductWithStockGuard } from "../domains/catalog/services/productStockUpdate";
import { isProductSkuConflict, isValidProductPricePair, validateProductWrite } from "../domains/catalog/services/productLifecycle";
import { isAcceptedProductVideoUpload, PRODUCT_VIDEO_MAX_UPLOAD_BYTES } from "../domains/media/services/productVideoUploadPolicy";
import { versionService } from "../services/versionService";
import { stockMonitorService } from "../services/stockMonitorService";
import { getVersionHistory, getVersion, getVersionDiff, rollbackProduct } from "../controllers/versionController";
import { socketMetrics } from "../domains/delivery/services/deliverySocketEmitter";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });
const adminVideoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PRODUCT_VIDEO_MAX_UPLOAD_BYTES, files: 1 },
});

/**
 * GET /api/admin/settings
 * Returns admin settings derived from server config/env. Warehouse, hubs, capacities,
 * and payment status are environment-controlled (read-only); store profile fields are
 * returned from env defaults. Added to fix a 404 that prevented the page from loading.
 */
router.get(
  "/settings",
  authenticateToken,
  requireRole(["admin"]),
  async (_req, res) => {
    try {
      const { WAREHOUSES, DELIVERY_CONFIG } = await import("../config/deliveryFeeConfig");
      const primary = (WAREHOUSES || []).find((w: any) => w.isActive) || (WAREHOUSES || [])[0] || ({} as any);
      const hubs = (WAREHOUSES || []).map((w: any) => ({
        id: w.id,
        name: w.name,
        lat: w.lat,
        lng: w.lng,
        radiusKm: w.maxDeliveryRadius,
      }));

      return res.json({
        storeName: process.env.STORE_NAME || "VyaparSetu",
        storeEmail: process.env.STORE_EMAIL || process.env.SELLER_EMAIL || "",
        supportPhone: process.env.SUPPORT_PHONE || "",
        warehouseLat: primary.lat ?? null,
        warehouseLng: primary.lng ?? null,
        warehousePincode: primary.pincode ?? "",
        localRadiusKm: primary.maxDeliveryRadius ?? 0,
        hubs,
        routeCapacityMin: Number(process.env.ROUTE_CAPACITY_MIN || 20),
        routeCapacityMax: Number(process.env.ROUTE_CAPACITY_MAX || 30),
        killswitchEnabled: false,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        freeDeliveryThreshold: DELIVERY_CONFIG?.FREE_DELIVERY_THRESHOLD,
      });
    } catch (error: any) {
      logger.error("[admin/settings] GET failed:", error?.message);
      return res.status(500).json({ message: "Failed to load settings" });
    }
  }
);

/**
 * PUT /api/admin/settings
 * Store-profile values currently have no persistent settings store. Refuse the write rather
 * than acknowledging data that is discarded; warehouse/hub/capacity remain environment-owned.
 */
router.put(
  "/settings",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  async (_req, res) => {
    return res.status(501).json({
      success: false,
      code: "ADMIN_SETTINGS_NOT_PERSISTED",
      message: "Store profile settings cannot be saved because persistent settings storage is not configured.",
    });
  }
);

// Mobile video upload alias: POST /api/admin/upload/video
router.post(
  "/upload/video",
  authenticateToken,
  requireRole(["admin"]),
  adminVideoUpload.single("video") as any,
  async (req: any, res: any) => {
    try {
      const file = req.file as Express.Multer.File;
      if (!file) return res.status(400).json({ message: "No video provided" });
      if (!isAcceptedProductVideoUpload(file)) {
        return res.status(422).json({ message: "Only video files up to 10 MB are accepted" });
      }

      const result = await new Promise<any>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "products/videos", resource_type: "video" },
          (err, result) => { if (err || !result) return reject(err); resolve(result); }
        );
        stream.end(file.buffer);
      });

      res.json({
        url: result.secure_url,
        publicId: result.public_id,
        thumbnail: cloudinary.url(result.public_id, { resource_type: "video", format: "jpg", transformation: [{ start_offset: "0" }] }),
        duration: result.duration || 0,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

// Admin routes
router.get("/stats", authenticateToken, requireRole(["admin"]), auditLog, getStats);
router.get("/socket-stats", authenticateToken, requireRole(["admin"]), (req, res) => {
  const io = (req.app as any).get("io");
  const rooms: Map<string, Set<string>> | undefined = io?.sockets?.adapter?.rooms;
  const socketIds = new Set<string>(io?.sockets?.sockets?.keys?.() ?? []);
  const connectedSocketsPerRoom: Record<string, number> = {};

  if (rooms && typeof rooms.entries === "function") {
    for (const [room, sockets] of rooms.entries()) {
      // Socket.IO also stores each socket's private ID as a room. Those are
      // implementation details; report only named application rooms.
      if (socketIds.has(room)) continue;
      connectedSocketsPerRoom[room] = sockets?.size ?? 0;
    }
  }

  return res.json({ ...socketMetrics, connectedSocketsPerRoom });
});
router.get("/dashboard", authenticateToken, requireRole(["admin"]), auditLog, getStats);
router.get("/analytics", authenticateToken, requireRole(["admin"]), auditLog, getStats); // Using getStats as analytics
router.get("/dashboard", authenticateToken, requireRole(["admin"]), getStats);
router.get("/analytics", authenticateToken, requireRole(["admin"]), getStats); // Using getStats as analytics
router.get(
  "/dashboard-stats",
  authenticateToken,
  requireRole(["admin"]),
  getDashboardStats
);
router.get(
  "/profile",
  authenticateToken,
  requireRole(["admin"]),
  getAdminProfile
);
router.get("/users", authenticateToken, requireRole(["admin"]), getUsers);
router.delete("/users/:id", authenticateToken, requireRole(["admin"]), auditLog, async (req, res) => {
  try {
    const { id } = req.params;

    const svc = new UserAccountService();
    const result = await svc.deleteAccount(String(id));

    res.json({
      message: "User deleted successfully",
      result,
    });
  } catch (error) {
    logger.error("Error deleting user:", error);
    res.status(500).json({ error: "Failed to delete user" });
  }
});
router.put(
  "/users/:id/make-delivery",
  authenticateToken,
  requireRole(["admin"]),
  makeDeliveryBoy
);
router.get(
  "/products",
  authenticateToken,
  requireRole(["admin"]),
  getAdminProducts
);
// Mobile-friendly: accepts JSON with pre-uploaded image URLs
router.post(
  "/products",
  authenticateToken,
  requireRole(["admin"]),
  async (req: any, res: any) => {
    try {
      const { Product } = require("../models/Product");
      const { images, video } = req.body;
      const validation = validateProductWrite({ ...req.body, status: req.body.status ?? "draft" }, "create");
      if ("errors" in validation) return res.status(400).json({ message: "Invalid product data", errors: validation.errors });

      // Build image docs from pre-uploaded URLs
      const imageDocs = Array.isArray(images) ? images.map((url: string) => ({
        publicId: url.split('/').pop()?.split('.')[0] || `img-${Date.now()}`,
        variants: { original: url, medium: url, small: url, thumb: url, micro: url },
      })) : [];

      const product = new Product({
        ...validation.values,
        pricePerUnit: validation.values.pricePerUnit ?? validation.values.price,
        tags: validation.values.tags ?? [],
        images: imageDocs,
        ...(video ? { video } : {}),
      });

      const saved = await product.save();
      await invalidateCache.products();

      // Emit real-time event
      try {
        const io = req.app.get("io");
        if (io) {
          const { ProductSocketEmitter } = require("../domains/products/services/productSocketEmitter");
          new ProductSocketEmitter(io).emitProductCreated(saved.toObject ? saved.toObject() : saved);
        }
      } catch (e) { /* non-blocking */ }

      return res.status(201).json({ success: true, product: saved, productId: saved._id, status: saved.status });
    } catch (err: any) {
      if (isProductSkuConflict(err)) return res.status(409).json({ message: "SKU already exists", field: "sku" });
      if (err?.name === "ValidationError") return res.status(400).json({ message: "Product validation failed" });
      return res.status(500).json({ message: err.message });
    }
  }
);
router.put(
  "/products/:id",
  authenticateToken,
  requireRole(["admin"]),
  updateCatalogProduct
);
router.patch(
  "/products/:id",
  authenticateToken,
  requireRole(["admin"]),
  async (req: any, res: any) => {
    try {
      const { Product } = require("../models/Product");
      const { images, video } = req.body;
      const validation = validateProductWrite(req.body || {}, "update");
      if ("errors" in validation) return res.status(400).json({ message: "Invalid product data", errors: validation.errors });
      const updateData: any = { ...validation.values };
      if (req.body.price !== undefined || req.body.pricePerUnit !== undefined) {
        const current = await Product.findOne({ _id: req.params.id, deletedAt: null }).select("price pricePerUnit").lean();
        if (!current) return res.status(404).json({ message: "Product not found" });
        const nextPrice = validation.values.price ?? current.price;
        const nextPricePerUnit = validation.values.pricePerUnit ?? current.pricePerUnit ?? nextPrice;
        if (!isValidProductPricePair(nextPrice, nextPricePerUnit)) {
          return res.status(400).json({ message: "Price per unit must be greater than zero and cannot exceed base price" });
        }
      }
      const hasStockUpdate = Object.prototype.hasOwnProperty.call(req.body, "stock");
      const stockUpdate = hasStockUpdate ? parseProductStock(req.body.stock) : undefined;
      if (hasStockUpdate && stockUpdate === undefined) {
        return res.status(400).json({ message: "Stock must be a finite, non-negative number" });
      }
      if (hasStockUpdate) updateData.stock = stockUpdate;
      if (video !== undefined) updateData.video = video;
      if (images !== undefined && !Array.isArray(images)) {
        return res.status(400).json({ message: "Images must be an array" });
      }
      if (Array.isArray(images)) {
        updateData.images = images.map((url: string) => ({
          publicId: url.split('/').pop()?.split('.')[0] || `img-${Date.now()}`,
          variants: { original: url, medium: url, small: url, thumb: url, micro: url },
        }));
      }
      const update: Record<string, unknown> = { $set: updateData };
      if (validation.unsetSku) update.$unset = { sku: "" };

      const updateResult = await updateProductWithStockGuard(
        Product,
        { _id: req.params.id, deletedAt: null },
        update,
        stockUpdate
      );
      if (updateResult.kind === "below-reserved") {
        return res.status(409).json({ message: "Stock cannot be lower than reserved stock" });
      }
      if (updateResult.kind === "not-found") return res.status(404).json({ message: "Product not found" });
      const product = updateResult.product;
      if (stockUpdate !== undefined) {
        const available = Math.max(0, Number(product.stock || 0) - Number(product.reservedStock || 0));
        try {
          await stockMonitorService.evaluateStockLevel(String(product._id), available);
        } catch (monitorError: any) {
          logger.warn("[AdminProductPatch] Low-stock monitoring failed (non-blocking)", {
            productId: String(product._id),
            error: monitorError?.message || String(monitorError),
          });
        }
      }
      await invalidateCache.product(String(req.params.id));
      await invalidateCache.products();

      // Emit real-time event
      try {
        const io = req.app.get("io");
        if (io) {
          const { ProductSocketEmitter } = require("../domains/products/services/productSocketEmitter");
          new ProductSocketEmitter(io).emitProductUpdated(product.toObject ? product.toObject() : product);
        }
      } catch (e) { /* non-blocking */ }

      res.json({ success: true, product });
    } catch (err: any) {
      if (isProductSkuConflict(err)) return res.status(409).json({ error: "SKU already exists", field: "sku" });
      if (err?.name === "ValidationError") return res.status(400).json({ error: "Product validation failed" });
      res.status(500).json({ error: "Failed to update product", message: err.message });
    }
  }
);
router.delete(
  "/products/:id",
  authenticateToken,
  requireRole(["admin"]),
  deleteCatalogProduct
);
// Publish product (mark as published)
router.post(
  "/products/:id/publish",
  authenticateToken,
  requireRole(["admin"]),
  async (req: any, res: any) => {
    try {
      const { Product } = require("../models/Product");
      const mongoose = require("mongoose");
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid product id" });
      const current = await Product.findOne({ _id: req.params.id, deletedAt: null });
      if (!current) return res.status(404).json({ message: "Product not found" });
      const previousSnapshot = versionService.extractSnapshot(current);
      current.status = "published";
      current.isActive = true;
      current.isSellable = true;
      try {
        await current.validate();
      } catch (validationError: any) {
        return res.status(400).json({ message: "Product cannot be published until required fields are valid" });
      }
      const product = await Product.findOneAndUpdate(
        { _id: req.params.id, deletedAt: null },
        { $set: { status: "published", isActive: true, isSellable: true } },
        { new: true, runValidators: true }
      );
      if (!product) return res.status(404).json({ message: "Product not found" });

      const publishedSnapshot = versionService.extractSnapshot(product);
      const changedFields = versionService.calculateDiff(previousSnapshot, publishedSnapshot);
      if (changedFields.length > 0 && req.user?._id) {
        await versionService.createVersion(
          String(product._id),
          publishedSnapshot,
          changedFields,
          "publish",
          String(req.user._id)
        );
      }

      // Emit real-time event
      try {
        const io = req.app.get("io");
        if (io) {
          const { ProductSocketEmitter } = require("../domains/products/services/productSocketEmitter");
          new ProductSocketEmitter(io).emitProductUpdated(product.toObject ? product.toObject() : product);
        }
      } catch (e) { /* non-blocking */ }

      await invalidateCache.product(String(req.params.id));
      await invalidateCache.products();
      res.json({ message: "Product published", product });
    } catch (e: any) {
      if (isProductSkuConflict(e)) return res.status(409).json({ message: "SKU already exists", field: "sku" });
      res.status(500).json({ message: e.message });
    }
  }
);
router.post(
  "/products/:id/deactivate",
  authenticateToken,
  requireRole(["admin"]),
  async (req: any, res: any) => {
    try {
      const { Product } = require("../models/Product");
      const mongoose = require("mongoose");
      if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid product id" });
      const product = await Product.findOneAndUpdate(
        { _id: req.params.id, deletedAt: null },
        { $set: { status: "draft", isActive: false, isSellable: false } },
        { new: true, runValidators: true }
      );
      if (!product) return res.status(404).json({ message: "Product not found" });
      await invalidateCache.product(String(req.params.id));
      await invalidateCache.products();
      try {
        const io = req.app.get("io");
        if (io) {
          const { ProductSocketEmitter } = require("../domains/products/services/productSocketEmitter");
          new ProductSocketEmitter(io).emitProductUpdated(product.toObject ? product.toObject() : product);
        }
      } catch { /* realtime notification is best effort */ }
      return res.json({ message: "Product deactivated", product });
    } catch (error: any) {
      return res.status(500).json({ message: "Failed to deactivate product" });
    }
  }
);
// Product version history, snapshots, diffs, and rollback.
router.get("/products/:id/versions", authenticateToken, requireRole(["admin"]), getVersionHistory);
router.get("/products/:id/versions/:version", authenticateToken, requireRole(["admin"]), getVersion);
router.get("/products/:id/versions/:v1/diff/:v2", authenticateToken, requireRole(["admin"]), getVersionDiff);
router.post("/products/:id/rollback/:version", authenticateToken, requireRole(["admin"]), rollbackProduct);

// Bulk product upload — POST /api/admin/products/bulk
router.post(
  "/products/bulk",
  authenticateToken,
  requireRole(["admin"]),
  async (req: any, res: any) => {
    try {
      const { products } = req.body;
      if (!Array.isArray(products) || products.length === 0) {
        return res.status(400).json({ message: "products array is required" });
      }
      if (products.length > 200) {
        return res.status(400).json({ message: "Maximum 200 products per upload" });
      }

      const { Product } = require("../models/Product");
      let created = 0;
      let failed = 0;
      const errors: string[] = [];

      for (const p of products) {
        try {
          if (!p.name || !p.price || !p.category) {
            failed++;
            errors.push(`Skipped: missing required fields for "${p.name || 'unknown'}"`);
            continue;
          }
          await Product.create({
            name: String(p.name).trim(),
            description: String(p.description || '').trim(),
            price: Number(p.price),
            mrp: p.mrp ? Number(p.mrp) : undefined,
            category: String(p.category).trim(),
            stock: Number(p.stock || 0),
            weight: p.weight ? Number(p.weight) : undefined,
            images: [],
            isActive: true,
          });
          created++;
        } catch (err: any) {
          failed++;
          errors.push(`Failed "${p.name}": ${err.message}`);
        }
      }

      res.json({ success: true, created, failed, errors: errors.slice(0, 10) });
    } catch (err: any) {
      res.status(500).json({ message: err.message || "Bulk upload failed" });
    }
  }
);

router.get(
  "/orders",
  authenticateToken,
  requireRole(["admin"]),
  getAdminOrders
);

router.get(
  "/orders/:orderId/attempt",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  getAdminOrderAttempt
);

router.get(
  "/orders/:orderId/cod-collection",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  getAdminCodCollection
);
// Note: Order status updates, accept/decline, and assignment are handled by other routes
// These routes are commented out as the functions don't exist in adminController
// router.patch("/orders/:orderId", authenticateToken, requireRole(["admin"]), updateOrderStatus);
// router.post("/orders/:orderId/accept", authenticateToken, requireRole(["admin"]), acceptOrder);
// router.post("/orders/:orderId/decline", authenticateToken, requireRole(["admin"]), declineOrder);

// Admin assignment endpoint - marks order as assigned to admin system
// Primarily used via ORDER_CREATED events, but available for manual assignment
router.post(
  "/orders/:orderId/assign-admin",
  authenticateToken,
  requireRole(["admin"]),
  assignOrderToAdminController
);

// Delivery partner assignment endpoint
router.patch(
  "/orders/:orderId/assign",
  authenticateToken,
  requireRole(["admin"]),
  assignDeliveryBoyToOrder
);
router.get(
  "/delivery-boys",
  authenticateToken,
  requireRole(["admin"]),
  getAdminDeliveryBoys
);

// GST Report - aggregated CGST, SGST, IGST totals for a date range
router.get(
  "/gst-report",
  authenticateToken,
  requireRole(["admin"]),
  getGstReportHandler
);
router.get(
  "/delivery-boys-list",
  authenticateToken,
  requireRole(["admin"]),
  getAdminDeliveryBoys // Using getAdminDeliveryBoys instead of getDeliveryBoysList
);
router.get(
  "/delivery-partners/available",
  authenticateToken,
  requireRole(["admin"]),
  getAdminDeliveryBoys // Reuse same controller for available delivery partners
);
router.put(
  "/delivery-boys/:id/approve",
  authenticateToken,
  requireRole(["admin"]),
  approveDeliveryBoy
);
router.put("/delivery-boys/:id/suspend", authenticateToken, requireRole(["admin"]), suspendDeliveryBoy);
// KYC review (verify/reject a delivery partner's submitted documents)
router.post(
  "/delivery-boys/:deliveryBoyId/kyc/review",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  reviewKyc
);

// Support request inbox (customer + delivery partner help requests)
router.get(
  "/support-requests",
  authenticateToken,
  requireRole(["admin"]),
  listSupportRequests
);
router.post(
  "/support-requests/:id/resolve",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  updateSupportRequest
);
router.post(
  "/support-requests/:id/replies",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  replyToSupportRequestAsAdmin
);
// router.post("/assign-deliveries", authenticateToken, requireRole(["admin"]), autoAssignDeliveries);
router.post(
  "/orders/purge",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  purgeOrders
);

router.get(
  "/orders/export",
  authenticateToken,
  requireRole(["admin"]),
  exportOrders
);

// CVRP Route Assignment
router.post(
  "/routes/compute",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  computeRoutes
);

router.post(
  "/routes/assign",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  assignComputedCluster
);

router.get(
  "/routes/overview",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  getRouteOverview
);

router.get(
  "/routes",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  listRoutes
);

router.get(
  "/routes/recent",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  listRecentAssignedRoutes
);

router.post(
  "/routes/:routeId/assign",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  assignRoute
);

router.get(
  "/routes/:routeId/status",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  getRouteStatus
);

router.get(
  "/routes/:routeId/detail",
  authenticateToken,
  requireRole(["admin"]),
  auditLog,
  getRouteDetail
);

router.post(
  "/orders/:id/confirm",
  authenticateToken,
  requireRole(["admin"]),
  async (req, res, next) => {
    try {
      const actorId = String((req as any).user?._id || "");
      const { id } = req.params;
      const order = await orderStateService.transition({
        orderId: id,
        toStatus: OrderStatus.CONFIRMED,
        actorRole: "ADMIN",
        actorId,
      });
      res.json({ success: true, order });
    } catch (error) {
      next(error as any);
    }
  }
);

router.post(
  "/orders/:id/pack",
  authenticateToken,
  requireRole(["admin"]),
  async (req, res, next) => {
    try {
      const actorId = String((req as any).user?._id || "");
      const { id } = req.params;
      const order = await orderStateService.transition({
        orderId: id,
        toStatus: OrderStatus.PACKED,
        actorRole: "ADMIN",
        actorId,
      });
      res.json({ success: true, order });
    } catch (error) {
      next(error as any);
    }
  }
);

router.post(
  "/orders/:id/return",
  authenticateToken,
  requireRole(["admin"]),
  async (req, res, next) => {
    try {
      const actorId = String((req as any).user?._id || "");
      const { id } = req.params;
      const { returnReason } = (req as any).body || {};
      const order = await orderStateService.transition({
        orderId: id,
        toStatus: OrderStatus.RETURNED,
        actorRole: "ADMIN",
        actorId,
        meta: {
          returnReason,
        },
      });
      res.json({ success: true, order });
    } catch (error) {
      next(error as any);
    }
  }
);

// Notification Analytics Dashboard
router.get(
  "/notifications/analytics",
  authenticateToken,
  requireRole(["admin"]),
  getNotificationAnalytics
);


export default router;

