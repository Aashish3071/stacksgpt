import { describe, expect, it } from "vitest";
import { activePlan, inGrace } from "@/lib/plans";
import { reminderEmail, reminderStage } from "@/lib/billing/reminders";

const until = new Date("2026-12-20T12:00:00Z");
const at = (iso: string) => new Date(iso);

describe("rupee plan grace days", () => {
  const rupee = { planInterval: "monthly", domainUntil: null, plan: "starter", planUntil: until, paddleSubscriptionId: null };
  const paddle = { planInterval: "monthly", domainUntil: null, plan: "starter", planUntil: until, paddleSubscriptionId: "sub_1" };

  it("keeps a one-off plan working for 3 days after it ends", () => {
    expect(activePlan(rupee, at("2026-12-22T12:00:00Z")).id).toBe("starter");
    expect(activePlan(rupee, at("2026-12-23T12:00:01Z")).id).toBe("free");
    expect(inGrace(rupee, at("2026-12-21T00:00:00Z"))).toBe(true);
    expect(inGrace(rupee, at("2026-12-19T00:00:00Z"))).toBe(false);
    expect(inGrace(rupee, at("2026-12-24T00:00:00Z"))).toBe(false);
  });

  it("adds no extra days to Paddle, whose end date already includes them", () => {
    expect(activePlan(paddle, at("2026-12-21T00:00:00Z")).id).toBe("free");
    expect(inGrace(paddle, at("2026-12-21T00:00:00Z"))).toBe(false);
  });

  it("adds no extra days when the caller did not load the subscription", () => {
    expect(activePlan({ plan: "starter", planUntil: until, planInterval: "monthly", domainUntil: null }, at("2026-12-21T00:00:00Z")).id).toBe("free");
  });
});

describe("renewal reminders", () => {
  it("picks the reminder for the time left", () => {
    expect(reminderStage(until, at("2026-12-10T12:00:00Z"))).toBeNull();
    expect(reminderStage(until, at("2026-12-14T12:00:00Z"))).toBe("7d");
    expect(reminderStage(until, at("2026-12-20T00:00:00Z"))).toBe("1d");
    expect(reminderStage(until, at("2026-12-21T00:00:00Z"))).toBe("ended");
    expect(reminderStage(until, at("2026-12-24T00:00:00Z"))).toBeNull();
  });

  it("says when the plan ends, what stops and how to renew", () => {
    const mail = reminderEmail({ stage: "7d", plan: "pro", until, business: "Smile <Studio>", ownDomain: "smile.in", renewUrl: "https://app.stacksgpt.com/studio/sites/1/plan" });
    expect(mail.subject).toBe("Your StacksGPT Pro plan ends on 20 December 2026");
    expect(mail.html).toContain("Smile &lt;Studio&gt;");
    expect(mail.html).toContain("smile.in");
    expect(mail.html).toContain("https://app.stacksgpt.com/studio/sites/1/plan");
    expect(mail.text).toContain("WhatsApp");
  });

  it("says a monthly Starter renewal does not keep the own domain", () => {
    const mail = (domainNeedsYear: boolean, ownDomain: string | null = "cafe.in") => reminderEmail({ stage: "7d", plan: "starter", until, business: "Cafe", ownDomain, domainNeedsYear, renewUrl: "https://x.test/plan" }).text;
    expect(mail(true)).toContain("To keep cafe.in, renew for a year or choose Pro");
    expect(mail(false)).not.toContain("renew for a year");
    expect(mail(true, null)).not.toContain("renew for a year");
  });

  it("gives the last day to renew once the plan has ended", () => {
    const mail = reminderEmail({ stage: "ended", plan: "starter", until, business: "Cafe", ownDomain: null, renewUrl: "https://x.test/plan" });
    expect(mail.subject).toBe("Your StacksGPT Starter plan has ended: renew by 23 December 2026");
    expect(mail.text).not.toContain("stops showing at");
  });
});
