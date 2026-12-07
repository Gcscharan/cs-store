import { logger } from '../utils/logger';
import { Request, Response } from "express";
import mongoose from "mongoose";
import crypto from "crypto";
import { Order } from "../models/Order";
import { User, IUser } from "../models/User";
import { Product } from "../models/Product";
import { DeliveryBoy } from "../models/DeliveryBoy";
import { Route as PersistedRoute } from "../models/Route";
import { liveLocationStore } from "../services/liveLocationStore";
import { invalidateCache } from "../middleware/cache";
import { orderStateService } from "../domains/orders/services/orderStateService";
import { OrderStatus } from "../domains/orders/enums/OrderStatus";
import {
  cvrpRouteAssignmentService,
  OrderInput,
  VehicleInput,
  PREVIEW_CAPACITY,
  PREVIEW_MAX_DISTANCE_KM,
  PREVIEW_CLUSTER_DRIVING_DISTANCE_KM,
} from "../services/cvrpRouteAssignmentService";
import { GoogleRoutesUnavailableError } from "../utils/distanceCalculator";
import { getGstReport } from "../domains/finance/services/gstReportService";
import { v2 as cloudinary } from "cloudinary";
import { parseProductStock, updateProductWithStockGuard } from "../domains/catalog/services/productStockUpdate";
import { escapeRegex } from "../utils/regex";
import { IdentityRepository } from "../postgres/identityRepository";
import { resolveAnalyticsDateRange } from "../domains/analytics/analyticsDateRange";

