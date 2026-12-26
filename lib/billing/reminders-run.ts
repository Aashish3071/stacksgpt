import "server-only";
import { and, eq, gte, isNotNull, isNull, lte, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { isPlan, RENEWAL_GRACE_DAYS } from "@/lib/plans";
import { reserveServiceCall } from "@/lib/usage";
import { reminderEmail, reminderStage } from "./reminders";
import { alertError } from "@/lib/monitoring/alert";

const DAY = 86_400_000;

/** Paid sites without a subscription whose paid time ends within a week or ended in the grace days. */
async function due(now: Date) {
  return getDb()
    .select({
      id: schema.site.id,
      slug: schema.site.slug,
      plan: schema.site.plan,
      planUntil: schema.site.planUntil,
      planInterval: schema.site.planInterval,
      content: schema.site.content,
      customDomain: schema.site.customDomain,
      customDomainVerifiedAt: schema.site.customDomainVerifiedAt,
      email: schema.user.email,
    })
    .from(schema.site)
    .innerJoin(schema.user, eq(schema.user.id, schema.site.userId))
    .where(
      and(
        ne(schema.site.plan, "free"),
        isNull(schema.site.paddleSubscriptionId),
        isNull(schema.site.razorpaySubscriptionId),
        isNotNull(schema.site.planUntil),
        gte(schema.site.planUntil, new Date(now.getTime() - RENEWAL_GRACE_DAYS * DAY)),
        lte(schema.site.planUntil, new Date(now.getTime() + 7 * DAY)),
      ),
    );
}

export async function send(to: string, mail: { subject: string; html: string; text: string }): Promise<boolean> {
  if (!env.resendApiKey) {
    console.info(`[renewal reminder for ${to}] ${mail.subject}`);
    return true;
  }
  if (!(await reserveServiceCall("email"))) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: env.emailFrom, to: [to], ...mail }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    console.error(`Renewal reminder failed (${res.status})`);
    await alertError("owner-emails", `Resend answered ${res.status}`, "Plan renewal reminder email");
  }
  return res.ok;
}

/** Sends every renewal reminder that is due. Returns how many went out. */
export async function sendRenewalReminders(budgetMs: number, now = new Date()): Promise<number> {
  const started = Date.now();
  const db = getDb();
  let sent = 0;
  for (const r of await due(now)) {
    if (Date.now() - started > budgetMs) break;
    if (!r.planUntil || !isPlan(r.plan) || r.plan === "free") continue;
    const stage = reminderStage(r.planUntil, now);
    if (!stage) continue;
    try {
      // Claim the reminder first, so two runs never send it twice.
      const claimed = await db
        .insert(schema.planReminder)
        .values({ siteId: r.id, planUntil: r.planUntil, stage })
        .onConflictDoNothing()
        .returning({ siteId: schema.planReminder.siteId });
      if (!claimed.length) continue;
      const mail = reminderEmail({
        stage,
        plan: r.plan,
        until: r.planUntil,
        business: (r.content as { label?: string } | null)?.label || r.slug || "your website",
        ownDomain: r.customDomain && r.customDomainVerifiedAt ? r.customDomain : null,
        domainNeedsYear: r.plan === "starter" && r.planInterval !== "yearly",
        renewUrl: `${env.appUrl}/studio/sites/${r.id}/plan`,
      });
      if (await send(r.email, mail)) {
        sent++;
      } else {
        // Not sent: free the claim so tomorrow's run tries again.
        await db
          .delete(schema.planReminder)
          .where(and(eq(schema.planReminder.siteId, r.id), eq(schema.planReminder.planUntil, r.planUntil), eq(schema.planReminder.stage, stage)));
      }
    } catch (error) {
      console.error(`Renewal reminder failed for ${r.id}:`, error);
      await alertError("scheduled", error, `Renewal reminder for site ${r.id}`);
    }
  }
  return sent;
}
