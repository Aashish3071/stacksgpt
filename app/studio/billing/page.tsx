import Link from "next/link";
import type { Metadata } from "next";
import { BillingPortalButton } from "@/components/studio/BillingPortalButton";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { requireUser } from "@/lib/auth";
import { paddle } from "@/lib/billing/config";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddressLabel } from "@/lib/sites/address";
import { listSites } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.billing.metaTitle };
}
export const dynamic = "force-dynamic";

/** Every website's plan in one place, with links to change it and to Paddle's billing portal. */
export default async function BillingPage() {
  const user = await requireUser("/studio/billing");
  const sites = await listSites(user.id);
  const names = await Promise.all(sites.map((s) => getPlace(s.placeId, siteLanguage(s.content)).then((p) => p?.name ?? null).catch(() => null)));
  const { b, locale } = await getBuilder();
  const t = b.billing;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const portal = Boolean(paddle.apiKey);

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct st-billing">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>
        {sites.length === 0 ? (
          <p className="st-card st-dom-card">{t.none}</p>
        ) : (
          <ul className="st-billing-list">
            {sites.map((s, i) => (
              <li key={s.id} className="st-card st-billing-row">
                <div className="st-billing-site">
                  <p className="st-billing-name">{names[i] ?? t.untitled}</p>
                  {s.published && s.slug && <p className="st-billing-addr">{siteAddressLabel(s.slug)}</p>}
                </div>
                <div className="st-billing-plan">
                  <span className={`st-plan-chip is-${s.plan.id}`}>{s.plan.name}</span>
                  <small>
                    {s.plan.id === "free"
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
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="st-billing-note">{t.note}</p>
      </main>
    </>
  );
}
