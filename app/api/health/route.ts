import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { domainsEnabled } from "@/lib/domains/vercel";

export const dynamic = "force-dynamic";

/**
 * More queries at once than the pool has connections, each with a value, as a
 * real page sends them. One lone query kept answering on 2026-12-25 while
 * pages with several hung in the connection pooler.
 */
const CHECKS = 12;

/**
 * For uptime monitors: 200 when the app and its database answer, 503
 * otherwise. Does not call Google or the AI provider (they cost money).
 * `domains` says whether owners can connect their own domain (the Vercel API
 * keys are set); it never shows the keys themselves.
 */
export async function GET() {
  const started = Date.now();
  try {
    await Promise.race([
      Promise.all(Array.from({ length: CHECKS }, (_, i) => getDb().execute(sql`select ${i}::int`))),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Database timed out")), 5000)),
    ]);
    return Response.json({ ok: true, db: "ok", domains: domainsEnabled(), ms: Date.now() - started }, { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
