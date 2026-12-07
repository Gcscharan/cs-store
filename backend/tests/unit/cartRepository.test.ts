import { Cart } from "../../src/models/Cart";
import { CartRepository } from "../../src/domains/cart/repositories/CartRepository";
import mongoose from "mongoose";

describe("CartRepository atomic writes", () => {
  afterEach(() => jest.restoreAllMocks());

  it("retries a concurrent first-cart upsert against the winning cart", async () => {
    const duplicateKey = Object.assign(new Error("duplicate userId"), { code: 11000 });
    const cart = { userId: "user-id", items: [] };
    const findOneAndUpdate = jest.spyOn(Cart, "findOneAndUpdate")
      .mockRejectedValueOnce(duplicateKey)
      .mockResolvedValueOnce(cart as any);

    const result = await new CartRepository().atomicAddToCart(
      "user-id",
      "507f1f77bcf86cd799439011",
      "Product",
      12,
      "image.jpg",
      2,
    );

    expect(result).toBe(cart);
    expect(findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(findOneAndUpdate.mock.calls[0][0]).toEqual({ userId: "user-id" });
    expect(findOneAndUpdate.mock.calls[0][2]).toEqual({ new: true, upsert: true });
    expect(findOneAndUpdate.mock.calls[1][0]).toEqual({ userId: "user-id" });
    expect(findOneAndUpdate.mock.calls[1][2]).toEqual({ new: true, upsert: false });
    expect(findOneAndUpdate.mock.calls[1][1]).toBe(findOneAndUpdate.mock.calls[0][1]);
  });

  it("does not retry non-duplicate write failures", async () => {
    const failure = new Error("database unavailable");
    const findOneAndUpdate = jest.spyOn(Cart, "findOneAndUpdate").mockRejectedValue(failure);

    await expect(new CartRepository().atomicAddToCart(
      "user-id",
      "507f1f77bcf86cd799439011",
      "Product",
      12,
      "image.jpg",
      2,
    )).rejects.toBe(failure);

    expect(findOneAndUpdate).toHaveBeenCalledTimes(1);
  });

  it("guards the atomic cart increment against the latest available-stock snapshot", async () => {
    const findOneAndUpdate = jest.spyOn(Cart, "findOneAndUpdate").mockResolvedValue(null as any);

    await new CartRepository().atomicAddToCart(
      "user-id",
      "507f1f77bcf86cd799439011",
      "Product",
      12,
      "image.jpg",
      2,
      5,
    );

    expect(findOneAndUpdate.mock.calls[0][0]).toEqual({ userId: "user-id" });
    expect(findOneAndUpdate.mock.calls[0][2]).toEqual({ new: true, upsert: true });
    const filter = findOneAndUpdate.mock.calls[1][0] as any;
    expect(filter.userId).toBe("user-id");
    expect(filter.$expr).toEqual({
      $lte: [
        {
          $add: [
            { $sum: { $map: expect.any(Object) } },
            2,
          ],
        },
        5,
      ],
    });
    expect(findOneAndUpdate.mock.calls[1][2]).toEqual({ new: true, upsert: false });
  });

  it("rejects a delta larger than available stock without writing", async () => {
    const findOneAndUpdate = jest.spyOn(Cart, "findOneAndUpdate");

    const result = await new CartRepository().atomicAddToCart(
      "user-id",
      "507f1f77bcf86cd799439011",
      "Product",
      12,
      "image.jpg",
      2,
      1,
    );

    expect(result).toBeNull();
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("serializes concurrent first adds for one cart against the available-stock ceiling", async () => {
    const repository = new CartRepository();
    const userId = new mongoose.Types.ObjectId().toString();
    const productId = new mongoose.Types.ObjectId().toString();

    const results = await Promise.all([
      repository.atomicAddToCart(userId, productId, "Product", 12, "image.jpg", 3, 5),
      repository.atomicAddToCart(userId, productId, "Product", 12, "image.jpg", 3, 5),
    ]);
    const saved = await Cart.findOne({ userId });

    expect(results.filter(Boolean)).toHaveLength(1);
    expect(saved?.items).toHaveLength(1);
    expect(saved?.items[0].quantity).toBe(3);
    expect(saved?.total).toBe(36);
    expect(saved?.itemCount).toBe(3);

    await Cart.deleteOne({ userId });
  });

  it("matches the target cart item in a positive quantity update", async () => {
    const findOneAndUpdate = jest.spyOn(Cart, "findOneAndUpdate").mockResolvedValue(null as any);

    await new CartRepository().atomicUpdateCartItem(
      "user-id",
      "507f1f77bcf86cd799439011",
      4,
    );

    expect(findOneAndUpdate.mock.calls[0][0]).toEqual({
      userId: "user-id",
      "items.productId": expect.anything(),
    });
  });
});
