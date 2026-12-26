import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/sites/build-steps", () => ({ buildHome: vi.fn(), buildStart: vi.fn(), buildOnePage: vi.fn(), editOnePage: vi.fn(), prepareImages: vi.fn(), translateOne: vi.fn() }));
vi.mock("@/lib/sites/store", () => ({ addMessages: vi.fn(), getOwnedSite: vi.fn(), updateSiteContent: vi.fn() }));

const { isRunning, newJob, stepsFor, JOB_STALE_MS } = await import("@/lib/sites/build-job");

describe("build jobs", () => {
  it("plan the whole site, or one page", () => {
    expect(stepsFor()).toEqual(["start", "pages", "pictures"]);
    expect(stepsFor("about")).toEqual(["about"]);
  });
  it("count as running until done or stalled", () => {
    const job = newJob(stepsFor());
    expect(isRunning(job)).toBe(true);
    expect(isRunning({ ...job, done: true })).toBe(false);
    expect(isRunning({ ...job, next: 5 })).toBe(false);
    expect(isRunning(job, job.at + JOB_STALE_MS + 1)).toBe(false);
    expect(isRunning(undefined)).toBe(false);
  });
});

describe("runStep", () => {
  it("retries a failed page once, then moves on to the next", async () => {
    const store = await import("@/lib/sites/store");
    const steps = await import("@/lib/sites/build-steps");
    const { runStep } = await import("@/lib/sites/build-job");
    const job = { ...newJob(["services", "about"]), id: "j1" };
    let content: Record<string, unknown> = { code: { html: "<main></main>", css: "", fonts: [] }, job };
    vi.mocked(store.getOwnedSite).mockImplementation(async () => ({ content }) as never);
    vi.mocked(store.updateSiteContent).mockImplementation(async (_u, _s, next) => {
      content = next as never;
      return true;
    });
    vi.mocked(steps.buildOnePage).mockResolvedValue({ ok: true, messages: [], content: null });
    const fetchMock = vi.fn(async () => new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    process.env.BETTER_AUTH_SECRET = "x";

    await runStep({ userId: "u", siteId: "s", jobId: "j1", index: 0, attempt: 0 });
    expect((content.job as typeof job).next).toBe(0);
    expect((content.job as typeof job).attempt).toBe(1);
    await runStep({ userId: "u", siteId: "s", jobId: "j1", index: 0, attempt: 1 });
    expect((content.job as typeof job).next).toBe(1);
    expect((content.job as typeof job).attempt).toBe(0);
    expect(vi.mocked(steps.buildOnePage).mock.calls.map((c) => c[3])).toEqual([true, false]);
    // A stale call (already moved on) does nothing.
    await runStep({ userId: "u", siteId: "s", jobId: "j1", index: 0, attempt: 1 });
    expect(vi.mocked(steps.buildOnePage)).toHaveBeenCalledTimes(2);
  });
});
