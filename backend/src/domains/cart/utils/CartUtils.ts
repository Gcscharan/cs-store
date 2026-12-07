import { CartItem } from "../types/CartTypes";

export const formatCartItem = (item: any): CartItem => {
  const productId = item.productId;
  
  // Check if productId is populated (has product properties)
  if (productId && typeof productId === 'object' && 'name' in productId) {
    const populatedProduct = productId as any;
    const rawStock = Number(populatedProduct.stock ?? 0);
    const rawReservedStock = Number(populatedProduct.reservedStock ?? 0);
    const stock = Number.isFinite(rawStock) && rawStock >= 0 ? rawStock : 0;
    const reservedStock = Number.isFinite(rawReservedStock) && rawReservedStock >= 0
      ? rawReservedStock
      : 0;
    const availableStock = Math.max(0, stock - reservedStock);
    const isOutOfStock = availableStock <= 0;
    return {
      productId: populatedProduct._id.toString(),
      name: populatedProduct.name,
      // If product is out of stock, treat price as 0 so totals exclude it
      // Use pricePerUnit if available, fallback to price
      price: isOutOfStock ? 0 : (populatedProduct.pricePerUnit || populatedProduct.price),
      image: typeof populatedProduct.images?.[0] === 'string' 
        ? populatedProduct.images[0] 
        : (populatedProduct.images?.[0] as any)?.variants?.thumb 
          || (populatedProduct.images?.[0] as any)?.variants?.small 
          || (populatedProduct.images?.[0] as any)?.variants?.medium
          || (populatedProduct.images?.[0] as any)?.variants?.original
          || "",
      quantity: item.quantity,
      stock,
      reservedStock,
      availableStock,
      isOutOfStock,
      hasInsufficientStock: item.quantity > availableStock,
    };
  } else {
    // Fallback for non-populated productId
    return {
      productId: productId ? productId.toString() : "",
      name: "",
      price: 0,
      image: "",
      quantity: item.quantity,
      stock: 0,
      reservedStock: 0,
      availableStock: 0,
      isOutOfStock: true,
      hasInsufficientStock: item.quantity > 0,
    };
  }
};

export const calculateCartTotals = (items: CartItem[]): { total: number; itemCount: number } => {
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  return { total, itemCount };
};