export const getStats = async (req: Request, res: Response) => {
  try {
    const { period = "month", from, to } = req.query;
    const now = new Date();
    const range = resolveAnalyticsDateRange(period, from, to, now);
    if (!range.ok) {
      return res.status(400).json({ error: "Invalid analytics date range" });
    }
    const { period: resolvedPeriod, startDate, endDate } = range.value;

    const dateMatch = { createdAt: { $gte: startDate, $lte: endDate } };
    const paidMatch = { ...dateMatch, paymentStatus: "PAID" };

    // Run all aggregations in parallel for performance
    const [
      salesData,
      monthlySales,
      ordersByStatus,
      paymentStatusBreakdown,
      deliveryStats,
      driverPerformance,
      userStats,
      totalProducts,
      topProducts,
      recentOrders,
    ] = await Promise.all([
      // Sales analytics with more detailed breakdown
      Order.aggregate([
        { $match: paidMatch },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" },
            },
            totalSales: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
            averageOrderValue: { $avg: "$totalAmount" },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Monthly sales data
      Order.aggregate([
        { $match: paidMatch },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: "UTC" },
            },
            totalSales: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Orders by status with detailed breakdown
      Order.aggregate([
        { $match: dateMatch },
        {
          $group: {
            _id: "$orderStatus",
            count: { $sum: 1 },
            totalValue: { $sum: "$totalAmount" },
          },
        },
      ]),

      // Payment status breakdown
      Order.aggregate([
        { $match: dateMatch },
        {
          $group: {
            _id: "$paymentStatus",
            count: { $sum: 1 },
            totalValue: { $sum: "$totalAmount" },
          },
        },
      ]),

      // Delivery analytics with performance metrics
      DeliveryBoy.aggregate([
        {
          $group: {
            _id: null,
            totalDrivers: { $sum: 1 },
            activeDrivers: {
              $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
            },
            availableDrivers: {
              $sum: { $cond: [{ $eq: ["$availability", "available"] }, 1, 0] },
            },
            busyDrivers: {
              $sum: { $cond: [{ $eq: ["$availability", "busy"] }, 1, 0] },
            },
            totalEarnings: { $sum: "$earnings" },
            totalCompletedOrders: { $sum: "$completedOrdersCount" },
            averageEarnings: { $avg: "$earnings" },
          },
        },
      ]),

      // Driver performance metrics
      DeliveryBoy.find({ isActive: true })
        .select(
          "name phone vehicleType availability earnings completedOrdersCount"
        )
        .sort({ completedOrdersCount: -1 })
        .limit(10)
        .lean(),

      // User stats with role breakdown
      User.aggregate([
        {
          $group: {
            _id: "$role",
            count: { $sum: 1 },
          },
        },
      ]),

      // Use the same sellability contract as the customer catalog. This is a
      // catalog count, not the number of products appearing in the top-10 list.
      Product.countDocuments({
        deletedAt: null,
        isSellable: { $ne: false },
        isActive: { $ne: false },
        status: { $ne: "draft" },
      }),

      // Top products by sales
      Order.aggregate([
        { $match: paidMatch },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            name: { $first: "$items.name" },
            totalQuantity: { $sum: "$items.qty" },
            totalRevenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
          },
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: 10 },
      ]),

      // Recent orders for dashboard
      Order.find(dateMatch)
        .select("orderStatus paymentStatus totalAmount createdAt userId deliveryBoyId")
        .populate("userId", "name phone")
        .populate("deliveryBoyId", "name phone")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const totalRevenue = salesData.reduce((sum: number, row: any) => sum + Number(row.totalSales || 0), 0);
    const paidOrderCount = salesData.reduce((sum: number, row: any) => sum + Number(row.orderCount || 0), 0);
    const totalOrders = ordersByStatus.reduce((sum: number, row: any) => sum + Number(row.count || 0), 0);
    const totalUsers = userStats.reduce((sum: number, row: any) => sum + Number(row.count || 0), 0);
    const deliveredOrders = ordersByStatus.reduce((sum: number, row: any) =>
      sum + (String(row._id || "").toUpperCase() === "DELIVERED" ? Number(row.count || 0) : 0), 0);
    const normalizedRecentOrders = recentOrders.map((order: any) => ({
      ...order,
      id: String(order._id),
      customerName: order.userId?.name || order.userId?.phone || "Unknown",
    }));
    const normalizedTopProducts = topProducts.map((product: any) => ({
      ...product,
      name: product.name || "Unknown",
      sales: Number(product.totalQuantity || 0),
      revenue: Number(product.totalRevenue || 0),
    }));

    res.json({
      salesData,
      monthlySales,
      ordersByStatus,
      paymentStatusBreakdown,
      deliveryStats: deliveryStats[0] || {},
      driverPerformance,
      userStats,
      topProducts: normalizedTopProducts,
      recentOrders: normalizedRecentOrders,
      // Additive client aliases derived from the aggregates above. `totalRevenue`
      // and AOV intentionally retain the existing PAID-order definition.
      totalRevenue,
      totalOrders,
      totalUsers,
      totalProducts,
      avgOrderValue: paidOrderCount > 0 ? totalRevenue / paidOrderCount : 0,
      deliveredOrders,
      monthlyRevenue: monthlySales.map((row: any) => ({
        month: row._id,
        revenue: Number(row.totalSales || 0),
        orders: Number(row.orderCount || 0),
      })),
      period: resolvedPeriod,
      startDate,
      endDate,
    });
  } catch (error) {
    logger.error("Admin stats error:", error);
    res.status(500).json({ error: "Failed to fetch stats" });
    return;
  }
};

export const listRoutes = async (req: Request, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(200, Number((req.query as any).limit || 50)));
    const routes = await PersistedRoute.find({})
      .sort({ computedAt: -1 })
      .limit(limit)
      .lean();

    res.json({
      success: true,
      routes: routes.map((r: any) => ({
        routeId: r.routeId,
        vehicleType: r.vehicleType,
        totalDistanceKm: r.totalDistanceKm,
        estimatedTimeMin: r.estimatedTimeMin,
        status: r.status,
        deliveryBoyId: r.deliveryBoyId ? String(r.deliveryBoyId) : null,
        orderIds: Array.isArray(r.orderIds) ? r.orderIds.map((id: any) => String(id)) : [],
        routePath: Array.isArray(r.routePath) ? r.routePath.map((id: any) => String(id)) : [],
        totalOrders: Array.isArray(r.orderIds) ? r.orderIds.length : 0,
        deliveredCount: Number(r.deliveredCount || 0),
        failedCount: Number(r.failedCount || 0),
        computedAt: r.computedAt,
        assignedAt: r.assignedAt || null,
        startedAt: r.startedAt || null,
        completedAt: r.completedAt || null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to list routes", message: error?.message || "Unknown error" });
  }
};

export const assignRoute = async (req: Request, res: Response) => {
  try {
    const routeId = String((req.params as any).routeId || "").trim();
    const deliveryBoyId = String((req.body as any)?.deliveryBoyId || "").trim();
    if (!routeId) {
      return res.status(400).json({ error: "routeId is required" });
    }
    if (!deliveryBoyId) {
      return res.status(400).json({ error: "deliveryBoyId is required" });
    }

    const route = await PersistedRoute.findOne({ routeId });
    if (!route) {
      return res.status(404).json({ error: "Route not found" });
    }

    if (String(route.status) !== "CREATED" || route.deliveryBoyId) {
      return res.status(409).json({ error: "Route already assigned or locked" });
    }

    const deliveryBoy = await DeliveryBoy.findById(deliveryBoyId).select("_id userId vehicleType isActive");
    if (!deliveryBoy) {
      return res.status(404).json({ error: "Delivery boy not found" });
    }

    // Admin has full control - can assign to any delivery partner
    // Just log the details for tracking
    const vt = String((deliveryBoy as any).vehicleType || "UNKNOWN");
    const isActive = (deliveryBoy as any).isActive;
    
    logger.info(`Admin assigning route: deliveryBoyId=${deliveryBoyId}, vehicleType=${vt}, isActive=${isActive}`);

    const existingActive = await PersistedRoute.findOne({
      deliveryBoyId: (deliveryBoy as any)._id,
      status: { $in: ["ASSIGNED", "IN_PROGRESS"] },
    }).select("routeId status");

    if (existingActive) {
      return res.status(409).json({
        error: "Delivery boy already has an active route",
        message: `Delivery boy already has active route ${String((existingActive as any).routeId)} (${String((existingActive as any).status)})`,
      });
    }

    const now = new Date();

    route.deliveryBoyId = (deliveryBoy as any)._id;
    route.status = "ASSIGNED";
    (route as any).assignedAt = now;
    await route.save();

    const dpUserId = (deliveryBoy as any).userId ? new mongoose.Types.ObjectId(String((deliveryBoy as any).userId)) : null;

    // Transition each order status via orderStateService (required by Order model)
    const orderIds = (route as any).orderIds || [];
    const actorId = String((req as any).user?._id || "");
    for (const orderId of orderIds) {
      await orderStateService.transition({
        orderId: String(orderId),
        toStatus: OrderStatus.ASSIGNED,
        actorRole: "ADMIN",
        actorId,
        meta: {
          deliveryPartnerName: String((deliveryBoy as any).name || "") || undefined,
        },
      });

      // Update delivery fields separately (not orderStatus)
      await Order.updateOne(
        { _id: orderId },
        {
          $set: {
            deliveryBoyId: (deliveryBoy as any)._id,
            deliveryPartnerId: dpUserId,
            deliveryStatus: "in_transit",
            outForDeliveryAt: now,
          },
        }
      );
    }

    res.json({
      success: true,
      route: {
        routeId: route.routeId,
        status: route.status,
        deliveryBoyId: String((deliveryBoy as any)._id),
        totalOrders: (route as any).orderIds?.length || 0,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to assign route", message: error?.message || "Unknown error" });
  }
};

export const getRouteStatus = async (req: Request, res: Response) => {
  try {
    const routeId = String((req.params as any).routeId || "").trim();
    if (!routeId) {
      return res.status(400).json({ error: "routeId is required" });
    }

    const route = await PersistedRoute.findOne({ routeId }).lean();
    if (!route) {
      return res.status(404).json({ error: "Route not found" });
    }

    const totalOrders = Array.isArray((route as any).orderIds) ? (route as any).orderIds.length : 0;
    const deliveredCount = Number((route as any).deliveredCount || 0);
    const failedCount = Number((route as any).failedCount || 0);
    const pendingCount = Math.max(0, totalOrders - deliveredCount - failedCount);

    const start = (route as any).startedAt || (route as any).assignedAt || (route as any).computedAt;
    const elapsedMs = start ? Date.now() - new Date(start).getTime() : 0;
    const elapsedTimeMin = Math.max(0, Math.round(elapsedMs / 60000));
    const estimatedTimeMin = Number((route as any).estimatedTimeMin || 0);
    const delay = estimatedTimeMin > 0 ? elapsedTimeMin > estimatedTimeMin : false;

    res.json({
      success: true,
      routeId: (route as any).routeId,
      status: (route as any).status,
      deliveredCount,
      failedCount,
      pendingCount,
      elapsedTimeMin,
      estimatedTimeMin,
      delay,
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to get route status", message: error?.message || "Unknown error" });
  }
};

export const listRecentAssignedRoutes = async (req: Request, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(200, Number((req.query as any).limit || 50)));
    const routes = await PersistedRoute.find({ assignedAt: { $exists: true, $ne: null } })
      .sort({ assignedAt: -1 })
      .limit(limit)
      .populate("deliveryBoyId", "name phone currentLocation")
      .lean();

    res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      routes: routes.map((r: any) => {
        const total = Array.isArray(r.orderIds) ? r.orderIds.length : 0;
        const delivered = Number(r.deliveredCount || 0);
        const failed = Number(r.failedCount || 0);
        const pending = Math.max(0, total - delivered - failed);
        const completed = delivered + failed;
        const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

        const db = r.deliveryBoyId && typeof r.deliveryBoyId === "object" ? r.deliveryBoyId : null;
        return {
          routeId: r.routeId,
          status: r.status,
          assignedAt: r.assignedAt || null,
          updatedAt: r.updatedAt || null,
          deliveryBoy: db
            ? {
                id: String(db._id),
                name: String(db.name || ""),
                phone: String(db.phone || ""),
              }
            : null,
          counts: {
            total,
            delivered,
            failed,
            pending,
            completed,
          },
          progressPct,
        };
      }),
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to list recent assigned routes", message: error?.message || "Unknown error" });
  }
};

function normalizeOrderStatusForOpsDashboard(raw: any): string {
  const upper = String(raw || "").trim().toUpperCase();
  if (!upper) return "";
  if (upper === "OUT_FOR_DELIVERY") return "IN_TRANSIT";
  if (upper === "PENDING" || upper === "PENDING_PAYMENT") return "CREATED";
  return upper;
}

function validateLatLng(latRaw: any, lngRaw: any): { lat: number | null; lng: number | null; invalid: boolean } {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  const ok =
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0);
  return ok ? { lat, lng, invalid: false } : { lat: null, lng: null, invalid: true };
}

export const getRouteDetail = async (req: Request, res: Response) => {
  try {
    const routeId = String((req.params as any).routeId || "").trim();
    if (!routeId) {
      return res.status(400).json({ error: "routeId is required" });
    }

    const route = await PersistedRoute.findOne({ routeId })
      .populate("deliveryBoyId", "name phone")
      .lean();
    if (!route) {
      return res.status(404).json({ error: "Route not found" });
    }

    const orderedIds = (Array.isArray((route as any).routePath) ? (route as any).routePath : [])
      .filter((x: any) => String(x || "").toUpperCase() !== "WAREHOUSE")
      .map((x: any) => String(x));
    const sequenceById = new Map<string, number>();
    orderedIds.forEach((id: string, idx: number) => sequenceById.set(String(id), idx + 1));

    const orderIds = Array.isArray((route as any).orderIds) ? (route as any).orderIds : [];
    const orderDocs = await Order.find({ _id: { $in: orderIds } })
      .select("_id orderStatus deliveredAt address.lat address.lng")
      .lean();

    const byId = new Map<string, any>();
    for (const o of orderDocs as any[]) {
      byId.set(String((o as any)._id), o);
    }

    type MappedOrder = {
      orderId: string;
      sequence: number | null;
      status: string;
      deliveredAt: string | null;
      invalidLocation: boolean;
      _lat: number | null;
      _lng: number | null;
    };

    const mappedOrders: MappedOrder[] = orderedIds.map((id: string) => {
      const o = byId.get(id);
      const status = normalizeOrderStatusForOpsDashboard(o ? (o as any).orderStatus : "");
      const { lat, lng, invalid } = validateLatLng(o?.address?.lat, o?.address?.lng);
      return {
        orderId: id,
        sequence: sequenceById.get(id) || null,
        status: status || "UNKNOWN",
        deliveredAt: o?.deliveredAt ? new Date(o.deliveredAt).toISOString() : null,
        invalidLocation: invalid,
        _lat: lat,
        _lng: lng,
      };
    });

    const sortedOrders = mappedOrders.slice().sort((a: MappedOrder, b: MappedOrder) => {
      const as = typeof a.sequence === "number" ? a.sequence : Number.POSITIVE_INFINITY;
      const bs = typeof b.sequence === "number" ? b.sequence : Number.POSITIVE_INFINITY;
      return as - bs;
    });

    const orders = sortedOrders.map(({ _lat, _lng, ...rest }: MappedOrder) => rest);

    const checkpoints = sortedOrders
      .filter((o: MappedOrder) => typeof o._lat === "number" && typeof o._lng === "number" && Number.isFinite(o._lat) && Number.isFinite(o._lng))
      .map((o: MappedOrder) => ({
        orderId: o.orderId,
        sequence: o.sequence,
        lat: o._lat as number,
        lng: o._lng as number,
        status: o.status,
      }));

    const total = orderedIds.length;
    const delivered = Number((route as any).deliveredCount || 0);
    const failed = Number((route as any).failedCount || 0);
    const pending = Math.max(0, total - delivered - failed);
    const completed = delivered + failed;
    const progressPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    const warehouse = { lat: 17.094, lng: 80.598 };

    const db = (route as any).deliveryBoyId && typeof (route as any).deliveryBoyId === "object" ? (route as any).deliveryBoyId : null;

    const driverIdStr = db?._id ? String((db as any)._id) : "";
    const mem = driverIdStr ? await liveLocationStore.getAsync(driverIdStr) : null;

    // liveLocation is STRICTLY sourced from memory store (single source of truth)
    // and only when it matches this route.
    const useMemForLiveLocation = Boolean(mem && String(mem.routeId || "") === String(routeId));
    const liveLocationLastUpdatedAtMs = useMemForLiveLocation
      ? Number(mem?.receivedAt || Date.now())
      : null;
    const liveLocationIsStale = typeof liveLocationLastUpdatedAtMs === "number" && Number.isFinite(liveLocationLastUpdatedAtMs)
      ? Date.now() - liveLocationLastUpdatedAtMs > 20_000
      : true;

    res.json({
      success: true,
      generatedAt: new Date().toISOString(),
      liveLocation:
        useMemForLiveLocation && mem && Number.isFinite(Number(mem?.lat)) && Number.isFinite(Number(mem?.lng))
          ? {
              driverId: driverIdStr,
              routeId: mem?.routeId ? String(mem.routeId) : null,
              lat: Number(mem?.lat),
              lng: Number(mem?.lng),
              lastUpdatedAt: typeof liveLocationLastUpdatedAtMs === "number" && Number.isFinite(liveLocationLastUpdatedAtMs)
                ? new Date(liveLocationLastUpdatedAtMs).toISOString()
                : null,
              stale: liveLocationIsStale,
            }
          : null,
      route: {
        routeId: (route as any).routeId,
        status: (route as any).status,
        computedAt: (route as any).computedAt || null,
        assignedAt: (route as any).assignedAt || null,
        startedAt: (route as any).startedAt || null,
        completedAt: (route as any).completedAt || null,
        updatedAt: (route as any).updatedAt || null,
        deliveryBoyId: driverIdStr || null,
        deliveryBoy: db
          ? {
              id: String((db as any)._id),
              name: String((db as any).name || ""),
              phone: String((db as any).phone || ""),
            }
          : null,
        counts: {
          total,
          delivered,
          failed,
          pending,
          completed,
        },
        progressPct,
        warehouse,
        // Outlier fields
        isOutlierRoute: (route as any).isOutlierRoute || false,
        outlierReason: (route as any).outlierReason || null,
      },
      orders,
      checkpoints,
    });
  } catch (error: any) {
    res.status(500).json({ error: "Failed to get route detail", message: error?.message || "Unknown error" });
  }
};

export const getAdminProfile = async (req: Request, res: Response) => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Return only essential admin profile information
    const adminProfile = {
      name: adminUser.name || "Unknown",
      email: adminUser.email || "Unknown",
      phone: adminUser.phone || "Unknown",
      role: adminUser.role || "admin",
    };

    return res.json(adminProfile);
  } catch (error) {
    logger.error("Admin profile error:", error);
    return res.status(500).json({ error: "Failed to fetch admin profile" });
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Pagination
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // Filters are allowlisted and search is a bounded literal match. The admin
    // page uses this endpoint for server-side pagination, so searching only the
    // currently loaded page would silently hide older customers.
    const roleFilter = typeof req.query.role === "string" ? req.query.role : undefined;
    const statusFilter = typeof req.query.status === "string" ? req.query.status : undefined;
    if (req.query.role !== undefined && (!roleFilter || !["customer", "admin", "delivery"].includes(roleFilter))) {
      return res.status(400).json({ error: "Invalid role filter" });
    }
    if (req.query.status !== undefined && (!statusFilter || !["pending", "active", "suspended"].includes(statusFilter))) {
      return res.status(400).json({ error: "Invalid status filter" });
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (req.query.search !== undefined && typeof req.query.search !== "string") {
      return res.status(400).json({ error: "Invalid search filter" });
    }
    if (search.length > 100) {
      return res.status(400).json({ error: "Search must be 100 characters or fewer" });
    }

    const query: any = {};
    if (roleFilter) query.role = roleFilter;
    if (statusFilter) query.status = statusFilter;
    if (search) {
      const literalSearch = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { name: literalSearch },
        { email: literalSearch },
        { phone: literalSearch },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("name email phone role createdAt status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    return res.json({
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error("Admin users error:", error);
    return res.status(500).json({ error: "Failed to fetch users" });
  }
};

export const getAdminProducts = async (req: Request, res: Response) => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Pagination
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // Category filter
    const categoryFilter = req.query.category;
    const query: any = { deletedAt: null };
    if (categoryFilter) query.category = categoryFilter;

    const [products, total] = await Promise.all([
      Product.find(query)
        .select(
          "name price pricePerUnit mrp stock category weight images description status isActive isSellable sku tags createdAt updatedAt"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return res.json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error("Admin products error:", error);
    return res.status(500).json({ error: "Failed to fetch products" });
  }
};

export const getAdminOrders = async (req: Request, res: Response) => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Pagination
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // Status filter
    const statusFilter = req.query.status;
    const query: any = {};
    if (statusFilter) query.orderStatus = statusFilter;

    // Use .lean() and field projection for performance
    const [orders, total] = await Promise.all([
      Order.find(query)
        .select("orderStatus paymentStatus totalAmount createdAt userId deliveryBoyId items payment address orderNumber paymentMethod paymentReceivedAt")
        .populate("userId", "name email phone")
        .populate("deliveryBoyId", "name phone vehicleType")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
    ]);

    // Compute allowedActions dynamically based on orderStatus
    // (allowedActions is not stored on the Order model — it is derived at query time)
    const getAllowedActions = (status: string): string[] => {
      switch (String(status || "").toUpperCase()) {
        case "CREATED":
        case "PENDING_PAYMENT":
          return ["CONFIRM", "CANCEL"];
        case "CONFIRMED":
          return ["PACK", "CANCEL"];
        case "PACKED":
          return ["ASSIGN"];
        case "ASSIGNED":
          return ["UNASSIGN"];
        default:
          return [];
      }
    };

    const ordersWithActions = orders.map((order: any) => ({
      ...order,
      allowedActions: getAllowedActions(order.orderStatus),
    }));

    return res.json({
      orders: ordersWithActions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error("Admin orders error:", error);
    return res.status(500).json({ error: "Failed to fetch orders" });
  }
};

export const getAdminDeliveryBoys = async (req: Request, res: Response) => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Pagination
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // Status filter
    const statusFilter = req.query.status;
    const query: any = {};
    if (statusFilter === "active") query.isActive = true;
    else if (statusFilter === "inactive") query.isActive = false;

    // Use .lean() and limit fields for performance
    const [deliveryBoys, total] = await Promise.all([
      DeliveryBoy.find(query)
        .select("name phone vehicleType availability isActive earnings completedOrdersCount currentLoad lastAssignedAt currentLocation userId kyc")
        .populate("userId", "name email phone status deliveryProfile createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      DeliveryBoy.countDocuments(query),
    ]);

    // Batch fetch missing users by phone to avoid N+1
    const phonesWithoutUser = deliveryBoys
      .filter((db: any) => !db.userId)
      .map((db: any) => db.phone)
      .filter(Boolean);

    const additionalUsers = phonesWithoutUser.length
      ? await User.find({ phone: { $in: phonesWithoutUser }, role: "delivery" })
          .select("name email phone status deliveryProfile createdAt")
          .lean()
      : [];

    const userByPhone = new Map(additionalUsers.map((u: any) => [u.phone, u]));

    // Active load = in-progress orders on this partner (not stale currentLoad counter)
    const assigneeToBoyId = new Map<string, string>();
    const assigneeIds: mongoose.Types.ObjectId[] = [];
    for (const db of deliveryBoys as any[]) {
      const boyId = String(db._id);
      assigneeToBoyId.set(boyId, boyId);
      assigneeIds.push(db._id);
      if (db.userId) {
        const userId = db.userId._id ?? db.userId;
        assigneeToBoyId.set(String(userId), boyId);
        assigneeIds.push(userId);
      }
    }

    const activeLoadByBoyId = new Map<string, number>();
    if (assigneeIds.length > 0) {
      const activeOrders = await Order.find({
        $or: [
          { deliveryBoyId: { $in: assigneeIds } },
          { deliveryPartnerId: { $in: assigneeIds } },
        ],
        orderStatus: {
          $in: [
            "CONFIRMED",
            "PACKED",
            "ASSIGNED",
            "PICKED_UP",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "ARRIVED",
            "CANCELLED",
            "confirmed",
            "packed",
            "assigned",
            "picked_up",
            "in_transit",
            "out_for_delivery",
            "arrived",
            "cancelled",
          ],
        },
        deliveryStatus: { $ne: "unassigned" },
      })
        .select("deliveryBoyId deliveryPartnerId")
        .lean();

      for (const order of activeOrders as any[]) {
        const assignee = String(order.deliveryBoyId || order.deliveryPartnerId || "");
        const boyId = assigneeToBoyId.get(assignee);
        if (!boyId) continue;
        activeLoadByBoyId.set(boyId, (activeLoadByBoyId.get(boyId) || 0) + 1);
      }
    }

    const normalizedDeliveryBoys = deliveryBoys.map((deliveryBoy: any) => {
      const userDoc = deliveryBoy.userId || userByPhone.get(deliveryBoy.phone);

      return {
        user: userDoc
          ? {
              _id: userDoc._id,
              name: userDoc.name,
              email: userDoc.email,
              phone: userDoc.phone,
              status: userDoc.status,
              deliveryProfile: userDoc.deliveryProfile,
              createdAt: userDoc.createdAt,
            }
          : null,
        deliveryBoy: {
          _id: deliveryBoy._id,
          availability: deliveryBoy.availability,
          isActive: deliveryBoy.isActive,
          vehicleType: deliveryBoy.vehicleType,
          earnings: deliveryBoy.earnings,
          completedOrdersCount: deliveryBoy.completedOrdersCount,
          currentLoad: activeLoadByBoyId.get(String(deliveryBoy._id)) ?? 0,
          lastAssignedAt: deliveryBoy.lastAssignedAt,
          currentLocation: deliveryBoy.currentLocation,
          kyc: {
            status: deliveryBoy.kyc?.status || "NOT_STARTED",
            submittedAt: deliveryBoy.kyc?.submittedAt || null,
            reviewedAt: deliveryBoy.kyc?.reviewedAt || null,
            rejectionReason: deliveryBoy.kyc?.rejectionReason || "",
            documents: (deliveryBoy.kyc?.documents || []).map((d: any) => {
              // KYC docs are stored as Cloudinary "authenticated" assets, so the
              // raw secure_url is not viewable. Generate a signed delivery URL so
              // the admin review UI can render the documents. Fall back to the
              // stored url if signing fails (e.g. missing publicId).
              let signedUrl = d.url;
              try {
                if (d.publicId) {
                  signedUrl = cloudinary.url(d.publicId, {
                    type: "authenticated",
                    sign_url: true,
                    secure: true,
                    resource_type: "image",
                  });
                }
              } catch (e) {
                logger.warn("Failed to sign KYC document url", e);
              }
              return {
                docType: d.docType,
                url: signedUrl,
                uploadedAt: d.uploadedAt,
              };
            }),
          },
        },
      };
    });

    return res.json({
      deliveryBoys: normalizedDeliveryBoys.filter((b: any) => b.user),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logger.error("Admin delivery boys error:", error);
    return res.status(500).json({ error: "Failed to fetch delivery boys" });
  }
};

export const approveDeliveryBoy = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.role !== "delivery") {
      return res.status(400).json({ error: "User is not a delivery partner" });
    }

    const identityRepository = new IdentityRepository();
    const identity = await identityRepository.findById(String(user._id));
    if (!identity) {
      return res.status(503).json({
        error: "Delivery identity is unavailable in the authentication store",
        code: "DELIVERY_IDENTITY_UNAVAILABLE",
        retryable: true,
      });
    }
    if (identity.role !== "delivery") {
      return res.status(409).json({ error: "Authentication identity is not a delivery partner" });
    }

    const deliveryBoy =
      (await DeliveryBoy.findOne({ userId: user._id })) ||
      (user.phone ? await DeliveryBoy.findOne({ phone: user.phone }) : null);

    if (!deliveryBoy) {
      return res.status(404).json({ error: "DeliveryBoy profile not found" });
    }

    const previousDeliveryState = {
      isActive: deliveryBoy.isActive,
      availability: deliveryBoy.availability,
      userId: deliveryBoy.userId,
    };
    const previousMongoUserStatus = user.status;
    try {
      deliveryBoy.isActive = true;
      deliveryBoy.availability = "available";
      if (!deliveryBoy.userId) {
        deliveryBoy.userId = user._id;
      }
      await deliveryBoy.save();
      user.status = "active";
      await user.save();
    } catch (mongoError) {
      let rollbackFailed = false;
      try {
        user.status = previousMongoUserStatus;
        await user.save();
        deliveryBoy.isActive = previousDeliveryState.isActive;
        deliveryBoy.availability = previousDeliveryState.availability;
        deliveryBoy.userId = previousDeliveryState.userId;
        await deliveryBoy.save();
      } catch (rollbackError) {
        rollbackFailed = true;
        logger.error("Delivery approval Mongo compensation failed", {
          userId: String(user._id),
          error: rollbackError instanceof Error ? rollbackError.message : "unknown",
        });
      }
      logger.error("Delivery profile activation failed", {
        userId: String(user._id),
        error: mongoError instanceof Error ? mongoError.message : "unknown",
        rollbackFailed,
      });
      return res.status(503).json({
        error: rollbackFailed
          ? "Delivery profile activation is incomplete. Retry approval."
          : "Delivery profile storage is unavailable. Approval was not completed; retry it.",
        code: rollbackFailed ? "DELIVERY_APPROVAL_PARTIAL" : "DELIVERY_PROFILE_STORE_UNAVAILABLE",
        retryable: true,
      });
    }

    // Authentication middleware treats PostgreSQL as canonical. Reconcile it
    // after the Mongo profile exists; compensate the Mongo writes if PostgreSQL
    // is unavailable so the route reports a retryable failure, never false success.
    try {
      const activatedIdentity = await identityRepository.update(String(user._id), { status: "active" });
      if (!activatedIdentity) throw new Error("Delivery identity disappeared during approval");
    } catch (identityError) {
      let rollbackFailed = false;
      // IdentityRepository.update may have committed the UPDATE before a later
      // read failed. Restore the prior canonical status as part of compensation.
      try {
        await identityRepository.update(String(user._id), { status: identity.status });
      } catch (identityRollbackError) {
        rollbackFailed = true;
        logger.error("Canonical delivery identity rollback failed", {
          userId: String(user._id),
          error: identityRollbackError instanceof Error ? identityRollbackError.message : "unknown",
        });
      }
      try {
        user.status = previousMongoUserStatus;
        await user.save();
        deliveryBoy.isActive = previousDeliveryState.isActive;
        deliveryBoy.availability = previousDeliveryState.availability;
        deliveryBoy.userId = previousDeliveryState.userId;
        await deliveryBoy.save();
      } catch (rollbackError) {
        rollbackFailed = true;
        logger.error("Delivery approval compensation failed", {
          userId: String(user._id),
          error: rollbackError instanceof Error ? rollbackError.message : "unknown",
        });
      }
      logger.error("Canonical delivery identity activation failed", {
        userId: String(user._id),
        error: identityError instanceof Error ? identityError.message : "unknown",
        rollbackFailed,
      });
      return res.status(503).json({
        error: rollbackFailed
          ? "Delivery approval is incomplete across identity stores. Retry approval."
          : "Authentication service is unavailable. Delivery approval was not completed; retry it.",
        code: rollbackFailed ? "DELIVERY_APPROVAL_PARTIAL" : "IDENTITY_STORE_UNAVAILABLE",
        retryable: true,
      });
    }

    return res.json({
      success: true,
      message: "Delivery partner approved successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      deliveryBoy: {
        _id: deliveryBoy._id,
        isActive: deliveryBoy.isActive,
        availability: deliveryBoy.availability,
      },
    });
  } catch (error) {
    logger.error("Approve delivery boy error:", error);
    return res
      .status(500)
      .json({ error: "Failed to approve delivery partner" });
  }
};

export const suspendDeliveryBoy = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    const { id } = req.params;
    const { reason } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.role !== "delivery") {
      return res.status(400).json({ error: "User is not a delivery partner" });
    }

    user.status = "suspended";
    await user.save();

    const deliveryBoy =
      (await DeliveryBoy.findOne({ userId: user._id })) ||
      (user.phone ? await DeliveryBoy.findOne({ phone: user.phone }) : null);

    if (deliveryBoy) {
      deliveryBoy.isActive = false;
      deliveryBoy.availability = "offline";
      await deliveryBoy.save();
    }

    return res.json({
      success: true,
      message: "Delivery partner suspended successfully",
      reason: reason || "Suspended by admin",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
      deliveryBoy: deliveryBoy
        ? {
            _id: deliveryBoy._id,
            isActive: deliveryBoy.isActive,
            availability: deliveryBoy.availability,
          }
        : null,
    });
  } catch (error) {
    logger.error("Suspend delivery boy error:", error);
    return res
      .status(500)
      .json({ error: "Failed to suspend delivery partner" });
  }
};

export const exportOrders = async (req: Request, res: Response) => {
  try {
    const { from, to, format = "csv" } = req.query;
    if (format !== "csv" && format !== "labels") {
      return res.status(400).json({ error: "Unsupported export format" });
    }

    let dateRange: { startDate: Date; endDate: Date } | undefined;
    if (from !== undefined || to !== undefined) {
      const range = resolveAnalyticsDateRange("month", from, to);
      if (!range.ok) {
        return res.status(400).json({ error: "Invalid export date range" });
      }
      dateRange = range.value;
    }

    const query: Record<string, unknown> = {};
    if (dateRange) {
      query.createdAt = { $gte: dateRange.startDate, $lte: dateRange.endDate };
    }

    const cursor = Order.find(query)
      .populate("userId", "name phone")
      .populate("deliveryBoyId", "name phone")
      .sort({ createdAt: -1 })
      .cursor();

    const labelExport = format === "labels";
    const headers = labelExport
      ? ["Order #", "Customer", "Phone", "Delivery Address", "Items", "Amount", "Status", "Driver", "Date"]
      : ["Order ID", "Customer Name", "Customer Phone", "Delivery Boy", "Driver Phone", "Total Amount", "Order Status", "Payment Status", "Delivery Address", "Items", "Items Count", "Created At", "Updated At"];
    const csvCell = (value: unknown) => {
      const stringValue = value == null ? "" : String(value);
      return `"${stringValue.replace(/"/g, '""')}"`;
    };
    const writeCsvLine = async (values: unknown[]) => {
      if (!res.write(`${values.map(csvCell).join(",")}\r\n`)) {
        await new Promise<void>((resolve) => res.once("drain", resolve));
      }
    };

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    const filename = labelExport ? "order-labels" : "orders";
    res.setHeader("Content-Disposition", `attachment; filename="${filename}-${from || "all"}-${to || "all"}.csv"`);
    await writeCsvLine(headers);

    for await (const order of cursor) {
      const user = order.userId as any;
      const deliveryBoy = order.deliveryBoyId as any;
      const address = `${order.address.addressLine}, ${order.address.city}, ${order.address.pincode}`;
      if (labelExport) {
        await writeCsvLine([
          order._id.toString().slice(-6), user?.name || "N/A", user?.phone || "N/A", address,
          order.items.map((item) => `${item.name} (Qty: ${item.qty})`).join(", "),
          order.totalAmount, order.orderStatus, deliveryBoy?.name || "Not Assigned", order.createdAt.toLocaleDateString(),
        ]);
      } else {
        await writeCsvLine([
          order._id, user?.name || "N/A", user?.phone || "N/A", deliveryBoy?.name || "Not Assigned",
          deliveryBoy?.phone || "N/A", order.totalAmount, order.orderStatus, order.paymentStatus, address,
          order.items.map((item) => `${item.name} (₹${item.price} x ${item.qty})`).join("; "),
          order.items.length, order.createdAt.toISOString(), order.updatedAt.toISOString(),
        ]);
      }
    }
    res.end();
  } catch (error) {
    logger.error("Export error:", error);
    res.status(500).json({ error: "Failed to export orders" });
    return;
  }
};

// Simple dashboard stats for the admin dashboard
export const getDashboardStats = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Get basic counts — same filter as products listing for consistency
    const PRODUCT_BASE_FILTER = { deletedAt: null };
    const totalProducts = await Product.countDocuments(PRODUCT_BASE_FILTER);
    const totalUsers = await User.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalDeliveryBoys = await DeliveryBoy.countDocuments();

    // Get recent orders count (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentOrders = await Order.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    // Get total revenue (from paid orders)
    const totalRevenue = await Order.aggregate([
      { $match: { paymentStatus: "PAID" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } },
    ]);

    res.json({
      totalProducts,
      totalUsers,
      totalOrders,
      totalDeliveryBoys,
      recentOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
    });
    return;
  } catch (error) {
    logger.error("Dashboard stats error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard stats" });
    return;
  }
};

