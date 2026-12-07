export const PRODUCT_CATEGORIES = [
  "chocolates",
  "biscuits",
  "ladoos",
  "cakes",
  "hot_snacks",
  "groceries",
  "vegetables",
  "fruits",
  "dairy",
  "meat",
  "beverages",
  "snacks",
  "household",
  "personal_care",
  "medicines",
  "electronics",
  "clothing",
  "other",
] as const;

const PRODUCT_STATUSES = ["draft", "published"] as const;
const NUMERIC_FIELDS = ["price", "pricePerUnit", "mrp", "stock", "weight"] as const;

export type ProductWriteMode = "create" | "update";
export type ProductWriteValidation =
  | { ok: true; values: Record<string, unknown>; unsetSku: boolean }
  | { ok: false; errors: Record<string, string> };

/** Canonical SKU text makes the existing unique index enforce case-insensitive identity. */
export function normalizeProductSku(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return undefined;
  const sku = value.trim().toUpperCase();
  return sku.length ? sku : undefined;
}

export function isProductSkuConflict(error: unknown): boolean {
  const candidate = error as { code?: number; keyPattern?: Record<string, unknown>; keyValue?: Record<string, unknown> };
  return candidate?.code === 11000 && Boolean(candidate.keyPattern?.sku || candidate.keyValue?.sku);
}

export function isValidProductPricePair(price: unknown, pricePerUnit: unknown): boolean {
  const base = Number(price);
  const unit = Number(pricePerUnit);
  return Number.isFinite(base) && Number.isFinite(unit) && base >= 0 && unit > 0 && unit <= base;
}

/** Validate/normalize fields shared by the two active admin product write APIs. */
export function validateProductWrite(input: Record<string, unknown>, mode: ProductWriteMode): ProductWriteValidation {
  const errors: Record<string, string> = {};
  const values: Record<string, unknown> = {};
  let unsetSku = false;
  const required = mode === "create";

  for (const key of ["name", "description"] as const) {
    const value = input[key];
    if (value === undefined && !required) continue;
    if (typeof value !== "string" || value.trim().length === 0) {
      errors[key] = `${key === "name" ? "Name" : "Description"} is required`;
      continue;
    }
    values[key] = value.trim();
  }

  if (input.category !== undefined || required) {
    if (typeof input.category !== "string" || !PRODUCT_CATEGORIES.includes(input.category as typeof PRODUCT_CATEGORIES[number])) {
      errors.category = "Category is invalid";
    } else {
      values.category = input.category;
    }
  }

  for (const key of NUMERIC_FIELDS) {
    const value = input[key];
    const fieldRequired = required && (key === "price" || key === "stock");
    if (value === undefined && !fieldRequired) continue;
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
      if (fieldRequired) errors[key] = `${key} is required`;
      continue;
    }
    if (typeof value !== "number" && typeof value !== "string") {
      errors[key] = `${key} must be a finite non-negative number`;
      continue;
    }
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed < 0) {
      errors[key] = `${key} must be a finite non-negative number`;
      continue;
    }
    if (key === "pricePerUnit" && parsed === 0) {
      errors[key] = "pricePerUnit must be greater than zero";
      continue;
    }
    values[key] = parsed;
  }

  const effectivePrice = values.price ?? input.price;
  const effectivePricePerUnit = values.pricePerUnit ?? input.pricePerUnit;
  if (effectivePrice !== undefined && effectivePricePerUnit !== undefined && !isValidProductPricePair(effectivePrice, effectivePricePerUnit)) {
    errors.pricePerUnit = "Price per unit must be greater than zero and cannot exceed base price";
  }

  if (input.sku !== undefined) {
    if (typeof input.sku !== "string") {
      errors.sku = "SKU must be text";
    } else {
      const sku = input.sku.trim();
      if (!sku) unsetSku = mode === "update";
      else if (sku.length > 100) errors.sku = "SKU cannot exceed 100 characters";
      else values.sku = sku.toUpperCase();
    }
  }

  if (input.status !== undefined) {
    if (typeof input.status !== "string" || !PRODUCT_STATUSES.includes(input.status as typeof PRODUCT_STATUSES[number])) {
      errors.status = "Status must be draft or published";
    } else {
      values.status = input.status;
      values.isActive = input.status === "published";
      values.isSellable = input.status === "published";
    }
  }

  if (input.tags !== undefined) {
    const tags = Array.isArray(input.tags) ? input.tags : [input.tags];
    if (!tags.every((tag) => typeof tag === "string")) errors.tags = "Tags must be text values";
    else values.tags = tags.map((tag) => (tag as string).trim()).filter(Boolean);
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, values, unsetSku };
}
