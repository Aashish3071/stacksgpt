import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { isPageId, pageHtml, PAGE_KEYS, type PageKey } from "./pages";
import { PAGE_IDS, type PageId } from "./content";
import type { SiteContent } from "./content";
import { buildHome, buildOnePage, editOnePage, prepareImages, translateOne } from "./build-steps";
import { addMessages, getOwnedSite, updateSiteContent } from "./store";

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
export type Step = "images" | "home" | PageId | `tr:${PageKey}` | `edit:${PageKey}`;
export type BuildJob = NonNullable<SiteContent["job"]>;
export type StepCall = { userId: string; siteId: string; jobId: string; index: number; attempt: number };

/** A step that has not moved for this long has stopped (Vercel ends a call at 5 minutes). */
export const JOB_STALE_MS = 6 * 60_000;

export function stepsFor(page?: PageId): Step[] {
  return page ? [page] : ["images", "home", ...PAGE_IDS];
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

/** A job that carries out the parts of a chat message meant for other pages. */
export function pageTasksJob(tasks: { page: PageKey; task: string }[]): BuildJob {
  const list = tasks.slice(0, 4);
  return newJob(list.map((t) => `edit:${t.page}` as const), undefined, list.map((t) => t.task.slice(0, 1000)));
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
    if (res.status !== 202) console.error(`Build step was not taken (${res.status})`);
    return res.status === 202;
  } catch (error) {
    console.error("Build step could not be started:", error instanceof Error ? error.message : error);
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
  const lastTry = attempt >= 1;

  let ok = true;
  let stop = false;
  try {
    if (step === "images") {
      await prepareImages(userId, siteId).catch((error) => console.error("Pictures failed:", error));
    } else if (step === "home") {
      const result = await buildHome(userId, siteId, job.request, !lastTry);
      if (!result.ok) {
        // Not an AI failure (daily limit, listing unavailable): say so and stop.
        await addMessages(siteId, [{ role: "assistant", text: result.message, changed: [], contentBefore: null }]);
        stop = true;
      } else {
        ok = result.content !== null;
        if (!ok && lastTry) stop = true;
      }
    } else if (editTarget(step)) {
      const result = await editOnePage(userId, siteId, editTarget(step)!, job.tasks?.[index] ?? "", !lastTry);
      ok = result.ok && result.content !== null;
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
    ok = false;
  }

  const retry = !ok && !lastTry && !stop;
  const next = retry ? index : index + 1;
  const done = stop || next >= job.steps.length;
  const now = await getOwnedSite(userId, siteId);
  if (!now || now.content.job?.id !== jobId) return;
  const moved: BuildJob = { ...job, next, attempt: retry ? attempt + 1 : 0, at: Date.now(), ...(done ? { done: true } : {}) };
  await updateSiteContent(userId, siteId, { ...now.content, job: moved });
  if (!done) await dispatch({ userId, siteId, jobId, index: moved.next, attempt: moved.attempt });
}
