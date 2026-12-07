import { describe, expect, it } from "vitest";
import { getAddressId } from "../../utils/addressSelection";

describe("getAddressId", () => {
  it("uses the API id when present", () => {
    expect(getAddressId({ id: "address-1", _id: "mongo-1" })).toBe("address-1");
  });

  it("normalizes Mongo _id values to strings", () => {
    expect(getAddressId({ _id: 123 })).toBe("123");
  });

  it("omits missing or invalid identifiers", () => {
    expect(getAddressId(undefined)).toBeUndefined();
    expect(getAddressId({ id: {} })).toBeUndefined();
  });
});
