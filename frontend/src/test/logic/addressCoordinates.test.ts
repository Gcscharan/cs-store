import { describe, expect, it } from "vitest";
import { getValidAddressCoordinates } from "@/utils/addressCoordinates";

describe("getValidAddressCoordinates", () => {
  it("preserves a valid GPS coordinate pair", () => {
    expect(getValidAddressCoordinates(17.385, 78.4867)).toEqual({
      lat: 17.385,
      lng: 78.4867,
    });
  });

  it("omits incomplete, non-finite, non-numeric, or out-of-range coordinates", () => {
    expect(getValidAddressCoordinates(undefined, undefined)).toEqual({});
    expect(getValidAddressCoordinates(17.385, undefined)).toEqual({});
    expect(getValidAddressCoordinates("17.385", 78.4867)).toEqual({});
    expect(getValidAddressCoordinates(Number.NaN, 78.4867)).toEqual({});
    expect(getValidAddressCoordinates(0, 0)).toEqual({});
    expect(getValidAddressCoordinates(40, 78.4867)).toEqual({});
  });
});
