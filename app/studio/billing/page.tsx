import Link from "@/components/studio/StudioLink";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { BillingPortalButton } from "@/components/studio/BillingPortalButton";
import { CancelRenewalButton } from "@/components/studio/CancelRenewalButton";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { requireUser } from "@/lib/auth";
import { gatewayFor, paddle } from "@/lib/billing/config";
import { catchUpSubscriptions, renewals } from "@/lib/billing/subscriptions";
import { getBuilder } from "@/lib/i18n/builder/server";
import { PLANS, RENEWAL_GRACE_DAYS } from "@/lib/plans";
import { businessFacts } from "@/lib/places/facts";
import { siteAddressLabel } from "@/lib/sites/address";
import { listSites } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.billing.metaTitle };
}
export const dynamic = "force-dynamic";

/** Every website's plan in one place, with links to change it, to cancel it (rupees) and to Paddle's billing portal. */
export default async function BillingPage() {
  const user = await requireUser("/studio/billing");
  await catchUpSubscriptions(user.id);
  const sites = await listSites(user.id);
  const names = await Promise.all(sites.map((s) => businessFacts(s).then((p) => p?.name ?? null)));
  const { b, locale } = await getBuilder();
  const renewing = await renewals(sites);
  const { gateway } = gatewayFor((await headers()).get("x-vercel-ip-country"), locale, user.email);
  const rupees = gateway === "razorpay" || renewing.size > 0;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "INR", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const t = b.billing;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  // Razorpay's periods end at midnight in India.
  const dateIn = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const portal = Boolean(paddle.apiKey);

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct st-billing">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{rupees && !sites.some((s) => s.paddleCustomerId) ? t.rupeeLead : t.lead}</p>
        {sites.length === 0 ? (
          <p className="st-card st-dom-card">{t.none}</p>
        ) : (
          <ul className="st-billing-list">
            {sites.map((s, i) => {
              const r = renewing.get(s.id);
              return (
              <li key={s.id} className="st-card st-billing-row">
                <div className="st-billing-site">
                  <p className="st-billing-name">{names[i] ?? t.untitled}</p>
                  {s.published && s.slug && <p className="st-billing-addr">{siteAddressLabel(s.slug)}</p>}
                </div>
                <div className="st-billing-plan">
                  <span className={`st-plan-chip is-${s.plan.id}`}>{s.plan.name}</span>
                  <small>
                    {r?.next && s.planUntil
                      ? r.failing
                        ? b.plan.autoFailed.replace("{date}", dateIn.format(new Date(s.planUntil.getTime() + RENEWAL_GRACE_DAYS * 86_400_000)))
                        : b.plan.autoRenews.replace("{date}", dateIn.format(r.next)).replace("{price}", money.format(r.rupees))
                      : s.plan.id === "free"
                      ? t.free
                      : s.paddleSubscriptionId
                        ? s.planUntil
                          ? t.renews.replace("{date}", date.format(s.planUntil))
                          : t.active
                        : s.planUntil
                          ? t.until.replace("{date}", date.format(s.planUntil))
                          : t.manual}
                  </small>
                </div>
                <div className="st-billing-actions">
                  <Link className="st-btn st-btn-sm" href={`/studio/sites/${s.id}/plan`}>
                    {s.plan.id === "free" ? t.upgrade : t.change}
                  </Link>
                  {portal && s.paddleCustomerId && <BillingPortalButton siteId={s.id} />}
                  {r && s.planUntil && <CancelRenewalButton siteId={s.id} planName={PLANS[r.plan].name} until={dateIn.format(s.planUntil)} />}
                </div>
              </li>
              );
            })}
          </ul>
        )}
        {(!rupees || sites.some((s) => s.paddleCustomerId)) && <p className="st-billing-note">{t.note}</p>}
        {rupees && <p className="st-billing-note">{t.rupeeNote}</p>}
      </main>
    </>
  );
}
