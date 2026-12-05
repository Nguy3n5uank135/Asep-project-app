import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

function createPool() {
  const p = new Pool({
    connectionString: databaseUrl,
    max: 5,
    idleTimeoutMillis: 10_000, // drop idle connections before Neon does
    connectionTimeoutMillis: 15_000, // allow time for Neon to wake up
    keepAlive: true,
  });
  // Without this, a dropped idle connection can crash the app
  p.on("error", (err) => {
    console.error("Database pool error (ignored):", err.message);
  });
  return p;
}

export const pool = globalForDb.__arenaNextJsPostgresqlPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);