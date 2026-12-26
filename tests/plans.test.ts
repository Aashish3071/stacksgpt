import { describe, expect, it, vi } from "vitest";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { renderCustom } from "@/lib/sites/custom";
import { SITE_TEXT } from "@/lib/sites/languages";
import { activePlan, aedInUsd, currencyFor, domainEnds, monthStart, PLANS, PRICES } from "@/lib/plans";
import { gatewayFor } from "@/lib/billing/config";

vi.mock("@/lib/ai/freemodel", () => ({ completeText: vi.fn() }));
vi.mock("@/lib/sites/build-steps", () => ({ buildHome: vi.fn(), buildStart: vi.fn(), buildOnePage: vi.fn(), prepareImages: vi.fn(), translateOne: vi.fn() }));
vi.mock("@/lib/sites/store", () => ({ addMessages: vi.fn(), getOwnedSite: vi.fn(), updateSiteContent: vi.fn() }));
const { completeText } = await import("@/lib/ai/freemodel");
const { inSecondLanguage, keepsParts, pagesToTranslate, translatePage, unfence } = await import("@/lib/sites/translate");
const { translateSteps } = await import("@/lib/sites/build-job");

const place = demoPlace("demo-smile-studio-dental")!;
const base = templateContent("dentist", { name: place.name, area: place.area });
const home = `<header><a href="{{page_home_href}}">Home</a></header><main><h1>Welcome</h1><p>{{phone}}</p><sg-hours></sg-hours></main><footer>Footer</footer>`;
const code = { html: home, css: "", fonts: [], pages: [{ id: "about" as const, html: home.replace("Welcome", "About us") }] };

const monthly = { planInterval: "monthly", domainUntil: null };

