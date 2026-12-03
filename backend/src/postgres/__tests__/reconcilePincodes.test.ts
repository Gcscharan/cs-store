import { reconcileStagedPincodes } from "../reconcilePincodes";

describe("Pincode reconciliation", () => {
  it("reports exact matches and target-only rows without writing", async () => {
    const pool: any = {
      query: jest.fn()
        .mockResolvedValueOnce({ rows: [{ source_count: "1", target_count: "1", target_only: "0" }] })
        .mockResolvedValueOnce({ rows: [{ source_id: "legacy-1", document: { pincode: "521235", state: "Andhra Pradesh", district: "Krishna", taluka: null } }] })
        .mockResolvedValueOnce({ rows: [{ legacy_id: "legacy-1", pincode: "521235", state: "Andhra Pradesh", district: "Krishna", taluka: null }] })
        .mockResolvedValueOnce({ rows: [] }),
      connect: jest.fn(),
    };
    await expect(reconcileStagedPincodes(pool)).resolves.toEqual({
      collection: "pincodes",
      sourceCount: 1,
      targetCount: 1,
      matched: 1,
      missingTarget: 0,
      fieldMismatch: 0,
      invalidSource: 0,
      duplicateSourceCode: 0,
      targetOnly: 0,
    });
    expect(pool.connect).not.toHaveBeenCalled();
  });
});