// Update product
export const updateProduct = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;
    const { name, description, price, pricePerUnit, category, stock, weight, image, images } =
      req.body;

    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Validate required fields
    if (!name || !description || !price || !category || stock === undefined) {
      return res.status(400).json({
        error: "Name, description, price, category, and stock are required",
      });
    }

    const stockUpdate = parseProductStock(stock);
    if (stockUpdate === undefined) {
      return res.status(400).json({ error: "Stock must be a finite, non-negative number" });
    }

    const parsedPrice = Number(price);
    const parsedPricePerUnit = pricePerUnit ? Number(pricePerUnit) : parsedPrice;

    if (parsedPricePerUnit > parsedPrice) {
      return res.status(400).json({ error: "Price per unit cannot exceed base price" });
    }

    // Prepare update data
    const updateData: any = {
      name,
      description,
      price: parsedPrice,
      pricePerUnit: parsedPricePerUnit,
      category,
      stock: stockUpdate,
      weight: weight ? Number(weight) : undefined,
      updatedAt: new Date(),
    };

    // Handle images - prioritize images array over single image
    if (images && Array.isArray(images)) {
      updateData.images = images;
    } else if (image) {
      updateData.images = [image];
    }

    // Find and update product
    const updateResult = await updateProductWithStockGuard(
      Product,
      { _id: id, deletedAt: null },
      updateData,
      stockUpdate
    );
    if (updateResult.kind === "below-reserved") {
      return res.status(409).json({ error: "Stock cannot be lower than reserved stock" });
    }
    if (updateResult.kind === "not-found") {
      return res.status(404).json({ error: "Product not found" });
    }
    const product = updateResult.product;

    await invalidateCache.product(String(id));

    res.json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    logger.error("Update product error:", error);
    res.status(500).json({ error: "Failed to update product" });
    return;
  }
};

