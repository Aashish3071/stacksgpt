import { describe, expect, it } from "vitest";
import { supportEmail } from "@/lib/support-email";
import { bestPlan } from "@/app/studio/help/topics";
import { PLANS } from "@/lib/plans";

const base = { email: "owner@example.com", name: "Ana", topic: "Publishing or domain", message: "My domain <b>won't</b> connect", appUrl: "https://app.stacksgpt.com" };

describe("help requests", () => {
  it("marks Pro requests as priority", () => {
    const pro = supportEmail({ ...base, planName: "Pro", priority: true });
    expect(pro.subject.startsWith("[Priority] ")).toBe(true);
    const free = supportEmail({ ...base, planName: "Free", priority: false });
    expect(free.subject).not.toContain("Priority");
  });

  it("escapes the message in HTML and names the website", () => {
    const mail = supportEmail({ ...base, planName: "Starter", priority: false, site: { id: "site_1", address: "https://ana.stacksgpt.com", planName: "Starter" } });
    expect(mail.html).toContain("&lt;b&gt;won&#39;t&lt;/b&gt;");
    expect(mail.text).toContain("https://app.stacksgpt.com/studio/sites/site_1");
  });

  it("uses the best plan across the owner's websites", () => {
    expect(bestPlan([PLANS.free, PLANS.pro, PLANS.starter]).id).toBe("pro");
    expect(bestPlan([PLANS.free]).id).toBe("free");
    expect(bestPlan([]).id).toBe("free");
  });
});
