/** Read-only comparison of current Mongo documents with their JSONB staging copies. */
import { MongoClient, Document } from "mongodb";
import { EJSON } from "bson";
import { closePostgresPool, getPostgresPool } from "./pool";

const SOURCE_NAME = "mongodb";
const DEFAULT_BATCH_SIZE = 250;

export interface StagedDocument {
  source_id: string;
  document: unknown;
}

export interface StagingReconciliation {
  collection: string;
  sourceCount: number;
  targetCount: number;
  matched: number;
  missing: number;
  mismatched: number;
  extra: number;
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().map((key) => `${JSON.stringify(key)}:${stableJson(object[key])}`).join(",")}}`;
}

function sourceId(document: Document): string {
  return EJSON.stringify(document._id, { relaxed: false });
}

function normalizedSourceDocument(document: Document): unknown {
  return JSON.parse(EJSON.stringify(document, { relaxed: true }));
}

export function countDocumentMatches(
  sourceDocuments: Document[],
  stagedDocuments: StagedDocument[],
): Pick<StagingReconciliation, "matched" | "missing" | "mismatched"> {
  const stagedById = new Map(stagedDocuments.map((row) => [row.source_id, row.document]));
  let matched = 0;
  let missing = 0;
  let mismatched = 0;

  for (const document of sourceDocuments) {
    const id = sourceId(document);
    if (!stagedById.has(id)) {
      missing += 1;
      continue;
    }
    if (stableJson(normalizedSourceDocument(document)) !== stableJson(stagedById.get(id))) {
      mismatched += 1;
      continue;
    }
    matched += 1;
  }

  return { matched, missing, mismatched };
}

function getOptions(): { collections: string[]; batchSize: number } {
  const args = process.argv.slice(2);
  const rawCollections = args.find((value) => value.startsWith("--collections="))?.split("=")[1] || "";
  const collections = rawCollections.split(",").map((value) => value.trim()).filter(Boolean);
  const batchSize = Number(args.find((value) => value.startsWith("--batch-size="))?.split("=")[1] || DEFAULT_BATCH_SIZE);
  if (!collections.length || collections.some((name) => !/^[a-zA-Z0-9_.-]{1,120}$/.test(name))) {
    throw new Error("Provide valid --collections=collectionA,collectionB");
  }
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 2000) {
    throw new Error("--batch-size must be an integer between 1 and 2000");
  }
  return { collections, batchSize };
}

async function reconcileCollection(
  collectionName: string,
  sourceCollection: ReturnType<ReturnType<MongoClient["db"]>["collection"]>,
  batchSize: number,
): Promise<StagingReconciliation> {
  const pool = getPostgresPool();
  const sourceCount = await sourceCollection.countDocuments({});
  const targetCountResult = await pool.query<{ count: string }>(
    "SELECT count(*)::text AS count FROM legacy_migration_records WHERE source_name=$1 AND collection_name=$2",
    [SOURCE_NAME, collectionName],
  );
  const targetCount = Number(targetCountResult.rows[0]?.count || 0);
  let matched = 0;
  let missing = 0;
  let mismatched = 0;
  let lastId: unknown;

  while (true) {
    const query: Document = lastId === undefined ? {} : { _id: { $gt: lastId } };
    const documents = await sourceCollection.find(query).sort({ _id: 1 }).limit(batchSize).toArray();
    if (!documents.length) break;

    const ids = documents.map(sourceId);
    const stagedResult = await pool.query<StagedDocument>(
      `SELECT source_id, document FROM legacy_migration_records
       WHERE source_name=$1 AND collection_name=$2 AND source_id=ANY($3::text[])`,
      [SOURCE_NAME, collectionName, ids],
    );
    const counts = countDocumentMatches(documents, stagedResult.rows);
    matched += counts.matched;
    missing += counts.missing;
    mismatched += counts.mismatched;
    lastId = documents[documents.length - 1]._id;
  }

  return {
    collection: collectionName,
    sourceCount,
    targetCount,
    matched,
    missing,
    mismatched,
    extra: targetCount - matched - mismatched,
  };
}

async function main(): Promise<void> {
  const { collections, batchSize } = getOptions();
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI is required (use a read-only MongoDB account)");
  const mongo = new MongoClient(mongoUri, { readPreference: "primaryPreferred", appName: "vyaparsetu-pg-staging-reconcile" });
  const dbName = process.env.MONGODB_DATABASE;
  try {
    await mongo.connect();
    const sourceDb = dbName ? mongo.db(dbName) : mongo.db();
    const results: StagingReconciliation[] = [];
    for (const collectionName of collections) {
      const result = await reconcileCollection(collectionName, sourceDb.collection(collectionName), batchSize);
      results.push(result);
      console.log(JSON.stringify(result));
    }
    const totals = results.reduce((acc, row) => ({
      sourceCount: acc.sourceCount + row.sourceCount,
      targetCount: acc.targetCount + row.targetCount,
      matched: acc.matched + row.matched,
      missing: acc.missing + row.missing,
      mismatched: acc.mismatched + row.mismatched,
      extra: acc.extra + row.extra,
    }), { sourceCount: 0, targetCount: 0, matched: 0, missing: 0, mismatched: 0, extra: 0 });
    console.log(JSON.stringify({ totals }));
    if (totals.missing || totals.mismatched || totals.extra || totals.sourceCount !== totals.targetCount) {
      process.exitCode = 2;
    }
  } finally {
    await mongo.close();
    await closePostgresPool();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error("[mongo-stage-reconcile] failed:", error instanceof Error ? error.message : "unknown error");
    process.exitCode = 1;
  });
}
