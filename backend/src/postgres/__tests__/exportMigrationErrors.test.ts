import { exportMigrationErrors } from "../exportMigrationErrors";

describe("migration error export", () => {
  it("exports error metadata without source documents by default", async () => {
    const pool: any = { query: jest.fn().mockResolvedValue({ rows: [{ source_id: "legacy-1", error_code: "INVALID_SOURCE_RECORD" }], rowCount: 1 }) };
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    await expect(exportMigrationErrors({ collection: "users", includeSource: false, includeResolved: false, limit: 10 }, pool)).resolves.toBe(1);
    expect(pool.query).toHaveBeenCalledWith(expect.not.stringContaining("s.document"), ["users", 10]);
    expect(log).toHaveBeenCalledWith(JSON.stringify({ source_id: "legacy-1", error_code: "INVALID_SOURCE_RECORD" }));
    log.mockRestore();
  });

  it("includes source JSON only when explicitly requested", async () => {
    const pool: any = { query: jest.fn().mockResolvedValue({ rows: [], rowCount: 0 }) };
    await exportMigrationErrors({ collection: "pincodes", includeSource: true, includeResolved: true, limit: 5 }, pool);
    expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("s.document AS source_document"), ["pincodes", 5]);
  });
});
