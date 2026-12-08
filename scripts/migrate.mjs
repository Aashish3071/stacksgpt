// Applies database migrations (drizzle/) before a production build on
// Vercel, so a deploy never goes live with code that needs a table the
// database does not have yet. Uses the same log table as `npm run db:migrate`.
// Preview builds skip it: they must not change the production database.
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const onVercel = Boolean(process.env.VERCEL);
if (onVercel && process.env.VERCEL_ENV !== "production") {
  console.log("Migrations: skipped on a preview build.");
  process.exit(0);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.log("Migrations: skipped, DATABASE_URL is not set.");
  process.exit(0);
}

// One connection, no prepared statements, so it also works through Supabase's pooler.
const client = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
  console.log("Migrations: database is up to date.");
} catch (error) {
  console.error("Migrations failed, so this deploy stops here:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
