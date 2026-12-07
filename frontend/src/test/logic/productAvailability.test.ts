import { describe, expect, it } from "vitest";
import { getAvailableProductQuantity } from "../../utils/productAvailability";

describe("getAvailableProductQuantity", () => {
  it("uses an explicit server availability value", () => {
    expect(getAvailableProductQuantity({ stock: 10, reservedStock: 2, availableStock: 3 })).toBe(3);
  });

  it("subtracts reservations when the server only returns physical stock", () => {
    expect(getAvailableProductQuantity({ stock: 10, reservedStock: 4 })).toBe(6);
  });

  it("clamps invalid and over-reserved values to zero", () => {
    expect(getAvailableProductQuantity({ stock: 4, reservedStock: 7 })).toBe(0);
    expect(getAvailableProductQuantity({ stock: Number.NaN })).toBe(0);
  });
});
