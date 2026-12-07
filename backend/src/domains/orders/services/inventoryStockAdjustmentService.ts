import mongoose from "mongoose";
import { Product } from "../../../models/Product";
import { InventoryStockAdjustment } from "../../../models/InventoryStockAdjustment";

export type StockAdjustmentResult =
  | { kind: "updated" | "replayed"; adjustment: any; product: any }
  | { kind: "not-found" }
  | { kind: "below-reserved" }
  | { kind: "idempotency-conflict" };

export type InventoryStockAdjustmentDependencies = {
  startSession: () => Promise<any>;
  updateProduct: (productId: string, delta: number, session: any) => Promise<any>;
  findProduct: (productId: string, session?: any) => Promise<any>;
  createAdjustment: (record: Record<string, unknown>, session: any) => Promise<any>;
  findAdjustment: (idempotencyKey: string) => Promise<any>;
};

const defaultDependencies: InventoryStockAdjustmentDependencies = {
  startSession: () => mongoose.startSession(),
  updateProduct: (productId, delta, session) => Product.findOneAndUpdate(
    {
      _id: productId,
      $expr: {
        $gte: [
          { $add: [{ $ifNull: ["$stock", 0] }, delta] },
          { $ifNull: ["$reservedStock", 0] },
        ],
      },
    },
    { $inc: { stock: delta } },
    { new: true, runValidators: true, session }
  ).lean(),
  findProduct: (productId, session) => {
    const query = Product.findById(productId).select("_id stock reservedStock");
    if (session) query.session(session);
    return query.lean();
  },
  createAdjustment: async (record, session) => {
    const [created] = await InventoryStockAdjustment.create([record], { session });
    return created;
  },
  findAdjustment: (idempotencyKey) => InventoryStockAdjustment.findOne({ idempotencyKey }).lean(),
};

function isDuplicateKeyError(error: any): boolean {
  return error?.code === 11000 || error?.code === 11001;
}

function sameRequest(record: any, input: { productId: string; delta: number; reason: string; actorId: string }): boolean {
  return String(record?.productId) === input.productId &&
    Number(record?.delta) === input.delta &&
    String(record?.reason) === input.reason &&
    String(record?.actorId) === input.actorId;
}

export async function adjustPhysicalStock(
  input: {
    productId: string;
    delta: unknown;
    reason: unknown;
    actorId: string;
    idempotencyKey: string;
  },
  dependencies: InventoryStockAdjustmentDependencies = defaultDependencies
): Promise<StockAdjustmentResult> {
  const productId = String(input.productId || "").trim();
  const delta = typeof input.delta === "number" ? input.delta : Number(input.delta);
  const reason = String(input.reason || "").trim();
  const idempotencyKey = String(input.idempotencyKey || "").trim();
  const actorId = String(input.actorId || "").trim();

  if (!mongoose.isValidObjectId(productId)) throw new Error("INVALID_PRODUCT_ID");
  if (!Number.isFinite(delta) || delta === 0) throw new Error("INVALID_STOCK_DELTA");
  if (!reason || reason.length > 200) throw new Error("INVALID_STOCK_ADJUSTMENT_REASON");
  if (!actorId) throw new Error("INVALID_STOCK_ADJUSTMENT_ACTOR");
  if (!idempotencyKey || idempotencyKey.length > 128) throw new Error("INVALID_IDEMPOTENCY_KEY");

  const normalized = { productId, delta, reason, actorId };
  const session = await dependencies.startSession();
  try {
    let result: StockAdjustmentResult | undefined;
    await session.withTransaction(async () => {
      const product = await dependencies.updateProduct(productId, delta, session);
      if (!product) {
        const existingProduct = await dependencies.findProduct(productId, session);
        result = existingProduct ? { kind: "below-reserved" } : { kind: "not-found" };
        return;
      }

      const afterStock = Number(product.stock);
      const reservedStock = Number(product.reservedStock || 0);
      const beforeStock = afterStock - delta;
      const adjustment = await dependencies.createAdjustment({
        productId,
        idempotencyKey,
        delta,
        beforeStock,
        afterStock,
        reservedStock,
        reason,
        actorId,
      }, session);
      result = { kind: "updated", adjustment, product };
    });

    if (result) return result;
    throw new Error("STOCK_ADJUSTMENT_TRANSACTION_DID_NOT_COMPLETE");
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      const existing = await dependencies.findAdjustment(idempotencyKey);
      if (existing && sameRequest(existing, normalized)) {
        const product = await dependencies.findProduct(productId);
        return { kind: "replayed", adjustment: existing, product };
      }
      if (existing) return { kind: "idempotency-conflict" };
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export function availableStock(stock: unknown, reservedStock: unknown): {
  availableStock: number;
  invariantViolation: boolean;
} {
  const physical = Number(stock || 0);
  const reserved = Number(reservedStock || 0);
  const invariantViolation = !Number.isFinite(physical) || !Number.isFinite(reserved) || physical < 0 || reserved < 0 || reserved > physical;
  return {
    availableStock: invariantViolation ? 0 : physical - reserved,
    invariantViolation,
  };
}
