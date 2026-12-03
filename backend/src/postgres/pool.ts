import { Pool, PoolConfig } from "pg";

let pool: Pool | null = null;

function getPostgresUrl(): string {
  const url = process.env.POSTGRES_URL;
  if (!url) {
    throw new Error("POSTGRES_URL is not configured");
  }
  return url;
}

export function getPostgresPool(): Pool {
  if (!pool) {
    const config: PoolConfig = {
      connectionString: getPostgresUrl(),
      max: Number(process.env.POSTGRES_POOL_MAX || 10),
      idleTimeoutMillis: Number(process.env.POSTGRES_IDLE_TIMEOUT_MS || 30_000),
      connectionTimeoutMillis: Number(process.env.POSTGRES_CONNECT_TIMEOUT_MS || 5_000),
      application_name: "vyaparsetu-api",
    };
    if (process.env.POSTGRES_SSL === "true") {
      config.ssl = { rejectUnauthorized: process.env.POSTGRES_SSL_REJECT_UNAUTHORIZED !== "false" };
    }
    pool = new Pool(config);
    pool.on("error", (error) => {
      // Do not log connection strings, query values, or uploaded content.
      console.error("[PostgreSQL] idle pool client error", error.message);
    });
  }
  return pool;
}

export async function checkPostgresConnection(): Promise<{ connected: boolean }> {
  const client = await getPostgresPool().connect();
  try {
    await client.query("SELECT 1");
    return { connected: true };
  } finally {
    client.release();
  }
}

export async function closePostgresPool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = null;
  await current.end();
}