// Delete product
export const deleteProduct = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;

    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Soft delete product
    const product = await Product.findOneAndUpdate(
      { _id: id, deletedAt: null, isSellable: { $ne: false } },
      { $set: { isSellable: false, isActive: false, deletedAt: new Date() } },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    await invalidateCache.product(String(id));

    res.json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    logger.error("Delete product error:", error);
    res.status(500).json({ error: "Failed to delete product" });
    return;
  }
};

// Make user a delivery boy
export const makeDeliveryBoy = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { id } = req.params;

    // Get admin user from authenticated request
    const adminUser = (req as any).user;

    if (!adminUser) {
      return res.status(401).json({ error: "User not authenticated" });
    }

    if (adminUser.role !== "admin") {
      return res
        .status(403)
        .json({ error: "Access denied. Admin role required." });
    }

    // Find the user to update
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Check if delivery boy record already exists
    const existingDeliveryBoy = await DeliveryBoy.findOne({
      phone: user.phone,
    });
    if (existingDeliveryBoy) {
      return res.status(400).json({ error: "User is already a delivery boy" });
    }

    // Update user role to delivery
    user.role = "delivery";
    user.status = "pending";
    await user.save();

    // Create delivery boy record
    const deliveryBoy = new DeliveryBoy({
      name: user.name,
      phone: user.phone,
      email: user.email,
      userId: user._id,
      vehicleType: "bike", // Default vehicle type
      currentLocation: {
        lat: 0,
        lng: 0,
        lastUpdatedAt: new Date(),
      },
      availability: "offline",
      isActive: false,
      earnings: 0,
      completedOrdersCount: 0,
      assignedOrders: [],
    });

    await deliveryBoy.save();

    res.json({
      success: true,
      message: "User promoted to Delivery Boy",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      deliveryBoy: {
        id: deliveryBoy._id,
        name: deliveryBoy.name,
        phone: deliveryBoy.phone,
        vehicleType: deliveryBoy.vehicleType,
      },
    });
  } catch (error) {
    logger.error("Make delivery boy error:", error);
    res.status(500).json({ error: "Failed to promote user to delivery boy" });
    return;
  }
};

