import { logger } from '../../../utils/logger';
import os from "os";
import { randomUUID } from "crypto";
import mongoose from "mongoose";
import { InventoryReservation } from "../../../models/InventoryReservation";
import { Product } from "../../../models/Product";

let started = false;

/**
 * Expire one bounded batch using the same stock invariant as explicit release.
 * This is exported so unit/integration tests can exercise the database writes
 * without starting the process-wide timer.
 */
export async function sweepExpiredReservationsOnce(
  now = new Date(),
  batchSize = 50
): Promise<number> {
  const safeBatchSize = Math.max(1, Math.floor(Number(batchSize) || 50));
  const expired = await InventoryReservation.find({
    status: "ACTIVE",
    expiresAt: { $lte: now },
  })
    .sort({ expiresAt: 1 })
    .limit(safeBatchSize)
    .lean();

  if (expired.length === 0) return 0;

  const session = await mongoose.startSession();
  try {
    const expiredCount = await session.withTransaction(async () => {
      let changedCount = 0;
      for (const reservation of expired) {
        const qty = Number((reservation as any).qty);
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error("Invalid reservation quantity during expiry");
        }

        // The reservation can be renewed after the initial read. Check expiry
        // again in the conditional write so the sweeper cannot expire a live
        // reservation based on stale query results.
        const transitioned = await InventoryReservation.updateOne(
          {
            _id: (reservation as any)._id,
            status: "ACTIVE",
            expiresAt: { $lte: now },
            qty,
          },
          { $set: { status: "EXPIRED", releasedAt: now } },
          { session }
        );

        if (Number((transitioned as any).modifiedCount) !== 1) continue;

        // Preserve the reservation invariant. If Product.reservedStock cannot
        // cover this reservation, abort the transaction rather than clamping
        // the counter and silently creating sellable stock.
        const productUpdate = await Product.updateOne(
          {
            _id: (reservation as any).productId,
            $expr: { $gte: [{ $ifNull: ["$reservedStock", 0] }, qty] },
          },
          { $inc: { reservedStock: -qty } },
          { session }
        );
        if (Number((productUpdate as any).modifiedCount) !== 1) {
          throw new Error("Reserved stock is lower than the expiring reservation");
        }
        changedCount += 1;
      }
      return changedCount;
    });
    return Number(expiredCount || 0);
  } finally {
    await session.endSession();
  }
}

export function initializeInventoryReservationSweeper(params?: {
  pollIntervalMs?: number;
  batchSize?: number;
}): void {
  if (started) return;
  started = true;

  let consecutiveFailures = 0;
  const FAILURE_THRESHOLD = 10;

  const pollIntervalMs = Number(params?.pollIntervalMs || 30_000);
  const batchSize = Number(params?.batchSize || 50);
  const workerId = `${os.hostname()}:${process.pid}:${randomUUID()}`;

  const tick = () => sweepExpiredReservationsOnce(new Date(), batchSize);

  const safeTick = async () => {
    try {
      await tick();
      consecutiveFailures = 0;
    } catch (err) {
      consecutiveFailures += 1;
      logger.error("[INVENTORY_SWEEPER_ERROR]", err);
      if (consecutiveFailures >= FAILURE_THRESHOLD) {
        logger.error("[INVENTORY_SWEEPER_FATAL] Too many consecutive failures. Crashing.");
        process.exit(1);
      }
    }
  };

  setInterval(() => {
    void safeTick();
  }, pollIntervalMs);

  void safeTick();
}
