import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkoutPath, choosePath, decodeIntent, encodeIntent, parseIntent, upgradePath } from "@/lib/billing/intent";
import { compareRows } from "@/lib/plan-features";

describe("plan intent", () => {
  it("accepts only paid plans and defaults to yearly", () => {
    expect(parseIntent("starter")).toEqual({ plan: "starter", interval: "monthly" });
    expect(parseIntent("PRO", "yearly")).toEqual({ plan: "pro", interval: "yearly" });
    expect(parseIntent("pro", "weekly")).toEqual({ plan: "pro", interval: "monthly" });
    expect(parseIntent("pro", "monthly")).toEqual({ plan: "pro", interval: "monthly" });
    expect(parseIntent("free")).toBeNull();
    expect(parseIntent(undefined)).toBeNull();
    expect(parseIntent(["starter"])).toBeNull();
  });

  it("builds the picker and checkout paths", () => {
    expect(upgradePath({ plan: "starter", interval: "yearly" })).toBe("/studio/upgrade?plan=starter&interval=yearly");
    expect(checkoutPath("site_1", { plan: "pro", interval: "monthly" })).toBe("/studio/sites/site_1/plan?plan=pro&interval=monthly&checkout=1");
  });

  it("sends the Studio's upgrade buttons to the plan choice, never straight to payment", () => {
    expect(choosePath("site_1", { plan: "starter", interval: "yearly" })).toBe("/studio/sites/site_1/plan?plan=starter&interval=yearly");
    // Only what follows a choice on the pricing page may open the payment at once.
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : []));
    const direct = ["app", "components"].flatMap(files).filter((f) => /checkoutPath\(/.test(readFileSync(f, "utf8")));
    expect(direct.sort()).toEqual(["app/studio/upgrade/page.tsx", "components/studio/PlanIntent.tsx"]);
  });

  it("compares the plans from what they really include", () => {
    const rows = Object.fromEntries(compareRows("monthly").map((r) => [r.key, r.in]));
    for (const key of ["noBadge", "whatsapp", "stats", "alerts", "seoMonthly"]) expect(rows[key]).toEqual({ starter: true, pro: true });
    for (const key of ["bookings", "crm", "weekly", "language", "priority", "seoWeekly"]) expect(rows[key]).toEqual({ starter: false, pro: true });
    expect(rows.pages).toBeUndefined();
    // Own domains: Pro always, Starter only when paid yearly.
    expect(rows.domain).toEqual({ starter: false, pro: true });
    expect(compareRows("yearly").find((r) => r.key === "domain")?.in).toEqual({ starter: true, pro: true });
  });

  it("keeps a stored intent for a day", () => {
    const now = Date.UTC(2026, 11, 9);
    const raw = JSON.stringify({ plan: "pro", interval: "yearly", at: now - 3600_000 });
    expect(decodeIntent(raw, now)).toEqual({ plan: "pro", interval: "yearly" });
    expect(decodeIntent(JSON.stringify({ plan: "pro", interval: "yearly", at: now - 25 * 3600_000 }), now)).toBeNull();
    expect(decodeIntent("not json", now)).toBeNull();
    expect(decodeIntent(null, now)).toBeNull();
    expect(decodeIntent(encodeIntent({ plan: "starter", interval: "monthly" }))).toEqual({ plan: "starter", interval: "monthly" });
  });
});

describe("what a bought plan unlocks", () => {
  it("lists only what Free does not have", async () => {
    const { unlockedFeatures } = await import("@/lib/plan-features");
    const { PLANS, planFor } = await import("@/lib/plans");
    expect(unlockedFeatures(PLANS.free)).toEqual([]);
    expect(unlockedFeatures(PLANS.starter)).toEqual(["noBadge", "whatsapp", "seoMonthly", "alerts", "stats"]);
    expect(unlockedFeatures(planFor("starter", "yearly"))).toContain("domain");
    expect(unlockedFeatures(PLANS.pro)).toEqual(expect.arrayContaining(["domain", "bookings", "crm", "weekly", "language", "priority"]));
  });
});
