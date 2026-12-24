import { isCronRequest } from "@/lib/cron";
import { sendRenewalReminders } from "@/lib/billing/reminders-run";
import { sendDomainReminders, settleDomainOrders } from "@/lib/domains/orders";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Daily renewal reminders for plans paid in rupees, which do not renew on
 * their own (lib/billing/reminders.ts). Called by Vercel Cron (vercel.json)
 * with CRON_SECRET, at 09:00 in India. Also the same for domain names bought
 * through us, and domain orders left open (lib/domains/orders.ts).
 */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  const sent = await sendRenewalReminders(180_000);
  const failed = (error: unknown) => alertError("scheduled", error, "Domain orders").then(() => 0);
  const settled = await settleDomainOrders().catch(failed);
  const domainReminders = await sendDomainReminders().catch(failed);
  return Response.json({ sent, settled, domainReminders });
}
