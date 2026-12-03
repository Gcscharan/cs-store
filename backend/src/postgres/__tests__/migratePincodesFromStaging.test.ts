import { normalizePincodeDocument, migrateStagedPincodes } from "../migratePincodesFromStaging";

describe("PostgreSQL pincode migration", () => {
  it("normalizes valid staged pincode documents", () => {
    expect(normalizePincodeDocument({ pincode: " 521235 ", state: " Andhra Pradesh ", district: " Krishna " })).toEqual({
      pincode: "521235",
      state: "Andhra Pradesh",
      district: "Krishna",
      taluka: null,
    });
  });

  it("rejects malformed pincode and missing state", () => {
    expect(normalizePincodeDocument({ pincode: 1234, state: "Andhra Pradesh" })).toBe("pincode must be six digits");
    expect(normalizePincodeDocument({ pincode: "521235" })).toBe("state is required");
  });

  it("validates staged rows in batches without writing during dry-run", async () => {
    const pool: any = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [{ count: "2" }] })
        .mockResolvedValueOnce({ rows: [
          { source_id: "a", document: { pincode: "521235", state: "Andhra Pradesh" } },
          { source_id: "b", document: { pincode: "521236", state: "Andhra Pradesh" } },
        ] })
        .mockResolvedValueOnce({ rows: [] }),
      connect: jest.fn(),
    };
    const log = jest.fn();
    await expect(migrateStagedPincodes(pool, { apply: false, collection: "pincodes", batchSize: 10 }, log)).resolves.toMatchObject({
      sourceCount: 2, processed: 2, imported: 0, invalidSource: 0, duplicateSourceCode: 0, databaseFailures: 0,
    });
    expect(pool.connect).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith("validated 2/2 staged pincodes (2 valid)");
  });

  it("durably records invalid source records and continues the batch", async () => {
    const client: any = { query: jest.fn().mockResolvedValue({ rowCount: 1, rows: [] }), release: jest.fn() };
    const pool: any = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [{ count: "2" }] })
        .mockResolvedValueOnce({ rows: [
          { source_id: "invalid-a", document: { pincode: "bad", state: "State" } },
          { source_id: "valid-b", document: { pincode: "521236", state: "State" } },
        ] })
        .mockResolvedValueOnce({ rows: [] }),
      connect: jest.fn().mockResolvedValue(client),
    };
    const report = await migrateStagedPincodes(pool, { apply: true, collection: "pincodes", batchSize: 10 });
    expect(report).toMatchObject({ sourceCount: 2, processed: 2, imported: 1, invalidSource: 1, databaseFailures: 0 });
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO legacy_migration_errors"), ["invalid-a", "INVALID_SOURCE_RECORD", "pincode must be six digits"]);
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining("INSERT INTO pincodes"), ["valid-b", "521236", "State", null, null]);
    expect(client.release).toHaveBeenCalled();
  });

  it("records target uniqueness conflicts and continues subsequent rows", async () => {
    const conflict = Object.assign(new Error("constraint conflict"), { code: "23505" });
    const client: any = {
      query: jest.fn()
        .mockResolvedValueOnce({}) // BEGIN
        .mockResolvedValueOnce({}) // SAVEPOINT
        .mockRejectedValueOnce(conflict) // INSERT
        .mockResolvedValueOnce({}) // ROLLBACK TO SAVEPOINT
        .mockResolvedValueOnce({}) // RELEASE SAVEPOINT
        .mockResolvedValueOnce({}) // error ledger insert
        .mockResolvedValueOnce({}) // COMMIT
        .mockResolvedValueOnce({}),
      release: jest.fn(),
    };
    const pool: any = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [{ count: "1" }] })
        .mockResolvedValueOnce({ rows: [{ source_id: "conflict-a", document: { pincode: "521236", state: "State" } }] })
        .mockResolvedValueOnce({ rows: [] }),
      connect: jest.fn().mockResolvedValue(client),
    };
    const report = await migrateStagedPincodes(pool, { apply: true, collection: "pincodes", batchSize: 10 });
    expect(report.databaseFailures).toBe(1);
    expect(client.query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO legacy_migration_errors"),
      ["conflict-a", "TARGET_UNIQUE_CONFLICT", "pincode conflicts with a different target record"],
    );
  });
});
