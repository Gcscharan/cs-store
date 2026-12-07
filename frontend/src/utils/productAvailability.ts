export interface ProductStockFields {
  stock?: number | null;
  reservedStock?: number | null;
  availableStock?: number | null;
}

export function getAvailableProductQuantity(product: ProductStockFields): number {
  const explicit = product.availableStock;
  if (typeof explicit === "number" && Number.isFinite(explicit)) {
    return Math.max(0, explicit);
  }

  const stock = typeof product.stock === "number" && Number.isFinite(product.stock)
    ? product.stock
    : 0;
  const reserved = typeof product.reservedStock === "number" && Number.isFinite(product.reservedStock)
    ? product.reservedStock
    : 0;
  return Math.max(0, stock - reserved);
}
