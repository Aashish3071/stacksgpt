/**
 * The counter's SQL against a real Postgres. Runs only when
 * USAGE_TEST_DATABASE_URL points at a database with a service_usage table.
 */
import { beforeAll, describe, expect, it } from "vitest";

const url = process.env.USAGE_TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("service caps in Postgres", () => {
  let takeBlock: typeof import("@/lib/usage").takeBlock;
  let getDb: typeof import("@/lib/db").getDb;
  let sql: typeof import("drizzle-orm").sql;

  beforeAll(async () => {
    ({ takeBlock } = await import("@/lib/usage"));
    ({ getDb } = await import("@/lib/db"));
    ({ sql } = await import("drizzle-orm"));
    await getDb().execute(sql`DELETE FROM service_usage`);
  });

  it("never grants past the cap, however many instances ask at once", async () => {
    const results = await Promise.all(Array.from({ length: 50 }, () => takeBlock("ai", 5, 37)));
    expect(results.reduce((sum, r) => sum + r.granted, 0)).toBe(37);
    expect(await takeBlock("ai", 5, 37)).toEqual({ granted: 0, used: 37 });
  });

  it("starts a new day from zero", async () => {
    await getDb().execute(sql`UPDATE service_usage SET day = day - 1 WHERE service = 'ai'`);
    expect(await takeBlock("ai", 5, 37)).toEqual({ granted: 5, used: 5 });
  });

  it("creates the row for a service seen for the first time", async () => {
    expect(await takeBlock("serp", 2, 10)).toEqual({ granted: 2, used: 2 });
  });
});
