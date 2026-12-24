import { describe, expect, it } from "vitest";
import { PLANS } from "@/lib/plans";
import { upgradeReason, type UpgradeFacts } from "@/lib/upgrade";

const resets = new Date("2026-12-17T00:00:00Z");
const base: UpgradeFacts = {
  plan: PLANS.free,
  published: true,
  address: "smile.stacksgpt.com",
  weekViews: 0,
  unread: 0,
  credits: { used: 1, limit: 10, resets },
  nextLimit: (to) => PLANS[to].editsPerMonth,
};

describe("upgrade reason", () => {
  it("puts used-up credits first, on any plan below Pro", () => {
    expect(upgradeReason({ ...base, unread: 3, credits: { used: 10, limit: 10, resets } })).toMatchObject({ kind: "credits", to: "starter", nextLimit: 50 });
    expect(upgradeReason({ ...base, plan: PLANS.starter, credits: { used: 50, limit: 50, resets } })).toMatchObject({ kind: "credits", to: "pro", nextLimit: 150 });
    expect(upgradeReason({ ...base, plan: PLANS.pro, credits: { used: 150, limit: 150, resets } })).toBeNull();
  });

  it("names the owner's own enquiries, then visits, then the domain", () => {
    expect(upgradeReason({ ...base, unread: 2, weekViews: 9 })).toEqual({ kind: "enquiries", to: "starter", n: 2 });
    expect(upgradeReason({ ...base, weekViews: 9 })).toEqual({ kind: "visits", to: "starter", n: 9 });
    expect(upgradeReason({ ...base, weekViews: 2 })).toEqual({ kind: "domain", to: "starter", address: "smile.stacksgpt.com" });
  });

  it("says nothing before the site is live, or to a paid site with credits left", () => {
    expect(upgradeReason({ ...base, published: false, address: null, weekViews: 9 })).toBeNull();
    expect(upgradeReason({ ...base, plan: PLANS.starter, unread: 2, weekViews: 50 })).toBeNull();
  });

  it("suggests Pro's online bookings when enquiries pile up on Starter", () => {
    const busy = { ...base, plan: PLANS.starter, unread: 3 };
    expect(upgradeReason(busy)).toEqual({ kind: "bookings", to: "pro", n: 3 });
    expect(upgradeReason({ ...busy, plan: { ...PLANS.starter, bookings: true } })).toBeNull();
    expect(upgradeReason({ ...busy, plan: PLANS.pro })).toBeNull();
  });
});
