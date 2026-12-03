import { findPincodeRecord, getPincodeStorageProvider } from "../pincodeStore";

describe("Pincode storage provider selector", () => {
  const originalProvider = process.env.PINCODE_STORAGE_PROVIDER;

  afterEach(() => {
    if (originalProvider === undefined) delete process.env.PINCODE_STORAGE_PROVIDER;
    else process.env.PINCODE_STORAGE_PROVIDER = originalProvider;
  });

  it("defaults to MongoDB", () => {
    delete process.env.PINCODE_STORAGE_PROVIDER;
    expect(getPincodeStorageProvider()).toBe("mongodb");
  });

  it("uses MongoDB lookup dependency by default and trims its input", async () => {
    delete process.env.PINCODE_STORAGE_PROVIDER;
    const mongoFind = jest.fn().mockResolvedValue({ pincode: "521235", state: "Andhra Pradesh" });
    await expect(findPincodeRecord(" 521235 ", { mongoFind })).resolves.toMatchObject({ pincode: "521235" });
    expect(mongoFind).toHaveBeenCalledWith("521235");
  });

  it("uses PostgreSQL only when explicitly selected", async () => {
    process.env.PINCODE_STORAGE_PROVIDER = "postgres";
    const postgresFind = jest.fn().mockResolvedValue({ pincode: "521235", state: "Andhra Pradesh" });
    await expect(findPincodeRecord(" 521235 ", { postgresFind })).resolves.toMatchObject({ pincode: "521235" });
    expect(postgresFind).toHaveBeenCalledWith("521235");
  });

  it("rejects unknown provider values instead of silently switching stores", () => {
    process.env.PINCODE_STORAGE_PROVIDER = "typo";
    expect(getPincodeStorageProvider).toThrow("PINCODE_STORAGE_PROVIDER must be mongodb or postgres");
  });
});
