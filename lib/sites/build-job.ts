import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { isPageId, pageHtml, PAGE_KEYS, type PageKey } from "./pages";
import { PAGE_IDS, type PageId } from "./content";
import { packShare } from "@/lib/plans";
import { withExtraEdits, type SiteContent } from "./content";
import { buildHome, buildOnePage, buildStart, checkPictures, editOnePage, prepareImages, translateOne } from "./build-steps";
import { addMessages, creditsUsed, getOwnedSite, spendPackCredits, updateSiteContent } from "./store";
import { alertError } from "@/lib/monitoring/alert";

/**
 * Builds a whole site on the server, one step per function call: pictures,
 * the home page, then each other page. Each step ends by asking for the
 * next (POST /api/build), so the build carries on when the owner's phone
 * locks or its connection drops; the editor only follows the progress.
 * A step that fails is tried once more; a page that still fails is skipped
 * (its tab offers to build it later).
 */

/**
 * "tr:home", "tr:services"…: translate that page into the site's second language (Pro).
 * "edit:about"…: carry out the owner's request (job.tasks) on that page, building it if missing.
 */
export type Step = "start" | "images" | "home" | "pages" | "pictures" | PageId | `tr:${PageKey}` | `edit:${PageKey}` | "check";
export type BuildJob = NonNullable<SiteContent["job"]>;
export type StepCall = { userId: string; siteId: string; jobId: string; index: number; attempt: number };

/**
 * A step that has not moved for this long has stopped: Vercel ends a call
 * at 5 minutes (maxDuration 300), so 5.5 minutes leaves room for the call to
 * start and save, and a lost step is picked up half a minute sooner than before.
 */
export const JOB_STALE_MS = 330_000;

export function stepsFor(page?: PageId): Step[] {
  // "start": the pictures and the home page side by side in one call.
  // "pages": the other pages, built side by side in one call once home is done.
  // "pictures": each card is read against its picture, and pictures that show something else are remade.
  // ("images" then "home" is the older, slower order; builds already running with it still finish.)
  return page ? [page] : ["start", "pages", "pictures"];
}

/** Steps that translate these pages into the second language. */
export function translateSteps(pages: PageKey[]): Step[] {
  return pages.map((p) => `tr:${p}` as const);
}

function translateTarget(step: string): PageKey | null {
  const page = step.startsWith("tr:") ? step.slice(3) : "";
  return (PAGE_KEYS as string[]).includes(page) ? (page as PageKey) : null;
}

function editTarget(step: string): PageKey | null {
  const page = step.startsWith("edit:") ? step.slice(5) : "";
  return (PAGE_KEYS as string[]).includes(page) ? (page as PageKey) : null;
}

export function newJob(steps: Step[], request?: string, tasks?: string[]): BuildJob {
  return { id: randomBytes(8).toString("hex"), steps, next: 0, attempt: 0, at: Date.now(), ...(request ? { request } : {}), ...(tasks ? { tasks } : {}) };
}

/**
 * A job that carries out the parts of a chat message meant for other pages,
 * then checks what was done ("check") and tells the owner, so nothing asked
 * for is claimed without being there.
 */
export function pageTasksJob(tasks: { page: PageKey; task: string }[]): BuildJob {
  const list = tasks.slice(0, 4);
  return newJob([...list.map((t) => `edit:${t.page}` as const), "check"], undefined, list.map((t) => t.task.slice(0, 1000)));
}

/** Tries per page task before it is reported as not done. */
export const TASK_TRIES = 3;

const PAGE_LABELS: Record<PageKey, string> = { home: "Home", services: "Services", about: "About", contact: "Contact" };

/** What the owner is told once the page tasks have run, from what is really on the site now. */
export function taskReport(job: BuildJob, code: SiteContent["code"]): string {
  const lines: string[] = [];
  let missed = 0;
  job.steps.forEach((step, i) => {
    const page = editTarget(step);
    if (!page) return;
    const there = page === "home" || (code ? pageHtml(code, page) !== null : false);
    const done = Boolean(job.results?.[i]) && there;
    if (!done) missed++;
    lines.push(
      done
        ? `✓ ${PAGE_LABELS[page]} page: done.`
        : there
          ? `✗ ${PAGE_LABELS[page]} page: I could not make this change after ${TASK_TRIES} tries. Please open that page and ask again.`
          : `✗ ${PAGE_LABELS[page]} page: I could not build it after ${TASK_TRIES} tries. Open its tab to build it, or ask again.`,
    );
  });
  if (!lines.length) return "";
  return `${missed ? "Here is what I could and could not do:" : "All done. I checked each page:"}\n${lines.join("\n")}`;
}

export function isRunning(job: BuildJob | undefined, now = Date.now()): boolean {
  return Boolean(job && !job.done && job.next < job.steps.length && now - job.at < JOB_STALE_MS);
}

function signature(call: StepCall): string {
  const key = env.authSecret ?? "";
  return createHmac("sha256", key).update(`${call.userId}.${call.siteId}.${call.jobId}.${call.index}.${call.attempt}`).digest("hex");
}

/** True when the call was made by us (signed with the app's secret). */
export function verify(call: StepCall, sig: unknown): boolean {
  if (!env.authSecret || typeof sig !== "string") return false;
  const want = Buffer.from(signature(call));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Starts a step in its own function call. True once the server has taken it. */
export async function dispatch(call: StepCall): Promise<boolean> {
  try {
    const res = await fetch(`${env.appUrl}/api/build`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...call, sig: signature(call) }),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (res.status !== 202) {
      console.error(`Build step was not taken (${res.status})`);
      await alertError("builds", `The build route answered ${res.status}`, "A build step was not taken (the build stops)");
    }
    return res.status === 202;
  } catch (error) {
    console.error("Build step could not be started:", error instanceof Error ? error.message : error);
    await alertError("builds", error, "A build step could not be started (the build stops)");
    return false;
  }
}

