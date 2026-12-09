import { NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/visibility/cron";
import { runCheck, sitesDueMonthly, visibilityEnabled } from "@/lib/visibility/run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Checks this long can still start; one check takes about a minute. */
const START_BEFORE_MS = 200_000;
/** Sites checked at the same time. */
const PARALLEL = 3;

/**
 * Daily job (vercel.json): runs the monthly AI visibility check for the
 * Starter and Pro sites that are due, a few at a time, until the time
 * budget runs out. Sites not reached today are first in line tomorrow.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!visibilityEnabled()) return NextResponse.json({ skipped: "no AI service set up" });
  const started = Date.now();
  const due = await sitesDueMonthly(30);
  let done = 0;
  let failed = 0;
  while (due.length && Date.now() - started < START_BEFORE_MS) {
    const batch = due.splice(0, PARALLEL);
    const results = await Promise.all(batch.map((id) => runCheck(id, "monthly")));
    for (const r of results) r?.status === "done" ? done++ : failed++;
  }
  return NextResponse.json({ done, failed, left: due.length });
}
