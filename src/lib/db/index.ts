import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Lazily-initialised Drizzle client.
 *
 * We avoid connecting at import time so that `next build` (and unit tests that
 * never touch the database) do not require a live Postgres connection. The
 * connection is created on first use and cached on `globalThis` to survive
 * module reloads during local development.
 */
const globalForDb = globalThis as unknown as {
  __qgaiClient?: postgres.Sql;
};

function getClient(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
  }
  if (!globalForDb.__qgaiClient) {
    globalForDb.__qgaiClient = postgres(url, { max: 1 });
  }
  return globalForDb.__qgaiClient;
}

let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;

export function getDb() {
  if (!_db) {
    _db = drizzle(getClient(), { schema });
  }
  return _db;
}
