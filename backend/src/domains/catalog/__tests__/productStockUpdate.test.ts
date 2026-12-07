import { describe, expect, it, jest } from "@jest/globals";
import {
  parseProductStock,
  updateProductWithStockGuard,
} from "../services/productStockUpdate";

describe("product stock update guard", () => {
  it("accepts an explicit zero stock value", () => {
    expect(parseProductStock(0)).toBe(0);
    expect(parseProductStock("0")).toBe(0);
  });

  it.each([NaN, Infinity, -Infinity, -1, "NaN", "Infinity", "-1", ""]) (
    "rejects invalid stock value %p",
    (value) => {
      expect(parseProductStock(value)).toBeUndefined();
    }
  );

  it("atomically guards stock writes and runs schema validators", async () => {
    const product = { _id: "product-1", stock: 0, reservedStock: 0 };
    const model = {
      findOneAndUpdate: jest.fn<() => Promise<any>>().mockResolvedValue(product),
      findOne: jest.fn(),
    };
    const filter = { _id: "product-1", deletedAt: null };
    const update = { $set: { stock: 0, name: "Updated" } };

    const result = await updateProductWithStockGuard(model as any, filter, update, 0);

    expect(result).toEqual({ kind: "updated", product });
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      {
        ...filter,
        $expr: { $lte: [{ $ifNull: ["$reservedStock", 0] }, 0] },
      },
      update,
      { new: true, runValidators: true }
    );
    expect(model.findOne).not.toHaveBeenCalled();
  });

  it("rejects stock below current reservations without writing", async () => {
    const lean = jest.fn<() => Promise<any>>().mockResolvedValue({ reservedStock: 3 });
    const select = jest.fn().mockReturnValue({ lean });
    const model = {
      findOneAndUpdate: jest.fn<() => Promise<any>>().mockResolvedValue(null),
      findOne: jest.fn().mockReturnValue({ select }),
    };

    const result = await updateProductWithStockGuard(
      model as any,
      { _id: "product-1" },
      { $set: { stock: 2 } },
      2
    );

    expect(result).toEqual({ kind: "below-reserved" });
    expect(model.findOne).toHaveBeenCalledWith({ _id: "product-1" });
    expect(select).toHaveBeenCalledWith("reservedStock");
  });

  it("does not constrain unrelated product updates", async () => {
    const product = { _id: "product-1", name: "Updated" };
    const model = {
      findOneAndUpdate: jest.fn<() => Promise<any>>().mockResolvedValue(product),
      findOne: jest.fn(),
    };
    const filter = { _id: "product-1" };
    const update = { $set: { name: "Updated" } };

    const result = await updateProductWithStockGuard(model as any, filter, update);

    expect(result).toEqual({ kind: "updated", product });
    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      filter,
      update,
      { new: true, runValidators: true }
    );
  });
});
