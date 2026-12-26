import { isCronRequest } from "@/lib/cron";
import { sendRenewalReminders } from "@/lib/billing/reminders-run";
import { settleSubscriptions } from "@/lib/billing/subscriptions";
import { sendDomainReminders, settleDomainOrders } from "@/lib/domains/orders";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Daily reminders for rupee plans that will not renew
 * (lib/billing/reminders.ts), after checking on the subscriptions that should
 * have (lib/billing/subscriptions.ts). Called by Vercel Cron (vercel.json)
 * with CRON_SECRET, at 09:00 in India. Also the same for domain names bought
 * through us, and domain orders left open (lib/domains/orders.ts).
 */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  const subscriptions = await settleSubscriptions().catch((error: unknown) => alertError("scheduled", error, "Razorpay subscriptions").then(() => 0));
  const sent = await sendRenewalReminders(180_000);
  const failed = (error: unknown) => alertError("scheduled", error, "Domain orders").then(() => 0);
  const settled = await settleDomainOrders().catch(failed);
  const domainReminders = await sendDomainReminders().catch(failed);
  return Response.json({ subscriptions, sent, settled, domainReminders });
}
