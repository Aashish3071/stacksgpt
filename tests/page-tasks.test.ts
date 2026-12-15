import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/sites/build-steps", () => ({ buildHome: vi.fn(), buildStart: vi.fn(), buildOnePage: vi.fn(), editOnePage: vi.fn(), prepareImages: vi.fn(), translateOne: vi.fn() }));
vi.mock("@/lib/sites/store", () => ({ addMessages: vi.fn(), getOwnedSite: vi.fn(), updateSiteContent: vi.fn() }));

const { pageTasksJob, taskReport } = await import("@/lib/sites/build-job");
import type { SiteContent } from "@/lib/sites/content";

const code = (pages: string[]) =>
  ({ fonts: [], css: "", html: "<main>home</main>", pages: pages.map((id) => ({ id, html: `<main>${id}</main>` })) }) as unknown as SiteContent["code"];

describe("page tasks from one chat message", () => {
  it("runs each page, then a check", () => {
    const job = pageTasksJob([
      { page: "about", task: "Create the About page" },
      { page: "contact", task: "Create the Contact page" },
    ]);
    expect(job.steps).toEqual(["edit:about", "edit:contact", "check"]);
    expect(job.tasks).toEqual(["Create the About page", "Create the Contact page"]);
  });

  it("reports only what is really on the site", () => {
    const job = { ...pageTasksJob([{ page: "about", task: "a" }, { page: "contact", task: "b" }]), results: [true, true] };
    // The AI said both were done, but only About exists.
    const report = taskReport(job, code(["about"]));
    expect(report).toContain("✓ About page: done.");
    expect(report).toContain("✗ Contact page: I could not build it");
    expect(taskReport(job, code(["about", "contact"]))).toMatch(/^All done/);
  });
});

describe("edits used by page tasks", async () => {
  const { extraEdits, withExtraEdits } = await import("@/lib/sites/content");
  it("counts extra page edits per credit period and never below zero", () => {
    const c = withExtraEdits({} as SiteContent, 2, "2026-12");
    expect(extraEdits(c, "2026-12")).toBe(2);
    expect(extraEdits(c, "2027-01")).toBe(0);
    expect(extraEdits(withExtraEdits(c, -5, "2026-12"), "2026-12")).toBe(0);
  });
});

describe("credit periods", async () => {
  const { creditPeriod, PLANS } = await import("@/lib/plans");
  const made = new Date("2026-12-01T10:00:00Z");
  it("gives free sites 10 credits in their first week, then 5 a week", () => {
    const first = creditPeriod(PLANS.free, made, new Date("2026-12-05T00:00:00Z"));
    expect(first).toMatchObject({ key: "w0", limit: 10 });
    expect(first.resets.toISOString()).toBe("2026-12-08T10:00:00.000Z");
    const third = creditPeriod(PLANS.free, made, new Date("2026-12-20T00:00:00Z"));
    expect(third).toMatchObject({ key: "w2", limit: 5 });
    expect(third.start.toISOString()).toBe("2026-12-15T10:00:00.000Z");
  });
  it("gives paid plans their credits each calendar month", () => {
    const p = creditPeriod(PLANS.starter, made, new Date("2026-12-20T00:00:00Z"));
    expect(p).toMatchObject({ key: "2026-12", limit: 30 });
    expect(p.resets.toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
});