/**
 * Compute optimized routes for pending orders using CVRP algorithm
 * POST /api/admin/routes/compute
 * 
 * Request body:
 * {
 *   orderIds?: string[],  // Optional: specific order IDs. If not provided, fetches all PACKED orders
 *   vehicle?: { type: string }  // Optional: defaults to AUTO
 * }
 * 
 * Returns optimized routes that can be assigned to delivery boys
 */
export const computeRoutes = async (req: Request, res: Response) => {
  try {
    const mode = String(((req.query as any)?.mode || "") as string).toLowerCase();
    const { orderIds, vehicle } = req.body;

    // Default vehicle type is AUTO
    const vehicleInput: VehicleInput = { ...(vehicle || { type: "AUTO" }) };

    const isPreview = mode === "preview";

    // This endpoint is intentionally read-only (preview-only). Do not add persistence here.
    if (!isPreview) {
      return res.status(400).json({
        error: "Route computation is preview-only. Use assignment endpoint to persist routes.",
      });
    }

    if (isPreview) {
      // Keep preview clusters small enough for a rider to complete as one route.
      (vehicleInput as any).capacity = PREVIEW_CAPACITY;
      (vehicleInput as any).maxDistanceKm = PREVIEW_MAX_DISTANCE_KM;
      (vehicleInput as any).clusterDrivingDistanceKm = PREVIEW_CLUSTER_DRIVING_DISTANCE_KM;
    }

    // Fetch orders - ALWAYS exclude already-assigned orders and orders in active routes
    let orders;
    
    // First, find all order IDs that are part of active routes (ASSIGNED, IN_PROGRESS only)
    // Note: CREATED routes are not yet assigned to a delivery boy, so their orders should still be available
    const activeRouteOrderIds = await PersistedRoute.find({
      status: { $in: ["ASSIGNED", "IN_PROGRESS"] },
    })
      .select("orderIds")
      .lean();
    
    const excludedOrderIds = new Set<string>();
    for (const route of activeRouteOrderIds) {
      for (const oid of route.orderIds || []) {
        excludedOrderIds.add(String(oid));
      }
    }
    logger.info("[DEBUG] computeRoutes: Active routes found:", { activeRouteOrderIds: activeRouteOrderIds.length, excludedOrderIds: Array.from(excludedOrderIds) });
    
    if (orderIds && Array.isArray(orderIds) && orderIds.length > 0) {
      // Fetch specific orders - exclude any that are in active routes
      const validOrderIds = orderIds.filter((id: string) => !excludedOrderIds.has(String(id)));
      
      orders = await Order.find({
        _id: { $in: validOrderIds },
        orderStatus: { $in: ["PACKED", "packed"] },
        $or: [
          { deliveryBoyId: { $exists: false } },
          { deliveryBoyId: null },
        ],
      }).lean();
    } else {
      // Match the assign endpoint's eligibility contract: preview only unassigned
      // orders that are not already part of an active route. Orders with a rider
      // attached cannot be assigned again, so showing them in preview is misleading.
      const baseQuery: any = {
        orderStatus: { $in: ["PACKED", "packed"] },
        $or: [
          { deliveryBoyId: { $exists: false } },
          { deliveryBoyId: null },
        ],
      };
      
      logger.info("[DEBUG] computeRoutes: Fetching orders with query:", JSON.stringify(baseQuery));
      orders = await Order.find(baseQuery).lean();
      logger.info("[DEBUG] computeRoutes: Found orders before route filter:", orders.length);
      if (orders.length > 0) {
        logger.info("[DEBUG] computeRoutes: Order IDs found:", orders.map((o: any) => String(o._id)));
        logger.info("[DEBUG] computeRoutes: Order details:", orders.map((o: any) => ({ id: String(o._id), status: o.orderStatus, deliveryBoyId: o.deliveryBoyId || null })));
      }
      
      // Filter out orders that are in active routes
      orders = orders.filter((order: any) => !excludedOrderIds.has(String(order._id)));
      logger.info("[DEBUG] computeRoutes: Orders after excluding active routes:", { ordersCount: orders.length, excludedIds: excludedOrderIds.size });
    }

    if (orders.length === 0) {
      return res.json({
        success: true,
        mode: isPreview ? "PREVIEW" : "COMMIT",
        clusters: [],
        unclusteredOrders: [],
        routes: [],
        vehicleType: (vehicleInput as any).type || "AUTO",
        clusterRules: {
          maxOrdersPerCluster: PREVIEW_CAPACITY,
          maxGoogleRouteDistanceKm: PREVIEW_MAX_DISTANCE_KM,
          maxCustomerDrivingDistanceKm: PREVIEW_CLUSTER_DRIVING_DISTANCE_KM,
        },
        metadata: {
          totalOrders: 0,
          clusteredOrders: 0,
          unclusteredOrders: 0,
          totalRoutes: 0,
          averageOrdersPerRoute: 0,
          computationTimeMs: 0,
        },
      });
    }

    // Transform orders to CVRP input format. Keep customers with missing or
    // invalid coordinates visible as unclustered instead of failing the whole
    // preview because of one bad address.
    const orderInputs: OrderInput[] = [];
    const unclusteredOrders: Array<{ orderId: string; reason: string }> = [];
    for (const order of orders as any[]) {
      const latRaw = order?.address?.lat;
      const lngRaw = order?.address?.lng;
      const isMissing =
        latRaw === null ||
        latRaw === undefined ||
        (typeof latRaw === "string" && latRaw.trim() === "") ||
        lngRaw === null ||
        lngRaw === undefined ||
        (typeof lngRaw === "string" && lngRaw.trim() === "");
      if (isMissing) {
        unclusteredOrders.push({
          orderId: String(order._id),
          reason: "Delivery address is missing GPS coordinates",
        });
        continue;
      }

      const lat = Number(latRaw);
      const lng = Number(lngRaw);
      const isInIndia = Number.isFinite(lat) && Number.isFinite(lng) &&
        lat >= 6 && lat <= 37 && lng >= 68 && lng <= 98 && !(lat === 0 && lng === 0);
      if (!isInIndia) {
        unclusteredOrders.push({
          orderId: String(order._id),
          reason: "Delivery address coordinates are invalid or outside India",
        });
        continue;
      }

      orderInputs.push({
        orderId: String(order._id),
        lat,
        lng,
        pincode: order.address.pincode,
        locality: order.address.city || order.address.admin_district,
      });
    }

    // Generate proximity-based customer clusters for the preview only.
    const result = await cvrpRouteAssignmentService.computeCustomerClusters(orderInputs, vehicleInput);
    for (const orderId of result.unroutableOrderIds || []) {
      unclusteredOrders.push({
        orderId,
        reason: "Google Maps could not find a driving route from the warehouse",
      });
    }

    const orderSummaryById = new Map<
      string,
      {
        orderId: string;
        lat: number | null;
        lng: number | null;
        locationStatus: "OK" | "MISSING" | "INVALID";
        locationSource: "ORDER_ADDRESS" | "PINCODE_FALLBACK" | "NONE";
        itemsQty: number;
        grossAmount: number;
        discountAmount: number;
        netAmount: number;
      }
    >();

    const isMissingCoordValue = (v: any): boolean => {
      return v === null || v === undefined || (typeof v === "string" && v.trim() === "");
    };

    const classifyLocation = (
      latRaw: any,
      lngRaw: any
    ): {
      lat: number | null;
      lng: number | null;
      locationStatus: "OK" | "MISSING" | "INVALID";
      locationSource: "ORDER_ADDRESS" | "PINCODE_FALLBACK" | "NONE";
    } => {
      if (isMissingCoordValue(latRaw) || isMissingCoordValue(lngRaw)) {
        return {
          lat: null,
          lng: null,
          locationStatus: "MISSING",
          locationSource: "NONE",
        };
      }

      const lat = Number(latRaw);
      const lng = Number(lngRaw);
      const inRange =
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= 6 &&
        lat <= 37 &&
        lng >= 68 &&
        lng <= 98;
      const isZeroZero = lat === 0 && lng === 0;

      if (!inRange || isZeroZero) {
        return {
          lat: null,
          lng: null,
          locationStatus: "INVALID",
          locationSource: "ORDER_ADDRESS",
        };
      }

      return {
        lat,
        lng,
        locationStatus: "OK",
        locationSource: "ORDER_ADDRESS",
      };
    };

    for (const o of orders as any[]) {
      const orderId = String(o._id);
      const items = Array.isArray(o.items) ? o.items : [];
      const latRaw = (o as any)?.address?.lat;
      const lngRaw = (o as any)?.address?.lng;
      const loc = classifyLocation(latRaw, lngRaw);
      const itemsQty = items.reduce((sum: number, it: any) => {
        const q =
          typeof it?.quantity === "number"
            ? it.quantity
            : typeof it?.qty === "number"
              ? it.qty
              : 0;
        return sum + (Number.isFinite(q) ? q : 0);
      }, 0);

      const grossAmount =
        typeof (o as any).grossAmount === "number"
          ? (o as any).grossAmount
          : typeof (o as any).totalAmount === "number"
            ? (o as any).totalAmount
            : typeof (o as any).subtotal === "number"
              ? (o as any).subtotal
              : typeof (o as any).grandTotal === "number"
                ? (o as any).grandTotal
                : 0;

      const discountAmount =
        typeof (o as any).discountAmount === "number"
          ? (o as any).discountAmount
          : typeof (o as any).discount === "number"
            ? (o as any).discount
            : 0;

      const netAmount = Math.max(
        0,
        (Number.isFinite(grossAmount) ? grossAmount : 0) -
          (Number.isFinite(discountAmount) ? discountAmount : 0)
      );

      orderSummaryById.set(orderId, {
        orderId,
        lat: loc.lat,
        lng: loc.lng,
        locationStatus: loc.locationStatus,
        locationSource: loc.locationSource,
        itemsQty,
        grossAmount: Number.isFinite(grossAmount) ? grossAmount : 0,
        discountAmount: Number.isFinite(discountAmount) ? discountAmount : 0,
        netAmount,
      });
    }

    return res.json({
      success: true,
      mode: "PREVIEW",
      clusters: (result.routes || []).map((r, idx) => ({
        tempClusterId: `TMP-${idx + 1}`,
        orderCount: r.orderCount,
        distanceKm: r.totalDistanceKm,
        estimatedTimeMin: r.estimatedTimeMin,
        distanceSource: r.distanceSource,
        isOutlierRoute: r.isOutlierRoute,
        outlierReason: r.outlierReason,
        orders: (r.orders || []).map((id) => {
          const orderId = String(id);
          return (
            orderSummaryById.get(orderId) || {
              orderId,
              lat: null,
              lng: null,
              locationStatus: "MISSING",
              locationSource: "NONE",
              itemsQty: 0,
              grossAmount: 0,
              discountAmount: 0,
              netAmount: 0,
            }
          );
        }),
        routePath: r.routePath,
      })),
      unclusteredOrders,
      vehicleType: result.vehicleType,
      clusterRules: {
        maxOrdersPerCluster: PREVIEW_CAPACITY,
        maxGoogleRouteDistanceKm: PREVIEW_MAX_DISTANCE_KM,
        maxCustomerDrivingDistanceKm: PREVIEW_CLUSTER_DRIVING_DISTANCE_KM,
      },
      metadata: {
        ...result.metadata,
        eligibleOrders: orders.length,
        clusteredOrders: (result.routes || []).reduce((sum, route) => sum + route.orderCount, 0),
        unclusteredOrders: unclusteredOrders.length,
      },
    });
  } catch (error: any) {
    logger.error("Route computation error:", error);
    res.status(error instanceof GoogleRoutesUnavailableError ? 503 : 400).json({
      error: error instanceof GoogleRoutesUnavailableError
        ? "Google Maps road routing is unavailable"
        : "Route computation failed",
      message: error.message || "Unknown error occurred",
    });
  }
};

