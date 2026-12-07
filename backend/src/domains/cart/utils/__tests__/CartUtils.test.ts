import { formatCartItem } from "../CartUtils";

describe("formatCartItem inventory availability", () => {
  const baseProduct = {
    _id: "product-1",
    name: "Tea",
    price: 100,
    stock: 8,
    reservedStock: 3,
    images: [],
  };

  it("returns physical, reserved, and computed available stock", () => {
    const result = formatCartItem({
      productId: baseProduct,
      quantity: 2,
    });

    expect(result).toMatchObject({
      stock: 8,
      reservedStock: 3,
      availableStock: 5,
      isOutOfStock: false,
      hasInsufficientStock: false,
    });
  });

  it("treats reserved quantities as unavailable for cart display", () => {
    const result = formatCartItem({
      productId: { ...baseProduct, stock: 8, reservedStock: 7 },
      quantity: 2,
    });

    expect(result).toMatchObject({
      stock: 8,
      reservedStock: 7,
      availableStock: 1,
      isOutOfStock: false,
      hasInsufficientStock: true,
    });
  });

  it("does not report negative available quantity when reservations exceed stock", () => {
    const result = formatCartItem({
      productId: { ...baseProduct, stock: 4, reservedStock: 6 },
      quantity: 1,
    });

    expect(result).toMatchObject({
      stock: 4,
      reservedStock: 6,
      availableStock: 0,
      isOutOfStock: true,
      hasInsufficientStock: true,
    });
  });
});
