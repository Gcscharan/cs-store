/**
 * Read-only MongoDB extraction into a PostgreSQL JSONB staging area.
 * This is a resumable transport stage, not a normalized domain migration.
 * Use a MongoDB account restricted to read access. Without --apply this performs
 * a dry run and does not write to PostgreSQL. --refresh performs a full
 * idempotent upsert sweep to capture source updates older than a checkpoint.
 */
import { MongoClient, Document } from "mongodb";
import { EJSON } from "bson";
import { Pool } from "pg";
import { getPostgresPool } from "./pool";

const SOURCE_NAME = "mongodb";
const DEFAULT_BATCH_SIZE = 250;

function args(): { apply: boolean; refresh: boolean; collections: string[]; batchSize: number } {
  const values = process.argv.slice(2);
  const collectionsArg = values.find((value) => value.startsWith("--collections="));
  const batchArg = values.find((value) => value.startsWith("--batch-size="));
  const batchSize = Number(batchArg?.split("=")[1] || DEFAULT_BATCH_SIZE);
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 2000) {
    throw new Error("--batch-size must be an integer between 1 and 2000");
  }
  const collections = (collectionsArg?.split("=")[1] || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!collections.length) throw new Error("Provide --collections=collectionA,collectionB");
  if (collections.some((name) => !/^[a-zA-Z0-9_.-]{1,120}$/.test(name))) throw new Error("Invalid collection name");
  return { apply: values.includes("--apply"), refresh: values.includes("--refresh"), collections, batchSize };
}

function ejsonId(id: unknown): string {
  return EJSON.stringify(id, { relaxed: false });
}

async function getCheckpoint(pool: Pool, collection: string): Promise<{ id: unknown; count: number }> {
  const result = await pool.query(
    "SELECT last_source_id, scanned_count FROM legacy_migration_checkpoints WHERE source_name=$1 AND collection_name=$2",
    [SOURCE_NAME, collection],
  );
  const row = result.rows[0];
  return { id: row?.last_source_id ? EJSON.parse(row.last_source_id) : undefined, count: Number(row?.scanned_count || 0) };
}

async function resetCheckpoint(pool: Pool, collection: string): Promise<void> {
  await pool.query(
    `INSERT INTO legacy_migration_checkpoints(source_name, collection_name, last_source_id, scanned_count)
     VALUES ($1,$2,NULL,0)
     ON CONFLICT (source_name, collection_name) DO UPDATE
     SET last_source_id=NULL, scanned_count=0, updated_at=now()`,
    [SOURCE_NAME, collection],
  );
}

async function stageBatch(pool: Pool, collection: string, docs: Document[], previousCount: number): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const doc of docs) {
      const sourceId = ejsonId(doc._id);
      await client.query(
        `INSERT INTO legacy_migration_records(source_name, collection_name, source_id, document, source_updated_at)
         VALUES ($1,$2,$3,$4::jsonb,$5)
         ON CONFLICT (source_name, collection_name, source_id) DO UPDATE
         SET document=EXCLUDED.document, source_updated_at=EXCLUDED.source_updated_at, staged_at=now()`,
        [SOURCE_NAME, collection, sourceId, EJSON.stringify(doc, { relaxed: true }), doc.updatedAt instanceof Date ? doc.updatedAt : null],
      );
    }
    const lastId = docs.length ? ejsonId(docs[docs.length - 1]._id) : null;
    await client.query(
      `INSERT INTO legacy_migration_checkpoints(source_name, collection_name, last_source_id, scanned_count)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (source_name, collection_name) DO UPDATE
       SET last_source_id=EXCLUDED.last_source_id, scanned_count=EXCLUDED.scanned_count, updated_at=now()`,
      [SOURCE_NAME, collection, lastId, previousCount + docs.length],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function main(): Promise<void> {
  const options = args();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is required (use a read-only MongoDB account)");
  const mongo = new MongoClient(mongoUri, { readPreference: "primaryPreferred", appName: "vyaparsetu-pg-stager" });
  const pool = options.apply ? getPostgresPool() : undefined;
  try {
    await mongo.connect();
    const dbName = process.env.MONGODB_DATABASE;
    const sourceDb = dbName ? mongo.db(dbName) : mongo.db();
    for (const collectionName of options.collections) {
      const collection = sourceDb.collection(collectionName);
      const total = await collection.countDocuments({});
      if (options.apply && options.refresh) await resetCheckpoint(pool!, collectionName);
      const checkpoint = options.apply ? await getCheckpoint(pool!, collectionName) : { id: undefined, count: 0 };
      const mode = options.apply ? (options.refresh ? "refresh" : "apply") : "dry-run";
      console.log(`[mongo-stage] ${collectionName}: source=${total}, checkpoint=${checkpoint.count}, mode=${mode}`);
      let lastId = checkpoint.id;
      let stagedThisRun = 0;
      while (true) {
        const query: any = lastId === undefined ? {} : { _id: { $gt: lastId } };
        const docs = await collection.find(query).sort({ _id: 1 }).limit(options.batchSize).toArray();
        if (!docs.length) break;
        if (options.apply) await stageBatch(pool!, collectionName, docs, checkpoint.count + stagedThisRun);
        stagedThisRun += docs.length;
        lastId = docs[docs.length - 1]._id;
        console.log(`[mongo-stage] ${collectionName}: scanned=${checkpoint.count + stagedThisRun}/${total}`);
      }
      console.log(`[mongo-stage] ${collectionName}: ${options.apply ? "staged" : "would stage"} ${stagedThisRun} record(s)`);
    }
  } finally {
    await mongo.close();
    if (pool) await pool.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("[mongo-stage] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  });
}
