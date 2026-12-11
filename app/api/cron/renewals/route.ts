import { env } from "@/lib/env";
import { sendRenewalReminders } from "@/lib/billing/reminders-run";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Daily renewal reminders for plans paid in rupees, which do not renew on
 * their own (lib/billing/reminders.ts). Called by Vercel Cron (vercel.json)
 * with CRON_SECRET, at 09:00 in India.
 */
export async function GET(req: Request) {
  if (!env.cronSecret || req.headers.get("authorization") !== `Bearer ${env.cronSecret}`) return new Response("Unauthorized", { status: 401 });
  const sent = await sendRenewalReminders(240_000);
  return Response.json({ sent });
}