export const assignComputedCluster = async (req: Request, res: Response) => {
  try {
    const deliveryBoyId = String((req.body as any)?.deliveryBoyId || "").trim();
    const orderIds = Array.isArray((req.body as any)?.orderIds)
      ? (req.body as any).orderIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    if (!deliveryBoyId) {
      return res.status(400).json({ error: "deliveryBoyId is required" });
    }
    if (!orderIds || orderIds.length === 0) {
      return res.status(400).json({ error: "orderIds is required" });
    }
    if (new Set(orderIds).size !== orderIds.length) {
      return res.status(400).json({ error: "orderIds must not contain duplicates" });
    }
    if (orderIds.length > PREVIEW_CAPACITY) {
      return res.status(400).json({
        error: `A customer cluster can contain at most ${PREVIEW_CAPACITY} orders`,
      });
    }

    const deliveryBoy = await DeliveryBoy.findById(deliveryBoyId).select(
      "_id userId vehicleType isActive availability"
    );
    if (!deliveryBoy) {
      return res.status(404).json({ error: "Delivery boy not found" });
    }

    // Admin has full control - can assign to any delivery partner
    // Just log the details for tracking
    const vt = String((deliveryBoy as any).vehicleType || "UNKNOWN");
    const isActive = (deliveryBoy as any).isActive;
    const availability = String((deliveryBoy as any).availability || "").toLowerCase();
    
    logger.info(`Admin assigning cluster: deliveryBoyId=${deliveryBoyId}, vehicleType=${vt}, isActive=${isActive}, availability=${availability}`);

    const existingActive = await PersistedRoute.findOne({
      deliveryBoyId: (deliveryBoy as any)._id,
      status: { $in: ["ASSIGNED", "IN_PROGRESS"] },
    }).select("routeId status");
    if (existingActive) {
      return res.status(409).json({
        error: "Delivery boy already has an active route",
        message: `Delivery boy already has active route ${String((existingActive as any).routeId)} (${String((existingActive as any).status)})`,
      });
    }

    const orders = await Order.find({ _id: { $in: orderIds } }).select(
      "_id orderStatus deliveryBoyId address"
    );

    if (orders.length !== orderIds.length) {
      return res.status(400).json({
        error: "Some orders not found",
        message: `Found ${orders.length}/${orderIds.length} orders`,
      });
    }

    const notPacked = orders.filter((o: any) => !["PACKED", "packed"].includes(String(o.orderStatus)));
    if (notPacked.length > 0) {
      return res.status(409).json({
        error: "Some orders are not PACKED",
        message: `Orders must be PACKED before assignment (bad count: ${notPacked.length})`,
      });
    }

    const alreadyAssigned = orders.filter((o: any) => !!o.deliveryBoyId);
    if (alreadyAssigned.length > 0) {
      return res.status(409).json({
        error: "Some orders are already assigned",
        message: `Orders must be unassigned before assignment (bad count: ${alreadyAssigned.length})`,
      });
    }

    const orderInputs: OrderInput[] = orders.map((order: any) => {
      const lat = Number(order.address?.lat);
      const lng = Number(order.address?.lng);
      if (
        !Number.isFinite(lat) || !Number.isFinite(lng) ||
        lat < 6 || lat > 37 || lng < 68 || lng > 98
      ) {
        throw new Error(`Order ${order._id} missing delivery address coordinates`);
      }
      return {
        orderId: String(order._id),
        lat,
        lng,
        pincode: order.address.pincode,
        locality: order.address.city || order.address.admin_district,
      };
    });

    const selectedCluster = await cvrpRouteAssignmentService.computeCustomerClusters(
      orderInputs,
      {
        type: "AUTO",
        capacity: PREVIEW_CAPACITY,
        maxDistanceKm: PREVIEW_MAX_DISTANCE_KM,
        clusterDrivingDistanceKm: PREVIEW_CLUSTER_DRIVING_DISTANCE_KM,
      }
    );
    if (
      selectedCluster.routes.length !== 1 ||
      selectedCluster.routes[0].orderCount !== orderInputs.length
    ) {
      return res.status(409).json({
        error: "Selected orders do not form one customer cluster",
        message: "Recompute the preview and assign a cluster that meets the nearby-customer rules.",
      });
    }

    // Recompute the selected customer cluster server-side. Never trust the
    // client-provided routePath to define the driver's stop order.
    const matching = selectedCluster.routes[0];

    const ordersJoined = (matching.orders || []).join(",");
    const digest = crypto.createHash("sha1").update(ordersJoined).digest("hex").slice(0, 12);
    const stableRouteId = `AUTO-${digest}`;

    const now = new Date();
    const dpUserId = (deliveryBoy as any).userId
      ? new mongoose.Types.ObjectId(String((deliveryBoy as any).userId))
      : null;

    const persisted = await PersistedRoute.create({
      routeId: stableRouteId,
      orderIds: (matching.orders || []).map((id) => new mongoose.Types.ObjectId(String(id))),
      routePath: matching.routePath,
      vehicleType: "AUTO",
      totalDistanceKm: Number(matching.totalDistanceKm) || 0,
      estimatedTimeMin: Number(matching.estimatedTimeMin) || 0,
      status: "ASSIGNED",
      deliveryBoyId: (deliveryBoy as any)._id,
      deliveredCount: 0,
      failedCount: 0,
      computedAt: now,
      assignedAt: now,
    } as any);

    // Transition each order status via orderStateService (required by Order model)
    const assignedOrderIds = (matching.orders || []).map((id) => String(id));
    const actorId = String((req as any).user?._id || "");
    for (const orderId of assignedOrderIds) {
      await orderStateService.transition({
        orderId: String(orderId),
        toStatus: OrderStatus.ASSIGNED,
        actorRole: "ADMIN",
        actorId,
        meta: {
          deliveryPartnerName: String((deliveryBoy as any).name || "") || undefined,
        },
      });

      // Update delivery fields separately (not orderStatus)
      await Order.updateOne(
        { _id: orderId },
        {
          $set: {
            deliveryBoyId: (deliveryBoy as any)._id,
            deliveryPartnerId: dpUserId,
            deliveryStatus: "in_transit",
            outForDeliveryAt: now,
          },
        }
      );
    }

    res.json({
      success: true,
      route: {
        routeId: persisted.routeId,
        status: persisted.status,
        deliveryBoyId: String((deliveryBoy as any)._id),
        totalOrders: (matching.orders || []).length,
      },
    });
  } catch (error: any) {
    res.status(error instanceof GoogleRoutesUnavailableError ? 503 : 500).json({
      error: error instanceof GoogleRoutesUnavailableError
        ? "Google Maps road routing is unavailable"
        : "Failed to assign route",
      message: error?.message || "Unknown error",
    });
  }
};

