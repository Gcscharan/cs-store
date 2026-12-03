import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { Pool, PoolClient } from "pg";
import { closePostgresPool, getPostgresPool } from "./pool";

const MIGRATION_LOCK_KEY = "7735721049";
const MIGRATIONS_DIR = path.join(__dirname, "migrations");

export interface MigrationOptions {
  dryRun?: boolean;
  pool?: Pool;
  migrationsDir?: string;
  log?: (message: string) => void;
}

async function ensureMigrationTable(client: PoolClient): Promise<void> {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      checksum_sha256 CHAR(64) NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

export async function runPostgresMigrations(options: MigrationOptions = {}): Promise<string[]> {
  const log = options.log || (() => undefined);
  const directory = options.migrationsDir || MIGRATIONS_DIR;
  const files = (await fs.readdir(directory)).filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort();

  if (options.dryRun) {
    files.forEach((file) => log(`migration file ${file} (applied status not checked)`));
    return files;
  }

  const db = options.pool || getPostgresPool();
  const client = await db.connect();
  const applied: string[] = [];
  let lockAcquired = false;
  try {
    await client.query("SELECT pg_advisory_lock($1::bigint)", [MIGRATION_LOCK_KEY]);
    lockAcquired = true;
    await ensureMigrationTable(client);

    for (const file of files) {
      const alreadyApplied = await client.query("SELECT 1 FROM schema_migrations WHERE version = $1", [file]);
      const sql = await fs.readFile(path.join(directory, file), "utf8");
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");
      if (alreadyApplied.rowCount) {
        const record = await client.query("SELECT checksum_sha256 FROM schema_migrations WHERE version = $1", [file]);
        if (record.rows[0]?.checksum_sha256 !== checksum) {
          throw new Error(`Applied migration was modified: ${file}`);
        }
        continue;
      }

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations(version, checksum_sha256) VALUES ($1, $2)", [file, checksum]);
        await client.query("COMMIT");
        applied.push(file);
        log(`applied ${file}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
    return applied;
  } finally {
    if (lockAcquired) {
      try { await client.query("SELECT pg_advisory_unlock($1::bigint)", [MIGRATION_LOCK_KEY]); } catch { /* client is released below */ }
    }
    client.release();
  }
}

if (require.main === module) {
  const dryRun = process.argv.includes("--dry-run");
  runPostgresMigrations({ dryRun, log: (message) => console.log(`[postgres-migrate] ${message}`) })
    .then((result) => console.log(dryRun
      ? `[postgres-migrate] dry-run listed ${result.length} migration file(s); database state was not checked`
      : `[postgres-migrate] applied ${result.length} migration(s)`))
    .catch((error) => {
      console.error("[postgres-migrate] failed:", error instanceof Error ? error.message : "unknown error");
      process.exitCode = 1;
    })
    .finally(() => closePostgresPool());
}