/** Runs one step, records it, and starts the next. */
export async function runStep(call: StepCall): Promise<void> {
  const { userId, siteId, jobId, index, attempt } = call;
  const site = await getOwnedSite(userId, siteId);
  const job = site?.content.job;
  // A newer build replaced this one, or this step already ran.
  if (!site || !job || job.id !== jobId || job.next !== index || job.attempt !== attempt || job.done) return;
  const step = job.steps[index] as Step | undefined;
  if (!step) return;
  // Page tasks the owner asked for get more tries before they are reported as not done.
  const lastTry = attempt >= (editTarget(step) ? TASK_TRIES - 1 : 1);

  let ok = true;
  let stop = false;
  try {
    if (step === "images") {
      await prepareImages(userId, siteId).catch((error) => console.error("Pictures failed:", error));
    } else if (step === "pictures") {
      // A bonus on a site that is already built: it never fails the build.
      await checkPictures(userId, siteId).catch((error) => console.error("Checking the pictures failed:", error));
    } else if (step === "home" || step === "start") {
      const result = step === "start" ? await buildStart(userId, siteId, job.request, !lastTry) : await buildHome(userId, siteId, job.request, !lastTry);
      if (!result.ok) {
        // Not an AI failure (daily limit, listing unavailable): say so and stop.
        await addMessages(siteId, [{ role: "assistant", text: result.message, changed: [], contentBefore: null }]);
        stop = true;
      } else {
        ok = result.content !== null;
        if (!ok && lastTry) stop = true;
      }
    } else if (step === "pages") {
      // Side by side: each page is its own AI call, so this takes about as long as one page.
      const results = await Promise.all(PAGE_IDS.map((p) => buildOnePage(userId, siteId, p, !lastTry).catch((error) => {
        console.error(`Building the ${p} page failed:`, error);
        return null;
      })));
      const fresh = await getOwnedSite(userId, siteId);
      const missing = PAGE_IDS.filter((p) => !(fresh?.content.code && pageHtml(fresh.content.code, p) !== null));
      ok = missing.length === 0;
      if (results.some((r) => r && !r.ok)) stop = true;
    } else if (step === "check") {
      const report = taskReport(job, site.content.code);
      if (report) await addMessages(siteId, [{ role: "assistant", text: report, changed: [], contentBefore: null }]);
      // Edits are used only for pages that were really changed.
      const missed = job.steps.filter((s, i) => editTarget(s) && !job.results?.[i]).length;
      const refund = Math.min(missed, job.charged ?? 0);
      if (refund) {
        // Credits handed back go first to packs, if this period had dipped into them.
        const { used, period } = await creditsUsed(site);
        await updateSiteContent(userId, siteId, withExtraEdits(site.content, -refund, period.key));
        await spendPackCredits(siteId, packShare(used, period.limit, -refund));
      }
    } else if (editTarget(step)) {
      const page = editTarget(step)!;
      const result = await editOnePage(userId, siteId, page, job.tasks?.[index] ?? "", !lastTry);
      // Done only when the page is really there and changed.
      const fresh = await getOwnedSite(userId, siteId);
      const html = fresh?.content.code ? pageHtml(fresh.content.code, page) : null;
      const before = site.content.code ? pageHtml(site.content.code, page) : null;
      ok = result.ok && result.content !== null && html !== null && html !== before;
      // A limit was reached (daily requests, listing unavailable): the next steps would fail too.
      if (!result.ok) stop = true;
    } else if (translateTarget(step)) {
      const result = await translateOne(userId, siteId, translateTarget(step)!);
      ok = result === "done";
      if (result === "stop") stop = true;
    } else if (isPageId(step)) {
      const result = await buildOnePage(userId, siteId, step, !lastTry);
      const fresh = await getOwnedSite(userId, siteId);
      ok = Boolean(fresh?.content.code && pageHtml(fresh.content.code, step) !== null);
      if (!result.ok) stop = true;
    }
  } catch (error) {
    console.error(`Build step ${step} failed:`, error);
    await alertError("builds", error, `Build step "${step}" (site ${siteId})`);
    ok = false;
  }

  const retry = !ok && !lastTry && !stop;
  const next = retry ? index : index + 1;
  const done = stop || next >= job.steps.length;
  const now = await getOwnedSite(userId, siteId);
  if (!now || now.content.job?.id !== jobId) return;
  const results = job.tasks && !retry ? Object.assign([...(job.results ?? [])], { [index]: ok }) : job.results;
  // A stopped job still checks and reports what it did.
  const checkAt = job.steps.indexOf("check");
  if (stop && checkAt > index && job.tasks) {
    const report = taskReport({ ...job, results }, now.content.code);
    if (report) await addMessages(siteId, [{ role: "assistant", text: report, changed: [], contentBefore: null }]);
  }
  const moved: BuildJob = { ...job, next, attempt: retry ? attempt + 1 : 0, at: Date.now(), ...(results ? { results: Array.from(results, (r) => Boolean(r)) } : {}), ...(done ? { done: true } : {}) };
  await updateSiteContent(userId, siteId, { ...now.content, job: moved });
  if (!done) await dispatch({ userId, siteId, jobId, index: moved.next, attempt: moved.attempt });
}
