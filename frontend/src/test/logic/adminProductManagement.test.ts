import {
  getAdminProductActionError,
  normalizeAdminProductBulkResult,
} from "../../utils/adminProductManagement";

describe("admin product management responses", () => {
  it("preserves partial bulk results and row errors from the server", () => {
    expect(normalizeAdminProductBulkResult({
      created: 2,
      failed: 1,
      errors: ["Row 3: duplicate SKU"],
    }, 3)).toEqual({
      created: 2,
      failed: 1,
      errors: ["Row 3: duplicate SKU"],
    });
  });

  it("uses the submitted count when the server omits a created count", () => {
    expect(normalizeAdminProductBulkResult({ success: true }, 4)).toEqual({
      created: 4,
      failed: 0,
      errors: [],
    });
  });

  it("extracts useful API errors without exposing arbitrary objects", () => {
    expect(getAdminProductActionError({ data: { message: "Stock below reserved quantity" } }, "Fallback"))
      .toBe("Stock below reserved quantity");
    expect(getAdminProductActionError(new Error("offline"), "Fallback")).toBe("offline");
    expect(getAdminProductActionError({ data: { message: " " } }, "Fallback")).toBe("Fallback");
  });
});
