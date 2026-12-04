import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env, requireEnv } from "@/lib/env";
import * as schema from "./schema";

type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as { __sgDb?: Db };

/** Lazily opens one connection pool per server instance. */
export function getDb(): Db {
  if (!globalForDb.__sgDb) {
    const client = postgres(requireEnv(env.databaseUrl, "DATABASE_URL"), {
      max: env.isProduction ? 5 : 2,
      prepare: false,
    });
    globalForDb.__sgDb = drizzle(client, { schema });
  }
  return globalForDb.__sgDb;
}

export { schema };
