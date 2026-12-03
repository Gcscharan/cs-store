import { Pool } from "pg";
import { closePostgresPool, getPostgresPool } from "./pool";
import { normalizePincodeDocument } from "./migratePincodesFromStaging";

export interface PincodeReconciliationReport {
  collection: string;
  sourceCount: number;
  targetCount: number;
  matched: number;
  missingTarget: number;
  fieldMismatch: number;
  invalidSource: number;
  duplicateSourceCode: number;
  targetOnly: number;
}

export async function reconcileStagedPincodes(
  pool: Pool,
  collection = "pincodes",
  batchSize = 500,
): Promise<PincodeReconciliationReport> {
  if (!/^[a-zA-Z0-9_.-]{1,120}$/.test(collection)) throw new Error("Invalid collection name");
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 5000) throw new Error("batch size must be between 1 and 5000");

  const counts = await pool.query(
    `SELECT (SELECT count(*) FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name=$1)::bigint AS source_count,
            (SELECT count(*) FROM pincodes)::bigint AS target_count,
            (SELECT count(*) FROM pincodes p WHERE NOT EXISTS (
              SELECT 1 FROM legacy_migration_records s WHERE s.source_name='mongodb'
                AND s.collection_name=$1 AND s.source_id=p.legacy_id
            ))::bigint AS target_only`,
    [collection],
  );
  const report: PincodeReconciliationReport = {
    collection,
    sourceCount: Number(counts.rows[0].source_count),
    targetCount: Number(counts.rows[0].target_count),
    matched: 0,
    missingTarget: 0,
    fieldMismatch: 0,
    invalidSource: 0,
    duplicateSourceCode: 0,
    targetOnly: Number(counts.rows[0].target_only),
  };

  let cursor = "";
  const seenCodes = new Set<string>();
  while (true) {
    const staged = await pool.query(
      `SELECT source_id, document FROM legacy_migration_records
       WHERE source_name='mongodb' AND collection_name=$1 AND source_id > $2
       ORDER BY source_id LIMIT $3`,
      [collection, cursor, batchSize],
    );
    if (!staged.rows.length) break;
    cursor = String(staged.rows[staged.rows.length - 1].source_id);

    const expected = new Map<string, { pincode: string; state: string; district: string | null; taluka: string | null }>();
    for (const row of staged.rows) {
      const normalized = normalizePincodeDocument(row.document);
      if (typeof normalized === "string") {
        report.invalidSource += 1;
        continue;
      }
      if (seenCodes.has(normalized.pincode)) report.duplicateSourceCode += 1;
      seenCodes.add(normalized.pincode);
      expected.set(String(row.source_id), normalized);
    }
    const sourceIds = staged.rows.map((row: any) => String(row.source_id));
    const target = await pool.query(
      "SELECT legacy_id,pincode,state,district,taluka FROM pincodes WHERE legacy_id=ANY($1::text[])",
      [sourceIds],
    );
    const actualById = new Map<string, any>(target.rows.map((row: any) => [row.legacy_id, row]));
    for (const [sourceId, source] of expected) {
      const actual = actualById.get(sourceId);
      if (!actual) {
        report.missingTarget += 1;
        continue;
      }
      if (actual.pincode !== source.pincode || actual.state !== source.state ||
          (actual.district ?? null) !== source.district || (actual.taluka ?? null) !== source.taluka) {
        report.fieldMismatch += 1;
      } else {
        report.matched += 1;
      }
    }
  }
  return report;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const collection = args.find((item) => item.startsWith("--collection="))?.split("=")[1] || "pincodes";
  const batchSize = Number(args.find((item) => item.startsWith("--batch-size="))?.split("=")[1] || 500);
  const pool = getPostgresPool();
  try {
    const report = await reconcileStagedPincodes(pool, collection, batchSize);
    console.log(`[pincode-reconcile] ${JSON.stringify(report)}`);
    const clean = report.sourceCount === report.matched && report.targetCount === report.matched &&
      report.missingTarget === 0 && report.fieldMismatch === 0 && report.invalidSource === 0 &&
      report.duplicateSourceCode === 0 && report.targetOnly === 0;
    if (!clean) process.exitCode = 2;
  } finally {
    await closePostgresPool();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("[pincode-reconcile] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  });
}
