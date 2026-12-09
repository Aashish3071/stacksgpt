import { NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/visibility/cron";
import { sendWeeklyReport, sitesDueWeekly } from "@/lib/visibility/weekly";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const STOP_AFTER_MS = 240_000;

/**
 * Daily job (vercel.json): sends each Pro site's weekly email report once
 * a week, counted from the last one sent. Runs daily so a missed day only
 * delays a report, never skips it.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const started = Date.now();
  const due = await sitesDueWeekly(200);
  let sent = 0;
  let failed = 0;
  for (const site of due) {
    if (Date.now() - started > STOP_AFTER_MS) break;
    try {
      (await sendWeeklyReport(site)) ? sent++ : failed++;
    } catch (error) {
      failed++;
      console.error("Weekly report failed:", error);
    }
  }
  return NextResponse.json({ sent, failed, due: due.length });
}