describe("plans", () => {
  it("give each plan its limits", () => {
    expect(PLANS.free).toMatchObject({ editsPerMonth: 10, badge: true, customDomain: false, languages: 1 });
    expect(PLANS.starter).toMatchObject({ editsPerMonth: 50, badge: false, customDomain: false, languages: 1 });
    expect(PLANS.pro).toMatchObject({ editsPerMonth: 150, badge: false, customDomain: true, languages: 2 });
    expect(PRICES.starter.USD.monthly).toBe(15);
    expect(PRICES.pro.GBP.monthly).toBe(25);
  });

  it("treat unknown and lapsed plans as Free", () => {
    const now = new Date("2026-12-08T12:00:00Z");
    expect(activePlan({ ...monthly, plan: "pro" }, now).id).toBe("pro");
    expect(activePlan({ ...monthly, plan: "gold" }, now).id).toBe("free");
    expect(activePlan({ ...monthly, plan: "starter", planUntil: new Date("2026-12-01T00:00:00Z") }, now).id).toBe("free");
    expect(activePlan({ ...monthly, plan: "starter", planUntil: new Date("2027-01-01T00:00:00Z") }, now).id).toBe("starter");
  });

  it("show prices in the visitor's currency", () => {
    expect(currencyFor("GB", "en")).toBe("GBP");
    expect(currencyFor("IN", "en")).toBe("INR");
    expect(currencyFor("AE", "en")).toBe("AED");
    expect(currencyFor("de", "en")).toBe("EUR");
    expect(currencyFor("US", "de")).toBe("USD");
    expect(currencyFor(null, "fr")).toBe("EUR");
    expect(currencyFor(undefined, "en")).toBe("USD");
  });

  it("reset edits at the start of the month", () => {
    expect(monthStart(new Date("2026-12-08T12:00:00Z")).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });
});

describe("footer badge", () => {
  it("shows Made with StacksGPT unless the plan removes it", () => {
    const content = { ...base, code };
    expect(renderCustom(place, content).body).toContain("Made with StacksGPT");
    expect(renderCustom(place, content, undefined, { badge: false }).body).not.toContain("Made with StacksGPT");
  });

  it("links to the business's directory page and to the StacksGPT home page", () => {
    const content = { ...base, code };
    const listed = "https://stacksgpt.com/directory/b/smile";
    const body = renderCustom(place, content, "smile", { badgeHref: listed }).body;
    expect(body).toContain(`<a href="${listed}" rel="noopener">Made with StacksGPT</a>`);
    expect(body).toMatch(/<a href="https:\/\/[^/"]+\/\?utm_source=customer_site&amp;[^"]*utm_content=smile"[^>]*>Make your site with StacksGPT<\/a>/);
    expect(renderCustom(place, content, "smile", { badge: false }).body).not.toContain("Make your site");
  });

  it("invites visitors in every site language", () => {
    for (const t of Object.values(SITE_TEXT)) expect(t.makeYours).toContain("{brand}");
    expect(new Set(Object.values(SITE_TEXT).map((t) => t.makeYours)).size).toBe(Object.keys(SITE_TEXT).length);
  });

  it("adds the language switch on Pro sites", () => {
    const body = renderCustom(place, { ...base, code }, "smile", {
      languages: [
        { label: "English", href: "/", current: true, lang: "en" },
        { label: "Deutsch", href: "/de", current: false, lang: "de" },
      ],
    }).body;
    expect(body).toContain('<strong lang="en">English</strong>');
    expect(body).toContain('<a href="/de" hreflang="de" lang="de">Deutsch</a>');
  });
});

describe("second language", () => {
  it("translates every built page, one step each", () => {
    const content = { ...base, code };
    expect(pagesToTranslate(content)).toEqual(["home", "about"]);
    expect(translateSteps(["home", "about"])).toEqual(["tr:home", "tr:about"]);
  });

  it("shows translated pages and keeps the rest in the main language", () => {
    const content = { ...base, code, second: { language: "de" as const, pages: [{ id: "home" as const, html: home.replace("Welcome", "Willkommen") }] } };
    const shown = inSecondLanguage(content)!;
    expect(shown.language).toBe("de");
    expect(shown.code?.html).toContain("Willkommen");
    expect(shown.code?.pages?.[0].html).toContain("About us");
    expect(inSecondLanguage({ ...base, code })).toBeNull();
  });

  it("checks the translation kept tokens and live parts", () => {
    expect(keepsParts(home, home.replace("Welcome", "Willkommen"))).toBe(true);
    expect(keepsParts(home, home.replace("{{phone}}", "0123"))).toBe(false);
    expect(keepsParts(home, home.replace("<sg-hours></sg-hours>", ""))).toBe(false);
    expect(unfence("```html\n<p>Hallo</p>\n```")).toBe("<p>Hallo</p>");
  });

  it("rejects a translation that dropped the live parts", async () => {
    vi.mocked(completeText).mockResolvedValueOnce({ ok: true, text: home.replace("Welcome", "Willkommen") });
    expect(await translatePage(home, "en", "de", Date.now() + 60_000)).toMatchObject({ ok: true });
    vi.mocked(completeText).mockResolvedValueOnce({ ok: true, text: home.replace("{{phone}}", "") });
    expect(await translatePage(home, "en", "de", Date.now() + 60_000)).toMatchObject({ ok: false });
  });
});

describe("plan features", () => {
  it("gives email alerts and visitor stats to Starter and Pro only", () => {
    expect(PLANS.free).toMatchObject({ alerts: false, stats: false, prioritySupport: false, premiumModel: false });
    expect(PLANS.starter).toMatchObject({ alerts: true, stats: true, prioritySupport: false });
    expect(PLANS.pro).toMatchObject({ alerts: true, stats: true, prioritySupport: true, premiumModel: true });
  });
});

describe("own domains", () => {
  const now = new Date("2026-12-27T00:00:00Z");
  const until = new Date("2027-12-01T00:00:00Z");
  const has = (plan: string, planInterval: string | null, domainUntil: Date | null = null, at = now) => activePlan({ plan, planUntil: until, planInterval, domainUntil }, at).customDomain;

  it("come with Pro and with yearly plans, not with Starter paid monthly", () => {
    expect(has("pro", "monthly")).toBe(true);
    expect(has("pro", "yearly")).toBe(true);
    expect(has("starter", "yearly")).toBe(true);
    expect(has("starter", "monthly")).toBe(false);
    expect(has("starter", null)).toBe(false);
    expect(has("free", "yearly")).toBe(false);
    // A yearly plan that has ended is Free.
    expect(has("starter", "yearly", null, new Date("2027-12-02T00:00:00Z"))).toBe(false);
  });

  it("stay on a Starter site that had them until its paid time ends", () => {
    const end = new Date("2027-01-10T00:00:00Z");
    expect(has("starter", "monthly", end)).toBe(true);
    expect(has("starter", "monthly", end, new Date("2027-01-11T00:00:00Z"))).toBe(false);
    expect(domainEnds({ plan: "starter", planInterval: "monthly", domainUntil: end }, now)).toEqual(end);
    expect(domainEnds({ plan: "starter", planInterval: "yearly", domainUntil: end }, now)).toBeNull();
    expect(domainEnds({ plan: "pro", planInterval: "monthly", domainUntil: end }, now)).toBeNull();
  });
});

describe("Starter and Pro split", () => {
  const now = new Date("2026-12-25T00:00:00Z");
  it("keeps bookings, customer records and the Monday email for Pro", () => {
    expect(PLANS.starter).toMatchObject({ bookings: false, crm: false, weeklyEmail: false, seoCheck: "monthly" });
    expect(PLANS.pro).toMatchObject({ bookings: true, crm: true, weeklyEmail: true, seoCheck: "weekly" });
  });

  it("leaves them on for a Starter site until the time it had paid for ends", () => {
    const site = { ...monthly, plan: "starter", planUntil: new Date("2027-06-01T00:00:00Z"), legacyUntil: new Date("2027-01-10T00:00:00Z") };
    expect(activePlan(site, now)).toMatchObject({ id: "starter", bookings: true, crm: true, weeklyEmail: true, editsPerMonth: 50 });
    expect(activePlan(site, new Date("2027-01-11T00:00:00Z"))).toMatchObject({ id: "starter", bookings: false, crm: false, weeklyEmail: false });
    expect(activePlan({ ...monthly, ...site, planUntil: new Date("2026-12-01T00:00:00Z") }, now).id).toBe("free");
    expect(activePlan({ ...monthly, ...site, plan: "pro" }, now)).toBe(PLANS.pro);
  });
});

describe("UAE prices", () => {
  it("are AED 49 and 99 a month, yearly 10 months", () => {
    expect(PRICES.starter.AED).toEqual({ monthly: 49, yearly: 490 });
    expect(PRICES.pro.AED).toEqual({ monthly: 99, yearly: 990 });
  });

  it("charge the dollar amount at the peg", () => {
    expect(aedInUsd(49)).toBe(13.34);
    expect(aedInUsd(99)).toBe(26.96);
  });

  it("stay in dollars until the Paddle overrides are switched on", () => {
    expect(gatewayFor("AE", "en")).toEqual({ gateway: "paddle", currency: "USD" });
  });
});
