import mongoose from "mongoose";
import { InventoryReservation } from "../../../models/InventoryReservation";
import { Product } from "../../../models/Product";
import { InventoryAdjustment, InventoryAdjustmentReason } from "../../../models/InventoryAdjustment";
import { captureInventoryError } from "../../../utils/logger";

export class InventoryReservationConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "InventoryReservationConflictError";
  }
}

function isDuplicateKeyError(err: any): boolean {
  return err && (err.code === 11000 || err.code === 11001);
}

function normalizeQty(qty: any): number {
  const n = Number(qty);
  return Number.isFinite(n) ? n : 0;
}

export const inventoryReservationService = {
  async reserveForOrder(params: {
    session: mongoose.ClientSession;
    orderId: mongoose.Types.ObjectId;
    items: Array<{ productId: mongoose.Types.ObjectId; qty: number }>;
    ttlMs?: number;
  }): Promise<{ reserved: boolean }> {
    const { session, orderId, items, ttlMs } = params;
    const now = new Date();
    const expiresAt = new Date(Date.now() + Number(ttlMs || 15 * 60_000));

    // A cart may contain the same product more than once (for example, merged
    // guest and signed-in cart lines). Reservations are unique per product and
    // order, so combine those lines before applying the stock delta.
    const qtyByProduct = new Map<string, { productId: mongoose.Types.ObjectId; qty: number }>();
    for (const item of items) {
      const qty = Number(item.qty);
      if (!item.productId || !Number.isFinite(qty) || qty <= 0) {
        throw new InventoryReservationConflictError("Invalid reservation item");
      }
      const key = String(item.productId);
      const combinedQty = (qtyByProduct.get(key)?.qty || 0) + qty;
      if (!Number.isFinite(combinedQty)) {
        throw new InventoryReservationConflictError("Invalid reservation quantity");
      }
      qtyByProduct.set(key, { productId: item.productId, qty: combinedQty });
    }

    for (const it of qtyByProduct.values()) {
      const qty = it.qty;

      // Idempotency + retry safety:
      // - If a reservation already exists for (orderId, productId) and is ACTIVE/COMMITTED, do nothing.
      // - If it exists but was RELEASED/EXPIRED (e.g. payment failure or timeout), re-activate it and
      //   atomically re-increment reservedStock (with the same stock guard) inside the current txn.

      const upsertRes = await InventoryReservation.updateOne(
        { orderId, productId: it.productId },
        {
          $setOnInsert: {
            orderId,
            productId: it.productId,
            qty,
            status: "ACTIVE",
            expiresAt,
          },
        },
        { upsert: true, session }
      );

      const inserted = !!(upsertRes as any).upsertedId;
      if (!inserted) {
        // Reservation exists. If it's RELEASED/EXPIRED, we may re-activate it for a new payment attempt.
        const existing = await InventoryReservation.findOne({ orderId, productId: it.productId })
          .select("_id status qty")
          .session(session)
          .lean();

        const st = String((existing as any)?.status || "").toUpperCase();
        if (st === "ACTIVE" || st === "COMMITTED") {
          if (st === "ACTIVE") {
            const existingQty = normalizeQty((existing as any).qty);
            if (!Number.isFinite(existingQty) || existingQty <= 0) {
              throw new InventoryReservationConflictError("Invalid existing reservation quantity");
            }

            const delta = qty - existingQty;

            // A refreshed payment attempt can have a different cart quantity. Keep the
            // reservation record and Product.reservedStock in sync in this transaction.
            // The product predicate prevents an increase from reserving unavailable stock;
            // a decrease also checks for drift instead of silently clamping the invariant.
            if (delta !== 0) {
              const productFilter: Record<string, unknown> = { _id: it.productId };
              if (delta > 0) {
                productFilter.$expr = {
                  $gte: [
                    { $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] },
                    delta,
                  ],
                };
              } else {
                productFilter.$expr = {
                  $gte: [{ $ifNull: ["$reservedStock", 0] }, -delta],
                };
              }

              const productUpdate = await Product.updateOne(
                productFilter,
                { $inc: { reservedStock: delta } },
                { session }
              );
              if (Number((productUpdate as any).modifiedCount) !== 1) {
                throw new InventoryReservationConflictError(
                  delta > 0 ? "Insufficient stock" : "Inventory reservation state changed"
                );
              }
            }

            const refreshed = await InventoryReservation.updateOne(
              { _id: (existing as any)._id, status: "ACTIVE", qty: existingQty },
              { $set: { expiresAt, qty } },
              { session }
            );
            if (Number((refreshed as any).modifiedCount) !== 1) {
              // The product delta above must roll back with this transaction if another
              // worker changed the reservation between the read and this conditional write.
              throw new InventoryReservationConflictError("Inventory reservation changed concurrently");
            }
          }
          continue;
        }

        if (st === "RELEASED" || st === "EXPIRED") {
          // Only one concurrent reactivation should win.
          const reactivate = await InventoryReservation.updateOne(
            { _id: (existing as any)._id, status: { $in: ["RELEASED", "EXPIRED"] } },
            { $set: { status: "ACTIVE", expiresAt, qty } },
            { session }
          );

          if (Number((reactivate as any).modifiedCount) !== 1) {
            // Another worker reactivated concurrently.
            continue;
          }

          const updated = await Product.findOneAndUpdate(
            {
              _id: it.productId,
              $expr: {
                $gte: [{ $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] }, qty],
              },
            },
            { $inc: { reservedStock: qty } },
            { new: true, session }
          );

          if (!updated) {
            // Roll back reservation state to RELEASED so future attempts can retry cleanly.
            await InventoryReservation.updateOne(
              { _id: (existing as any)._id, status: "ACTIVE" },
              { $set: { status: "RELEASED", releasedAt: now } },
              { session }
            );
            throw new InventoryReservationConflictError("Insufficient stock");
          }

          continue;
        }

        // Unknown state: do not mutate.
        continue;
      }

      const updated = await Product.findOneAndUpdate(
        {
          _id: it.productId,
          $expr: {
            $gte: [{ $subtract: ["$stock", { $ifNull: ["$reservedStock", 0] }] }, qty],
          },
        },
        { $inc: { reservedStock: qty } },
        { new: true, session }
      );

      if (!updated) {
        await InventoryReservation.deleteOne(
          { orderId, productId: it.productId, status: "ACTIVE" },
          { session }
        );
        const err = new InventoryReservationConflictError("Insufficient stock");
        captureInventoryError("Insufficient stock for reservation", err, {
          orderId: String(orderId),
          productId: String(it.productId),
          qty,
        });
        throw err;
      }
    }

    return { reserved: true };
  },

  async commitReservationsForOrder(params: {
    session: mongoose.ClientSession;
    orderId: mongoose.Types.ObjectId;
  }): Promise<{ committed: boolean }> {
    const { session, orderId } = params;

    const reservations = await InventoryReservation.find({ orderId, status: "ACTIVE" })
      .select("_id productId qty")
      .session(session)
      .lean();

    if (reservations.length === 0) {
      return { committed: false };
    }

    const now = new Date();

    for (const r of reservations) {
      const qty = normalizeQty((r as any).qty);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new InventoryReservationConflictError("Invalid reservation quantity");
      }
      const changed = await InventoryReservation.updateOne(
        { _id: (r as any)._id, status: "ACTIVE" },
        { $set: { status: "COMMITTED", committedAt: now } },
        { session }
      );

      if (Number((changed as any).modifiedCount) !== 1) {
        continue;
      }

      // Commit must be safe under retries and never drive stock/reservedStock negative.
      // If the product update fails, roll reservation back to ACTIVE so a later attempt can retry.
      const updated = await Product.updateOne(
        {
          _id: (r as any).productId,
          $expr: {
            $and: [
              { $gte: ["$stock", qty] },
              { $gte: [{ $ifNull: ["$reservedStock", 0] }, qty] },
            ],
          },
        },
        { $inc: { stock: -qty, reservedStock: -qty } },
        { session }
      );

      if (Number((updated as any).modifiedCount) !== 1) {
        await InventoryReservation.updateOne(
          { _id: (r as any)._id, status: "COMMITTED" },
          { $set: { status: "ACTIVE" }, $unset: { committedAt: "" } },
          { session }
        );
        throw new InventoryReservationConflictError("Failed to commit inventory");
      }
    }

    return { committed: true };
  },

  async releaseActiveReservationsForOrder(params: {
    session: mongoose.ClientSession;
    orderId: mongoose.Types.ObjectId;
  }): Promise<{ released: boolean }> {
    const { session, orderId } = params;

    const reservations = await InventoryReservation.find({ orderId, status: "ACTIVE" })
      .select("_id productId qty")
      .session(session)
      .lean();

    if (reservations.length === 0) return { released: false };

    const now = new Date();

    for (const r of reservations) {
      const qty = normalizeQty((r as any).qty);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new InventoryReservationConflictError("Invalid reservation quantity");
      }

      // Do not clamp a counter below zero: that would hide a reservation drift
      // and could make available stock appear larger than it is. A failed
      // conditional update aborts the caller's transaction and preserves both
      // the ACTIVE reservation and its stock counter for investigation/retry.
      const productUpdate = await Product.updateOne(
        {
          _id: (r as any).productId,
          $expr: { $gte: [{ $ifNull: ["$reservedStock", 0] }, qty] },
        },
        { $inc: { reservedStock: -qty } },
        { session }
      );
      if (Number((productUpdate as any).modifiedCount) !== 1) {
        throw new InventoryReservationConflictError("Reserved stock is lower than the active reservation");
      }

      const changed = await InventoryReservation.updateOne(
        { _id: (r as any)._id, status: "ACTIVE", qty },
        { $set: { status: "RELEASED", releasedAt: now } },
        { session }
      );
      if (Number((changed as any).modifiedCount) !== 1) {
        throw new InventoryReservationConflictError("Inventory reservation changed concurrently");
      }
    }

    return { released: true };
  },

  async restoreCommittedReservationsOnce(params: {
    session: mongoose.ClientSession;
    orderId: mongoose.Types.ObjectId;
    reason: InventoryAdjustmentReason;
  }): Promise<{ restored: boolean }> {
    const { session, orderId, reason } = params;

    const committed = await InventoryReservation.find({ orderId, status: "COMMITTED" })
      .select("productId qty")
      .session(session)
      .lean();

    if (committed.length === 0) {
      return { restored: false };
    }

    for (const reservation of committed) {
      const qty = normalizeQty((reservation as any).qty);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new InventoryReservationConflictError("Invalid committed reservation quantity");
      }
    }

    const uniqueKey = `${String(orderId)}:${reason}`;

    try {
      await InventoryAdjustment.create(
        [
          {
            orderId,
            reason,
            type: "RESTORE",
            uniqueKey,
            items: committed.map((r: any) => ({
              productId: r.productId,
              qty: Number(r.qty),
            })),
          },
        ],
        { session }
      );
    } catch (e: any) {
      if (isDuplicateKeyError(e)) {
        await InventoryReservation.updateMany(
          { orderId, status: "COMMITTED" },
          { $set: { status: "RELEASED", releasedAt: new Date() } },
          { session }
        );
        return { restored: false };
      }
      throw e;
    }

    for (const r of committed) {
      const qty = normalizeQty((r as any).qty);
      const restored = await Product.updateOne(
        { _id: (r as any).productId },
        { $inc: { stock: qty } },
        { session }
      );
      if (Number((restored as any).modifiedCount) !== 1) {
        throw new InventoryReservationConflictError("Product missing while restoring committed inventory");
      }
    }

    await InventoryReservation.updateMany(
      { orderId, status: "COMMITTED" },
      { $set: { status: "RELEASED", releasedAt: new Date() } },
      { session }
    );

    return { restored: true };
  },
};