/**
 * Purge all orders and optionally persisted routes (admin-only, requires confirmation)
 * POST /api/admin/orders/purge
 *
 * Expected body:
 * {
 *   confirm: "DELETE_ALL_ORDERS",
 *   alsoDeleteRoutes?: boolean (default: true)
 * }
 */
export const purgeOrders = async (req: Request, res: Response) => {
  try {
    const { confirm, alsoDeleteRoutes = true } = req.body || {};

    if (confirm !== "DELETE_ALL_ORDERS") {
      return res.status(400).json({
        error: "Invalid confirmation",
        message: 'You must include { "confirm": "DELETE_ALL_ORDERS" } in the request body.',
      });
    }

    // Count before deletion
    const ordersCount = await Order.countDocuments();
    let routesCount = 0;
    if (alsoDeleteRoutes) {
      routesCount = await PersistedRoute.countDocuments();
    }

    // Delete orders
    const deleteOrdersResult = await Order.deleteMany({});
    const deletedOrders = deleteOrdersResult.deletedCount || 0;

    // Optionally delete persisted routes
    let deletedRoutes = 0;
    if (alsoDeleteRoutes) {
      const deleteRoutesResult = await PersistedRoute.deleteMany({});
      deletedRoutes = deleteRoutesResult.deletedCount || 0;
    }

    res.json({
      success: true,
      deletedOrders,
      deletedRoutes,
      beforeCounts: { orders: ordersCount, routes: routesCount },
      afterCounts: { orders: 0, routes: alsoDeleteRoutes ? 0 : routesCount },
    });
  } catch (error: any) {
    logger.error("Purge orders error:", error);
    res.status(500).json({
      error: "Failed to purge orders",
      message: error.message || "Unknown error occurred",
    });
  }
};

