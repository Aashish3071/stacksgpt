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
      // Fail fast instead of waiting when the database or its pooler is full.
      connect_timeout: 10,
      // One query at a time per connection. Supabase's pooler (Supavisor
      // before 2.10, port 6543) loses the answers to queries sent together on
      // one connection: the page hangs, and the stuck database session then
      // fails the next person's query with "statement timeout".
      max_pipeline: 1,
      // If the pooler still stops answering, fail instead of hanging until
      // Vercel stops the function after 300 seconds.
      query_timeout: 30,
    });
    globalForDb.__sgDb = drizzle(client, { schema });
  }
  return globalForDb.__sgDb;
}

export { schema };
