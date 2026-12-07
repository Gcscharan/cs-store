type ProductModelLike = {
  findOneAndUpdate: (filter: Record<string, unknown>, update: Record<string, unknown>, options: Record<string, unknown>) => Promise<any>;
  findOne: (filter: Record<string, unknown>) => {
    select: (fields: string) => { lean: () => Promise<any> };
  };
};

export type ProductStockUpdateResult =
  | { kind: "updated"; product: any }
  | { kind: "below-reserved" }
  | { kind: "not-found" };

/** Parse explicit stock input without treating zero as missing. */
export function parseProductStock(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return undefined;
  if (typeof value === "string" && value.trim() === "") return undefined;

  const stock = Number(value);
  return Number.isFinite(stock) && stock >= 0 ? stock : undefined;
}

/** Add an atomic database predicate so concurrent reservations cannot be undercut. */
export function withReservedStockGuard(
  filter: Record<string, unknown>,
  stock: number
): Record<string, unknown> {
  return {
    ...filter,
    $expr: {
      $lte: [{ $ifNull: ["$reservedStock", 0] }, stock],
    },
  };
}

/**
 * Apply a product update while preserving the inventory invariant. The guarded
 * write is atomic; the follow-up read only distinguishes a reservation conflict
 * from a missing product for the response.
 */
export async function updateProductWithStockGuard(
  model: ProductModelLike,
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
  stockUpdate?: number
): Promise<ProductStockUpdateResult> {
  const guardedFilter = stockUpdate === undefined
    ? filter
    : withReservedStockGuard(filter, stockUpdate);

  const product = await model.findOneAndUpdate(guardedFilter, update, {
    new: true,
    runValidators: true,
  });
  if (product) return { kind: "updated", product };

  if (stockUpdate !== undefined) {
    const existing = await model.findOne(filter).select("reservedStock").lean();
    if (existing && Number(existing.reservedStock || 0) > stockUpdate) {
      return { kind: "below-reserved" };
    }
  }

  return { kind: "not-found" };
}
