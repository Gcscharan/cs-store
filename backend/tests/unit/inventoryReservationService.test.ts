import mongoose from "mongoose";

import { InventoryReservation } from "../../src/models/InventoryReservation";
import { Product } from "../../src/models/Product";
import { InventoryAdjustment } from "../../src/models/InventoryAdjustment";
import {
  InventoryReservationConflictError,
  inventoryReservationService,
} from "../../src/domains/orders/services/inventoryReservationService";

describe("inventoryReservationService active quantity refresh", () => {
  const session = {} as mongoose.ClientSession;
  const orderId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const reservationId = new mongoose.Types.ObjectId();

  let reservationQty = 2;
  let productUpdateResult: { modifiedCount: number };

  beforeEach(() => {
    reservationQty = 2;
    productUpdateResult = { modifiedCount: 1 };

    jest.spyOn(InventoryReservation, "updateOne").mockResolvedValue({
      upsertedId: null,
      modifiedCount: 1,
    } as any);

    jest.spyOn(InventoryReservation, "findOne").mockReturnValue({
      select: () => ({
        session: () => ({
          lean: async () => ({
            _id: reservationId,
            status: "ACTIVE",
            qty: reservationQty,
          }),
        }),
      }),
    } as any);

    jest.spyOn(Product, "updateOne").mockImplementation(async () => productUpdateResult as any);
  });

  afterEach(() => jest.restoreAllMocks());

  async function refresh(qty: number) {
    return inventoryReservationService.reserveForOrder({
      session,
      orderId,
      items: [{ productId, qty }],
    });
  }

  function getProductUpdate() {
    return (Product.updateOne as jest.Mock).mock.calls[0];
  }

  it("keeps an equal-quantity refresh idempotent and only extends expiry", async () => {
    await expect(refresh(2)).resolves.toEqual({ reserved: true });

    expect(Product.updateOne).not.toHaveBeenCalled();
    expect(InventoryReservation.updateOne).toHaveBeenCalledTimes(2);
    expect((InventoryReservation.updateOne as jest.Mock).mock.calls[1][1]).toEqual({
      $set: expect.objectContaining({ qty: 2, expiresAt: expect.any(Date) }),
    });
  });

  it("increments reserved stock by the quantity increase", async () => {
    await expect(refresh(5)).resolves.toEqual({ reserved: true });

    const [filter, update, options] = getProductUpdate();
    expect(filter.$expr.$gte[1]).toBe(3);
    expect(update).toEqual({ $inc: { reservedStock: 3 } });
    expect(options).toEqual({ session });
    expect((InventoryReservation.updateOne as jest.Mock).mock.calls[1][1].$set.qty).toBe(5);
  });

  it("decrements reserved stock by the quantity decrease", async () => {
    await expect(refresh(1)).resolves.toEqual({ reserved: true });

    const [filter, update, options] = getProductUpdate();
    expect(filter.$expr.$gte[1]).toBe(1);
    expect(update).toEqual({ $inc: { reservedStock: -1 } });
    expect(options).toEqual({ session });
  });

  it("rejects an increase when the product stock guard fails", async () => {
    productUpdateResult = { modifiedCount: 0 };

    await expect(refresh(3)).rejects.toBeInstanceOf(InventoryReservationConflictError);
    expect(InventoryReservation.updateOne).toHaveBeenCalledTimes(1);
  });

  it("combines duplicate product lines before applying one reservation delta", async () => {
    await expect(
      inventoryReservationService.reserveForOrder({
        session,
        orderId,
        items: [
          { productId, qty: 2 },
          { productId, qty: 3 },
        ],
      })
    ).resolves.toEqual({ reserved: true });

    expect(Product.updateOne).toHaveBeenCalledTimes(1);
    expect(getProductUpdate()[1]).toEqual({ $inc: { reservedStock: 3 } });
    expect((InventoryReservation.updateOne as jest.Mock).mock.calls[1][1].$set.qty).toBe(5);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects malformed or non-positive quantities (%s)",
    async (qty) => {
      await expect(refresh(qty)).rejects.toBeInstanceOf(InventoryReservationConflictError);
      expect(InventoryReservation.updateOne).not.toHaveBeenCalled();
      expect(Product.updateOne).not.toHaveBeenCalled();
    }
  );
});

describe("inventoryReservationService lifecycle invariants", () => {
  const session = {} as mongoose.ClientSession;
  const orderId = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();
  const reservationId = new mongoose.Types.ObjectId();

  afterEach(() => jest.restoreAllMocks());

  it("commits stock and reservation state exactly once", async () => {
    jest.spyOn(InventoryReservation, "find").mockReturnValue({
      select: () => ({ session: () => ({ lean: async () => [{ _id: reservationId, productId, qty: 2 }] }) }),
    } as any);
    jest.spyOn(InventoryReservation, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);
    jest.spyOn(Product, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);

    await expect(
      inventoryReservationService.commitReservationsForOrder({ session, orderId })
    ).resolves.toEqual({ committed: true });

    expect((InventoryReservation.updateOne as jest.Mock).mock.calls[0][1].$set.status).toBe("COMMITTED");
    expect((Product.updateOne as jest.Mock).mock.calls[0][1]).toEqual({
      $inc: { stock: -2, reservedStock: -2 },
    });
  });

  it("releases reserved stock with an underflow guard", async () => {
    jest.spyOn(InventoryReservation, "find").mockReturnValue({
      select: () => ({ session: () => ({ lean: async () => [{ _id: reservationId, productId, qty: 2 }] }) }),
    } as any);
    jest.spyOn(Product, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);
    jest.spyOn(InventoryReservation, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);

    await expect(
      inventoryReservationService.releaseActiveReservationsForOrder({ session, orderId })
    ).resolves.toEqual({ released: true });

    const [productFilter, productUpdate, productOptions] = (Product.updateOne as jest.Mock).mock.calls[0];
    expect(productFilter.$expr.$gte[1]).toBe(2);
    expect(productUpdate).toEqual({ $inc: { reservedStock: -2 } });
    expect(productOptions).toEqual({ session });
  });

  it("restores committed inventory through one unique adjustment", async () => {
    jest.spyOn(InventoryReservation, "find").mockReturnValue({
      select: () => ({ session: () => ({ lean: async () => [{ productId, qty: 2 }] }) }),
    } as any);
    jest.spyOn(InventoryAdjustment, "create").mockResolvedValue([{}] as any);
    jest.spyOn(Product, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);
    jest.spyOn(InventoryReservation, "updateMany").mockResolvedValue({ modifiedCount: 1 } as any);

    await expect(
      inventoryReservationService.restoreCommittedReservationsOnce({ session, orderId, reason: "CANCELLED" })
    ).resolves.toEqual({ restored: true });

    expect((InventoryAdjustment.create as jest.Mock).mock.calls[0][0][0].uniqueKey).toBe(`${orderId}:CANCELLED`);
    expect((Product.updateOne as jest.Mock).mock.calls[0][1]).toEqual({ $inc: { stock: 2 } });
    expect((InventoryReservation.updateMany as jest.Mock).mock.calls[0][1].$set.status).toBe("RELEASED");
  });

  it("does not mark an expired reservation when its product counter is out of sync", async () => {
    jest.spyOn(InventoryReservation, "find").mockReturnValue({
      sort: () => ({ limit: () => ({ lean: async () => [{ _id: reservationId, productId, qty: 2 }] }) }),
    } as any);
    const transactionSession = {
      withTransaction: async (operation: () => Promise<unknown>) => operation(),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(mongoose, "startSession").mockResolvedValue(transactionSession as any);
    jest.spyOn(InventoryReservation, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);
    jest.spyOn(Product, "updateOne").mockResolvedValue({ modifiedCount: 0 } as any);

    const { sweepExpiredReservationsOnce } = await import("../../src/domains/orders/services/inventoryReservationSweeper");
    await expect(sweepExpiredReservationsOnce(new Date(), 10)).rejects.toThrow(
      "Reserved stock is lower than the expiring reservation"
    );

    const [filter] = (InventoryReservation.updateOne as jest.Mock).mock.calls[0];
    expect(filter.status).toBe("ACTIVE");
    expect(filter.expiresAt.$lte).toBeInstanceOf(Date);
    expect((Product.updateOne as jest.Mock).mock.calls[0][0].$expr.$gte[1]).toBe(2);
    expect(transactionSession.endSession).toHaveBeenCalledTimes(1);
  });

  it("expires a reservation and decrements reservedStock atomically", async () => {
    const expiresAt = new Date(Date.now() - 1_000);
    jest.spyOn(InventoryReservation, "find").mockReturnValue({
      sort: () => ({ limit: () => ({ lean: async () => [{ _id: reservationId, productId, qty: 2, expiresAt }] }) }),
    } as any);
    const transactionSession = {
      withTransaction: async (operation: () => Promise<unknown>) => operation(),
      endSession: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(mongoose, "startSession").mockResolvedValue(transactionSession as any);
    jest.spyOn(InventoryReservation, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);
    jest.spyOn(Product, "updateOne").mockResolvedValue({ modifiedCount: 1 } as any);

    const { sweepExpiredReservationsOnce } = await import("../../src/domains/orders/services/inventoryReservationSweeper");
    await expect(sweepExpiredReservationsOnce(new Date(), 10)).resolves.toBe(1);

    const [reservationFilter, reservationUpdate] = (InventoryReservation.updateOne as jest.Mock).mock.calls[0];
    expect(reservationFilter.expiresAt.$lte).toBeInstanceOf(Date);
    expect(reservationUpdate.$set.status).toBe("EXPIRED");
    const [productFilter, productUpdate] = (Product.updateOne as jest.Mock).mock.calls[0];
    expect(productFilter.$expr.$gte[1]).toBe(2);
    expect(productUpdate).toEqual({ $inc: { reservedStock: -2 } });
  });
});
