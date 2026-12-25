import { afterEach, describe, expect, it } from "vitest";
import { env } from "@/lib/env";
import { parseSiteAddress } from "@/lib/sites/site-address";
import { isAdmin } from "@/lib/sites/takedown";
import { isRetiredPath } from "@/lib/seo/retired";
import { reportEmail } from "@/lib/sites/report-email";

describe("which website someone means", () => {
  it.each([
    ["smile-park", { slug: "smile-park" }],
    [" https://Smile-Park.stacksgpt.com/services?x=1 ", { slug: "smile-park" }],
    ["www.smile-park.stacksgpt.com", { slug: "smile-park" }],
    ["https://stacksgpt.com/directory/b/smile-park", { slug: "smile-park" }],
    ["https://www.stacksgpt.com/de/directory/b/smile-park?ref=x", { slug: "smile-park" }],
    ["https://www.smilepark.co.uk/contact", { domain: "www.smilepark.co.uk" }],
    ["müller.de", { domain: "xn--mller-kva.de" }],
  ])("%s", (typed, expected) => {
    expect(parseSiteAddress(typed)).toEqual(expected);
  });

  it.each(["", "not a site", "https://stacksgpt.com", "www.stacksgpt.com", "a.b.stacksgpt.com"])("rejects %j", (typed) => {
    expect(parseSiteAddress(typed)).toBeNull();
  });
});

describe("who may take websites offline", () => {
  const admins = env.adminEmails;
  const production = env.isProduction;
  const user = { email: "Boss@Example.com", emailVerified: true, isAnonymous: false };
  afterEach(() => {
    env.adminEmails = admins;
    env.isProduction = production;
  });

  it("is nobody until ADMIN_EMAILS is set", () => {
    env.adminEmails = [];
    expect(isAdmin(user)).toBe(false);
  });

  it("is only the listed accounts, with a confirmed address", () => {
    env.adminEmails = ["boss@example.com"];
    env.isProduction = true;
    expect(isAdmin(user)).toBe(true);
    expect(isAdmin({ ...user, emailVerified: false })).toBe(false);
    expect(isAdmin({ ...user, isAnonymous: true })).toBe(false);
    expect(isAdmin({ ...user, email: "other@example.com" })).toBe(false);
  });
});

describe("the report email", () => {
  it("names the website, the reason and where to act", () => {
    const mail = reportEmail({ slug: "smile-park", reason: "misleading", details: "Fake clinic", email: "ana@example.com" }, true);
    expect(mail.subject).toBe("Website reported: smile-park");
    expect(mail.text).toContain("scam");
    expect(mail.text).toContain("Fake clinic");
    expect(mail.text).toContain("ana@example.com");
    expect(mail.text).toMatch(/\/reports$/m);
    // Old news-site addresses (such as /admin) answer 410 on every StacksGPT host.
    expect(isRetiredPath("/reports")).toBe(false);
  });

  it("says when no website has that address", () => {
    expect(reportEmail({ slug: "nope", reason: "other", details: "", email: "" }, false).text).toContain("no website has this address");
  });
});
