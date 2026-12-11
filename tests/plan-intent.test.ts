import { describe, expect, it } from "vitest";
import { checkoutPath, decodeIntent, encodeIntent, parseIntent, upgradePath } from "@/lib/billing/intent";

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