/**
 * Get GST Report
 * 
 * Returns aggregated GST totals (CGST, SGST, IGST) for a date range.
 * Only includes orders that are DELIVERED and PAID.
 * 
 * Query params:
 * - from: ISO date string (required)
 * - to: ISO date string (required)
 */
export const getGstReportHandler = async (req: Request, res: Response) => {
  try {
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({
        error: "Missing required query parameters",
        message: "Both 'from' and 'to' date parameters are required",
      });
    }

    const fromDate = new Date(from as string);
    const toDate = new Date(to as string);

    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      return res.status(400).json({
        error: "Invalid date format",
        message: "from and to must be valid ISO date strings",
      });
    }

    if (fromDate >= toDate) {
      return res.status(400).json({
        error: "Invalid date range",
        message: "'from' date must be before 'to' date",
      });
    }

    const report = await getGstReport({ from: fromDate, to: toDate });

    res.json(report);
  } catch (error: any) {
    logger.error("GST report error:", error);
    res.status(500).json({
      error: "Failed to generate GST report",
      message: error.message || "Unknown error occurred",
    });
  }
};

/**
 * Get Route Health Overview
 * 
 * Returns summary statistics about route health for admin dashboard.
 */
export const getRouteOverview = async (req: Request, res: Response) => {
  try {
    const AUTO_CAPACITY_MIN = parseInt(process.env.ROUTE_CAPACITY_MIN || '20');
    const AUTO_CAPACITY_MAX = parseInt(process.env.ROUTE_CAPACITY_MAX || '30');

    // Get all routes
    const routes = await PersistedRoute.find({}).lean();

    // Count by status
    const statusCounts = {
      CREATED: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
    };

    let underloadedRoutes = 0;
    let overloadedRoutes = 0;
    let cancelledOrdersInRoutes = 0;

    for (const route of routes) {
      const status = route.status as keyof typeof statusCounts;
      if (statusCounts[status] !== undefined) {
        statusCounts[status]++;
      }

      const orderCount = route.orderIds?.length || 0;

      // Check capacity
      if (orderCount < AUTO_CAPACITY_MIN) {
        underloadedRoutes++;
      } else if (orderCount > AUTO_CAPACITY_MAX) {
        overloadedRoutes++;
      }

      // Check for cancelled orders (failed count indicates cancellations)
      cancelledOrdersInRoutes += route.failedCount || 0;
    }

    // Count unassigned orders (PACKED without deliveryBoyId and not in any route)
    const allRouteOrderIds = new Set<string>();
    for (const route of routes) {
      if (route.status !== 'COMPLETED') {
        for (const oid of route.orderIds || []) {
          allRouteOrderIds.add(String(oid));
        }
      }
    }

    const unassignedOrders = await Order.countDocuments({
      orderStatus: { $in: ['PACKED', 'packed'] },
      $or: [
        { deliveryBoyId: { $exists: false } },
        { deliveryBoyId: null },
      ],
      _id: { $nin: Array.from(allRouteOrderIds).map(id => new mongoose.Types.ObjectId(id)) },
    });

    // Get last computed time
    const lastComputedRoute = await PersistedRoute.findOne({})
      .sort({ computedAt: -1 })
      .select('computedAt')
      .lean();

    const lastComputedAt = lastComputedRoute?.computedAt || null;

    // Get next scheduled recompute (from auto scheduler if available)
    let nextScheduledRecompute: Date | null = null;
    try {
      const { getNextScheduledRecompute } = await import('../services/routeAutoScheduler');
      nextScheduledRecompute = getNextScheduledRecompute();
    } catch {
      // Auto scheduler not available
    }

    const summary = {
      totalRoutes: routes.length,
      statusCounts,
      assignedRoutes: statusCounts.ASSIGNED + statusCounts.IN_PROGRESS,
      unassignedOrders,
      underloadedRoutes,
      overloadedRoutes,
      cancelledOrdersInRoutes,
      lastComputedAt,
      nextScheduledRecompute,
      capacityConfig: {
        min: AUTO_CAPACITY_MIN,
        max: AUTO_CAPACITY_MAX,
      },
    };

    // Hub-wise breakdown
    const hubStats: { hubId: string; hubName: string; totalOrders: number; totalRoutes: number; assignedRoutes: number; pendingOrders: number }[] = [];
    
    // Group routes by hub
    const routesByHub = new Map<string, typeof routes>();
    for (const route of routes) {
      const hubId = (route as any).hubId || 'warehouse';
      if (!routesByHub.has(hubId)) routesByHub.set(hubId, []);
      routesByHub.get(hubId)!.push(route);
    }

    // Get hub names from config
    let hubs: { id: string; name: string }[] = [{ id: 'warehouse', name: 'Warehouse (Local)' }];
    try {
      const { HUBS } = await import('../services/hubAssignmentService');
      hubs = [...hubs, ...HUBS.map(h => ({ id: h.id, name: h.name }))];
    } catch {
      // Hub service not available
    }

    // Build hub stats
    for (const hub of hubs) {
      const hubRoutes = routesByHub.get(hub.id) || [];
      const totalOrders = hubRoutes.reduce((sum, r) => sum + (r.orderIds?.length || 0), 0);
      const totalRoutes = hubRoutes.length;
      const assignedRoutes = hubRoutes.filter(r => r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS').length;
      
      // Count pending orders for this hub (orders not in any route yet)
      // This is approximate - would need order hub assignment for exact count
      const pendingOrders = hubRoutes.filter(r => r.status === 'CREATED')
        .reduce((sum, r) => sum + Math.max(0, AUTO_CAPACITY_MIN - (r.orderIds?.length || 0)), 0);

      hubStats.push({
        hubId: hub.id,
        hubName: hub.name,
        totalOrders,
        totalRoutes,
        assignedRoutes,
        pendingOrders,
      });
    }

    // Count outlier routes
    const outlierRoutes = routes.filter(r => (r as any).isOutlierRoute === true);
    const outlierOrderIds = outlierRoutes.flatMap(r => r.orderIds?.map(id => String(id)) || []);

    res.json({
      success: true,
      summary,
      hubs: hubStats,
      outliers: {
        count: outlierRoutes.length,
        orderIds: outlierOrderIds,
      },
      generatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    logger.error('Route overview error:', error);
    res.status(500).json({
      error: 'Failed to get route overview',
      message: error.message || 'Unknown error occurred',
    });
  }
};
