import { randomUUID } from "crypto";
import { existsSync } from "fs";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

const TEST_DB_PREFIX = "vyaparasetu_test_";
const BLOCKED_URI = "mongodb://127.0.0.1:1/vyaparasetu_test_blocked";

export interface IsolatedMongoContext {
  uri: string;
  databaseName: string;
  host: string;
  port: number;
}

type GlobalWithIsolatedMongo = typeof globalThis & {
  __isolatedMongoReplicaSet?: MongoMemoryReplSet;
  __isolatedMongoContext?: IsolatedMongoContext;
};

const globalState = globalThis as GlobalWithIsolatedMongo;
let allowedUri: string | null = null;
let patchedConnections = false;

/**
 * Install fail-closed Mongoose connection guards. No test can connect to a
 * developer or production URI through the shared Mongoose singleton.
 */
function installConnectionGuards(): void {
  if (patchedConnections) return;

  const originalConnect = mongoose.connect.bind(mongoose);
  const originalCreateConnection = mongoose.createConnection.bind(mongoose);

  (mongoose as any).connect = (uri: string, ...args: unknown[]) => {
    if (!allowedUri || uri !== allowedUri) {
      throw new Error("Blocked MongoDB connection: tests may connect only to the isolated in-memory replica set.");
    }
    return originalConnect(uri, ...(args as [any]));
  };

  (mongoose as any).createConnection = (uri?: string, ...args: unknown[]) => {
    if (!allowedUri || uri !== allowedUri) {
      throw new Error("Blocked MongoDB connection: tests may create connections only to the isolated in-memory replica set.");
    }
    return originalCreateConnection(uri, ...(args as [any]));
  };

  patchedConnections = true;
}

function assertTestEnvironment(): void {
  if (process.env.NODE_ENV !== "test") {
    throw new Error("Isolated MongoDB setup requires NODE_ENV=test.");
  }
  if (process.env.TEST_DB_ISOLATION !== "mongodb-memory-replset") {
    throw new Error("TEST_DB_ISOLATION must be mongodb-memory-replset before starting backend tests.");
  }
}

export function getIsolatedMongoContext(): IsolatedMongoContext | null {
  return globalState.__isolatedMongoContext ?? null;
}

/** Assert the active Mongoose connection is owned by this suite's test replset. */
export function assertIsolatedMongoConnection(): IsolatedMongoContext {
  const context = getIsolatedMongoContext();
  if (!context || !globalState.__isolatedMongoReplicaSet) {
    throw new Error("No isolated MongoDB replica set is active for this test suite.");
  }
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Mongoose is not connected to the isolated test database.");
  }
  if (
    mongoose.connection.name !== context.databaseName ||
    mongoose.connection.host !== context.host ||
    mongoose.connection.port !== context.port
  ) {
    throw new Error("Refusing database operation: Mongoose is connected outside the isolated test database.");
  }
  return context;
}

/** Start one unique, local-only replica set and connect Mongoose to its DB. */
export async function startIsolatedMongoReplSet(): Promise<IsolatedMongoContext> {
  assertTestEnvironment();
  if (globalState.__isolatedMongoContext) return assertIsolatedMongoConnection();

  installConnectionGuards();

  const databaseName = `${TEST_DB_PREFIX}${randomUUID().replace(/-/g, "")}`;
  const configuredSystemBinary = process.env.MONGOMS_SYSTEM_BINARY;
  const homebrewSystemBinary = "/opt/homebrew/bin/mongod";
  const systemBinary = configuredSystemBinary || (existsSync(homebrewSystemBinary) ? homebrewSystemBinary : undefined);
  const startupTimeoutMs = Math.max(
    60_000,
    Number(process.env.MONGOMS_STARTUP_TIMEOUT) || 120_000,
  );

  const replSet = new MongoMemoryReplSet({
    ...(systemBinary ? { binary: { systemBinary } } : {}),
    instanceOpts: [{ ip: "127.0.0.1", launchTimeout: startupTimeoutMs }],
    replSet: {
      count: 1,
      dbName: databaseName,
      ip: "127.0.0.1",
      storageEngine: "wiredTiger",
    },
  });
  globalState.__isolatedMongoReplicaSet = replSet;

  try {
    await replSet.start();
  } catch (error) {
    await replSet.stop().catch(() => undefined);
    delete globalState.__isolatedMongoReplicaSet;
    throw error;
  }

  const uri = replSet.getUri(databaseName, "127.0.0.1");
  const parsed = new URL(uri);
  if (parsed.protocol !== "mongodb:" || parsed.hostname !== "127.0.0.1" || !parsed.port) {
    await replSet.stop();
    throw new Error("MongoMemoryReplSet did not return an ephemeral loopback URI; refusing database setup.");
  }

  const context: IsolatedMongoContext = {
    uri,
    databaseName,
    host: parsed.hostname,
    port: Number(parsed.port),
  };

  globalState.__isolatedMongoContext = context;
  allowedUri = uri;
  process.env.MONGODB_URI = uri;
  process.env.MONGO_URI = uri;
  process.env.TEST_MONGO_DATABASE_NAME = databaseName;

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 30_000 });
    assertIsolatedMongoConnection();
    return context;
  } catch (error) {
    await stopIsolatedMongoReplSet();
    throw error;
  }
}

/** Drop only this suite's uniquely named in-memory database, then stop mongod. */
export async function stopIsolatedMongoReplSet(): Promise<void> {
  const context = getIsolatedMongoContext();
  const replSet = globalState.__isolatedMongoReplicaSet;

  try {
    if (context && replSet && mongoose.connection.readyState === 1) {
      assertIsolatedMongoConnection();
      if (!context.databaseName.startsWith(TEST_DB_PREFIX)) {
        throw new Error("Refusing to drop a database without the isolated test prefix.");
      }
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  } finally {
    if (replSet) await replSet.stop();
    delete globalState.__isolatedMongoReplicaSet;
    delete globalState.__isolatedMongoContext;
    allowedUri = null;
    process.env.MONGODB_URI = BLOCKED_URI;
    process.env.MONGO_URI = BLOCKED_URI;
    delete process.env.TEST_MONGO_DATABASE_NAME;
  }
}
