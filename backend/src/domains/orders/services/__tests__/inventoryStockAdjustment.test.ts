import mongoose from "mongoose";
import {
  adjustPhysicalStock,
  availableStock,
  InventoryStockAdjustmentDependencies,
} from "../inventoryStockAdjustmentService";

const productId = new mongoose.Types.ObjectId().toString();

function setup(overrides: Partial<InventoryStockAdjustmentDependencies> = {}) {
  const session = {
    withTransaction: jest.fn(async (callback: () => Promise<void>) => callback()),
    endSession: jest.fn(async () => undefined),
  };
  const dependencies: InventoryStockAdjustmentDependencies = {
    startSession: jest.fn(async () => session),
    updateProduct: jest.fn(async () => ({ _id: productId, stock: 12, reservedStock: 4 })),
    findProduct: jest.fn(async () => ({ _id: productId, stock: 10, reservedStock: 4 })),
    createAdjustment: jest.fn(async (record) => ({ _id: "adjustment-1", ...record, createdAt: new Date("2026-12-01T00:00:00Z") })),
    findAdjustment: jest.fn(async () => null),
    ...overrides,
  };
  return { dependencies, session };
}

describe("inventory stock adjustment service", () => {
  it("records the physical-stock delta atomically with reserved and available quantities", async () => {
    const { dependencies, session } = setup();
    const result = await adjustPhysicalStock({
      productId,
      delta: 2,
      reason: "Received shipment",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0001",
    }, dependencies);

    expect(result.kind).toBe("updated");
    if (result.kind !== "updated") return;
    expect(dependencies.updateProduct).toHaveBeenCalledWith(productId, 2, session);
    expect(dependencies.createAdjustment).toHaveBeenCalledWith(expect.objectContaining({
      productId,
      delta: 2,
      beforeStock: 10,
      afterStock: 12,
      reservedStock: 4,
      reason: "Received shipment",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0001",
    }), session);
    expect(session.withTransaction).toHaveBeenCalledTimes(1);
    expect(session.endSession).toHaveBeenCalledTimes(1);
  });

  it("rejects an adjustment that would move physical stock below reservations", async () => {
    const { dependencies } = setup({
      updateProduct: jest.fn(async () => null),
      findProduct: jest.fn(async () => ({ _id: productId, stock: 8, reservedStock: 7 })),
    });

    const result = await adjustPhysicalStock({
      productId,
      delta: -2,
      reason: "Cycle count",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0002",
    }, dependencies);

    expect(result).toEqual({ kind: "below-reserved" });
    expect(dependencies.createAdjustment).not.toHaveBeenCalled();
  });

  it("returns not-found without creating history when product does not exist", async () => {
    const { dependencies } = setup({
      updateProduct: jest.fn(async () => null),
      findProduct: jest.fn(async () => null),
    });
    const result = await adjustPhysicalStock({
      productId,
      delta: 3,
      reason: "Receipt",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0003",
    }, dependencies);

    expect(result).toEqual({ kind: "not-found" });
    expect(dependencies.createAdjustment).not.toHaveBeenCalled();
  });

  it("replays an identical idempotency key without applying a second stock write", async () => {
    const existing = {
      _id: "adjustment-1",
      productId,
      delta: 2,
      reason: "Received shipment",
      actorId: "admin-1",
      afterStock: 12,
    };
    const { dependencies } = setup({
      createAdjustment: jest.fn(async () => { throw { code: 11000 }; }),
      findAdjustment: jest.fn(async () => existing),
    });
    const result = await adjustPhysicalStock({
      productId,
      delta: 2,
      reason: "Received shipment",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0004",
    }, dependencies);

    expect(result.kind).toBe("replayed");
    expect(dependencies.updateProduct).toHaveBeenCalledTimes(1);
  });

  it("rejects reuse of an idempotency key for a different adjustment", async () => {
    const { dependencies } = setup({
      createAdjustment: jest.fn(async () => { throw { code: 11000 }; }),
      findAdjustment: jest.fn(async () => ({ productId, delta: 4, reason: "Other reason" })),
    });
    const result = await adjustPhysicalStock({
      productId,
      delta: 2,
      reason: "Received shipment",
      actorId: "admin-1",
      idempotencyKey: "stock-adjustment-0005",
    }, dependencies);
    expect(result).toEqual({ kind: "idempotency-conflict" });
  });

  it.each([0, Number.NaN, Number.POSITIVE_INFINITY, "-Infinity", ""]) (
    "rejects invalid delta %p before opening a transaction",
    async (delta) => {
      const { dependencies } = setup();
      await expect(adjustPhysicalStock({
        productId,
        delta,
        reason: "Cycle count",
        actorId: "admin-1",
        idempotencyKey: "stock-adjustment-invalid",
      }, dependencies)).rejects.toThrow("INVALID_STOCK_DELTA");
      expect(dependencies.startSession).not.toHaveBeenCalled();
    }
  );

  it("derives available stock and marks pre-existing invariant drift", () => {
    expect(availableStock(10, 4)).toEqual({ availableStock: 6, invariantViolation: false });
    expect(availableStock(3, 5)).toEqual({ availableStock: 0, invariantViolation: true });
  });
});
