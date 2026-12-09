import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/sites/build-steps", () => ({ buildHome: vi.fn(), buildOnePage: vi.fn(), editOnePage: vi.fn(), prepareImages: vi.fn(), translateOne: vi.fn() }));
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
  const dec = new Date("2026-12-09T12:00:00Z");
  it("counts extra page edits per month and never below zero", () => {
    const c = withExtraEdits({} as SiteContent, 2, dec);
    expect(extraEdits(c, dec)).toBe(2);
    expect(extraEdits(c, new Date("2027-01-02T00:00:00Z"))).toBe(0);
    expect(extraEdits(withExtraEdits(c, -5, dec), dec)).toBe(0);
  });
});
