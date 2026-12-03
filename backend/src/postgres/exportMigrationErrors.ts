import { closePostgresPool, getPostgresPool } from "./pool";
import { Pool } from "pg";

function parseArgs(argv: string[]): { collection?: string; includeSource: boolean; includeResolved: boolean; limit: number } {
  const collection = argv.find((item) => item.startsWith("--collection="))?.split("=")[1];
  const limit = Number(argv.find((item) => item.startsWith("--limit="))?.split("=")[1] || 1000);
  if (collection && !/^[a-zA-Z0-9_.-]{1,120}$/.test(collection)) throw new Error("Invalid collection name");
  if (!Number.isInteger(limit) || limit < 1 || limit > 10000) throw new Error("--limit must be between 1 and 10000");
  return { collection, includeSource: argv.includes("--include-source-records"), includeResolved: argv.includes("--include-resolved"), limit };
}

export async function exportMigrationErrors(options: ReturnType<typeof parseArgs>, poolOverride?: Pool): Promise<number> {
  const pool = poolOverride || getPostgresPool();
  try {
    const filters: string[] = [];
    const values: any[] = [];
    if (options.collection) {
      values.push(options.collection);
      filters.push(`e.collection_name=$${values.length}`);
    }
    if (!options.includeResolved) filters.push("e.resolved_at IS NULL");
    values.push(options.limit);
    const sourceField = options.includeSource ? ",s.document AS source_document" : "";
    const sourceJoin = options.includeSource
      ? "LEFT JOIN legacy_migration_records s ON s.source_name=e.source_name AND s.collection_name=e.collection_name AND s.source_id=e.source_id"
      : "";
    const where = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
    const result = await pool.query(
      `SELECT e.source_name,e.collection_name,e.phase,e.source_id,e.error_code,e.error_message,
              e.attempts,e.first_seen_at,e.last_seen_at,e.resolved_at${sourceField}
       FROM legacy_migration_errors e ${sourceJoin} ${where}
       ORDER BY e.last_seen_at,e.collection_name,e.source_id LIMIT $${values.length}`,
      values,
    );
    for (const row of result.rows) console.log(JSON.stringify(row));
    return result.rowCount || 0;
  } finally {
    if (!poolOverride) await closePostgresPool();
  }
}

if (require.main === module) {
  try {
    const options = parseArgs(process.argv.slice(2));
    exportMigrationErrors(options)
      .then((count) => console.error(`[migration-errors] exported ${count} row(s)`))
      .catch((error) => {
        console.error("[migration-errors] failed:", error instanceof Error ? error.message : "unknown error");
        process.exitCode = 1;
      });
  } catch (error) {
    console.error("[migration-errors] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  }
}
