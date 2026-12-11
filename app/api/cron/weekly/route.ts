import { env } from "@/lib/env";
import { sendWeeklySummaries } from "@/lib/insights/run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * The Monday summary email for Starter and Pro sites, called by Vercel Cron
 * (vercel.json) with CRON_SECRET. Owners switch it off on the Visitors page.
 */
export async function GET(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response("Unauthorized", { status: 401 });
  const sent = await sendWeeklySummaries(240_000);
  return Response.json({ sent });
}
