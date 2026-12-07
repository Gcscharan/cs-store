import {
  isProductSkuConflict,
  isValidProductPricePair,
  validateProductWrite,
} from "../services/productLifecycle";

describe("product lifecycle input contract", () => {
  const validCreate = {
    name: "  Tea  ",
    description: "  Loose leaf tea  ",
    category: "groceries",
    price: "100",
    stock: "0",
    sku: " tea-001 ",
    tags: "grocery",
    status: "draft",
  };

  it("normalizes valid create fields and keeps explicit zero stock", () => {
    const result = validateProductWrite(validCreate, "create");
    expect(result).toEqual({
      ok: true,
      values: {
        name: "Tea",
        description: "Loose leaf tea",
        category: "groceries",
        price: 100,
        stock: 0,
        sku: "TEA-001",
        tags: ["grocery"],
        status: "draft",
        isActive: false,
        isSellable: false,
      },
      unsetSku: false,
    });
  });

  it.each([
    [{ ...validCreate, price: "NaN" }, "price"],
    [{ ...validCreate, stock: "Infinity" }, "stock"],
    [{ ...validCreate, weight: "-1" }, "weight"],
    [{ ...validCreate, category: "unapproved-new-category" }, "category"],
    [{ ...validCreate, status: "live" }, "status"],
    [{ ...validCreate, sku: 7 }, "sku"],
  ])("rejects invalid product values (%s)", (input, field) => {
    const result = validateProductWrite(input as Record<string, unknown>, "create");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toHaveProperty(field);
  });

  it("validates partial edits and allows a draft to be edited without resending required fields", () => {
    expect(validateProductWrite({ name: " Updated tea ", status: "published" }, "update")).toEqual({
      ok: true,
      values: { name: "Updated tea", status: "published", isActive: true, isSellable: true },
      unsetSku: false,
    });
  });

  it("clears an SKU only when the admin explicitly sends a blank value", () => {
    expect(validateProductWrite({ sku: "  " }, "update")).toEqual({
      ok: true,
      values: {},
      unsetSku: true,
    });
  });

  it("enforces base and per-unit price consistency", () => {
    expect(isValidProductPricePair(100, 100)).toBe(true);
    expect(isValidProductPricePair(100, 100.01)).toBe(false);
    expect(isValidProductPricePair(100, 0)).toBe(false);
    expect(validateProductWrite({ price: 10, pricePerUnit: 11 }, "update")).toMatchObject({
      ok: false,
      errors: { pricePerUnit: expect.any(String) },
    });
  });

  it("recognizes duplicate SKU index violations for a conflict response", () => {
    expect(isProductSkuConflict({ code: 11000, keyPattern: { sku: 1 } })).toBe(true);
    expect(isProductSkuConflict({ code: 11000, keyPattern: { name: 1 } })).toBe(false);
    expect(isProductSkuConflict(new Error("duplicate"))).toBe(false);
  });
});
