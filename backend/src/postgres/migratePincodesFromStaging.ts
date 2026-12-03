/** Transform the staged MongoDB Pincode collection into a normalized SQL table. */
import { Pool } from "pg";
import { PoolClient } from "pg";
import { closePostgresPool, getPostgresPool } from "./pool";

interface PincodeDocument {
  pincode?: string | number;
  state?: string;
  district?: string;
  taluka?: string;
}

export interface Options {
  apply: boolean;
  collection: string;
  batchSize: number;
}

export interface PincodeMigrationReport {
  sourceCount: number;
  processed: number;
  imported: number;
  invalidSource: number;
  duplicateSourceCode: number;
  databaseFailures: number;
}

interface StagedPincode {
  legacyId: string;
  pincode?: string | number;
  state?: string;
  district?: string | null;
  taluka?: string | null;
  error?: string;
}

function parseOptions(argv: string[]): Options {
  const collection = argv.find((item) => item.startsWith("--collection="))?.split("=")[1] || "pincodes";
  const size = Number(argv.find((item) => item.startsWith("--batch-size="))?.split("=")[1] || 500);
  if (!/^[a-zA-Z0-9_.-]{1,120}$/.test(collection)) throw new Error("Invalid collection name");
  if (!Number.isInteger(size) || size < 1 || size > 5000) throw new Error("--batch-size must be between 1 and 5000");
  return { apply: argv.includes("--apply"), collection, batchSize: size };
}

export function normalizePincodeDocument(doc: PincodeDocument): { pincode: string; state: string; district: string | null; taluka: string | null } | string {
  const pincode = typeof doc.pincode === "number" && Number.isInteger(doc.pincode)
    ? String(doc.pincode)
    : typeof doc.pincode === "string" ? doc.pincode.trim() : "";
  const state = typeof doc.state === "string" ? doc.state.trim() : "";
  if (!/^\d{6}$/.test(pincode)) return "pincode must be six digits";
  if (!state) return "state is required";
  if (doc.district != null && typeof doc.district !== "string") return "district must be text";
  if (doc.taluka != null && typeof doc.taluka !== "string") return "taluka must be text";
  return {
    pincode,
    state,
    district: typeof doc.district === "string" && doc.district.trim() ? doc.district.trim() : null,
    taluka: typeof doc.taluka === "string" && doc.taluka.trim() ? doc.taluka.trim() : null,
  };
}

async function countStaged(pool: Pool, collection: string): Promise<number> {
  const result = await pool.query(
    "SELECT count(*)::bigint AS count FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name=$1",
    [collection],
  );
  return Number(result.rows[0].count);
}

async function recordMigrationError(client: PoolClient, sourceId: string, errorCode: string, message: string): Promise<void> {
  await client.query(
    `INSERT INTO legacy_migration_errors(source_name,collection_name,phase,source_id,error_code,error_message)
     VALUES ('mongodb','pincodes','pincode_import', $1,$2,$3)
     ON CONFLICT (source_name,collection_name,phase,source_id,error_code) DO UPDATE
       SET error_message=EXCLUDED.error_message, attempts=legacy_migration_errors.attempts+1,
           last_seen_at=now(), resolved_at=NULL`,
    [sourceId, errorCode, message.slice(0, 500)],
  );
}

export async function migrateStagedPincodes(pool: Pool, options: Options, log: (message: string) => void = () => undefined): Promise<PincodeMigrationReport> {
  const total = await countStaged(pool, options.collection);
  let cursor = "";
  const report: PincodeMigrationReport = {
    sourceCount: total,
    processed: 0,
    imported: 0,
    invalidSource: 0,
    duplicateSourceCode: 0,
    databaseFailures: 0,
  };
  const seenCodes = new Set<string>();

  while (true) {
    const batch = await pool.query(
      `SELECT source_id, document FROM legacy_migration_records
       WHERE source_name='mongodb' AND collection_name=$1 AND source_id > $2
       ORDER BY source_id LIMIT $3`,
      [options.collection, cursor, options.batchSize],
    );
    if (!batch.rows.length) break;

    const records: StagedPincode[] = batch.rows.map((row) => {
      const legacyId = String(row.source_id);
      const normalized = normalizePincodeDocument(row.document as PincodeDocument);
      if (typeof normalized === "string") {
        report.invalidSource += 1;
        return { legacyId, error: normalized };
      }
      if (seenCodes.has(normalized.pincode)) {
        report.duplicateSourceCode += 1;
        return { legacyId, pincode: normalized.pincode, error: "duplicate pincode in staged source" };
      }
      seenCodes.add(normalized.pincode);
      return { legacyId, ...normalized };
    });

    if (options.apply) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const row of records) {
          if (row.error) {
            const errorCode = row.error.startsWith("duplicate pincode") ? "DUPLICATE_SOURCE_CODE" : "INVALID_SOURCE_RECORD";
            await recordMigrationError(client, row.legacyId, errorCode, row.error);
            continue;
          }
          await client.query("SAVEPOINT pincode_import_row");
          try {
            await client.query(
              `INSERT INTO pincodes(legacy_id,pincode,state,district,taluka)
               VALUES ($1,$2,$3,$4,$5)
               ON CONFLICT (legacy_id) DO UPDATE SET pincode=EXCLUDED.pincode,
                 state=EXCLUDED.state,district=EXCLUDED.district,taluka=EXCLUDED.taluka,updated_at=now()
               RETURNING legacy_id`,
              [row.legacyId, row.pincode, row.state, row.district, row.taluka],
            );
            await client.query(
              `UPDATE legacy_migration_errors SET resolved_at=now(),last_seen_at=now()
               WHERE source_name='mongodb' AND collection_name='pincodes' AND phase='pincode_import' AND source_id=$1 AND resolved_at IS NULL`,
              [row.legacyId],
            );
            await client.query("RELEASE SAVEPOINT pincode_import_row");
            report.imported += 1;
          } catch (error: any) {
            await client.query("ROLLBACK TO SAVEPOINT pincode_import_row");
            await client.query("RELEASE SAVEPOINT pincode_import_row");
            const errorCode = error?.code === "23505" ? "TARGET_UNIQUE_CONFLICT" : "TARGET_IMPORT_FAILURE";
            const message = errorCode === "TARGET_UNIQUE_CONFLICT" ? "pincode conflicts with a different target record" : "database rejected staged pincode record";
            await recordMigrationError(client, row.legacyId, errorCode, message);
            report.databaseFailures += 1;
          }
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
    cursor = String(batch.rows[batch.rows.length - 1].source_id);
    report.processed += records.length;
    const successful = options.apply ? report.imported : report.processed - report.invalidSource - report.duplicateSourceCode;
    log(`${options.apply ? "processed" : "validated"} ${report.processed}/${total} staged pincodes (${successful} valid)`);
  }
  return report;
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const pool = getPostgresPool();
  try {
    const report = await migrateStagedPincodes(pool, options, (message) => console.log(`[pincode-migrate] ${message}`));
    console.log(`[pincode-migrate] ${JSON.stringify({ ...report, mode: options.apply ? "apply" : "dry-run" })}`);
    if (report.invalidSource || report.duplicateSourceCode || report.databaseFailures) process.exitCode = 2;
  } finally {
    await closePostgresPool();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("[pincode-migrate] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  });
}
