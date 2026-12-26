import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import { DomainFinder } from "@/components/studio/DomainFinder";
import { DomainManager } from "@/components/studio/DomainManager";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { requireUser } from "@/lib/auth";
import { choosePath } from "@/lib/billing/intent";
import { boughtNames, settleDomainOrders } from "@/lib/domains/orders";
import { alertError } from "@/lib/monitoring/alert";
import { MoveDomain, RenewDomain } from "@/components/studio/BuyDomain";
import { domainsEnabled } from "@/lib/domains/vercel";
import { env } from "@/lib/env";
import { siteAddressLabel } from "@/lib/sites/address";
import { businessFacts } from "@/lib/places/facts";
import { getOwnedSite } from "@/lib/sites/store";
import { checkDomainAction } from "./actions";
import type { Metadata } from "next";
import { getBuilder } from "@/lib/i18n/builder/server";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.domain.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function DomainPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/domain`);
  let site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  // An order left open moves on when its owner looks, not only in the daily run.
  const settled = await settleDomainOrders({ siteId: id }).catch((error) => alertError("domains", error, "Domain page").then(() => 0));
  if (settled) site = (await getOwnedSite(user.id, id)) ?? site;

  const available = domainsEnabled() || !env.isProduction;
  const [initial, { b, locale }, place, bought] = await Promise.all([
    available && site.customDomain ? checkDomainAction(id) : null,
    getBuilder(),
    businessFacts(site),
    boughtNames(user.id, id),
  ]);
  const t = b.domain;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page st-acct">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">
          {t.leadBefore} {site.slug ? siteAddressLabel(site.slug) : t.leadFallback}.
        </p>
        {!site.published && (
          <p className="st-note">{t.notPublished}</p>
        )}
        {!domainsEnabled() && !env.isProduction && (
          <p className="st-note">Development mode: domains are not sent to Vercel, and every domain counts as working straight away.</p>
        )}
        {bought.length > 0 && (
          <section className="st-card st-dom-card dom-bought">
            <h2>{t.boughtTitle}</h2>
            <ul className="dom-offers">
              {bought.map((name, i) => (
                <li key={`${name.domain}-${i}`}>
                  <b>{name.domain}</b>
                  <span className="dom-price">
                    {name.state === "working" ? t.boughtWorking : name.state === "refunded" ? t.boughtRefunded : name.expiresAt ? t.boughtUntil.replace("{date}", date.format(name.expiresAt)) : ""}
                  </span>
                  {name.state === "active" && (
                    <div className="dom-renew">
                      {name.renewal && <RenewDomain siteId={id} domain={name.domain} price={name.renewal.rupees} years={name.renewal.years} email={user.email} />}
                      <MoveDomain domain={name.domain} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {available && site.domainEnds && (
          <p className="st-note">
            {t.keepsUntil.replace("{date}", date.format(site.domainEnds))}{" "}
            <Link href={choosePath(id, { plan: "starter", interval: "yearly" })}>{t.seePlans}</Link>
          </p>
        )}
        <DomainFinder
          siteId={id}
          email={user.email}
          defaultQuery={place?.name ?? site.content.label ?? ""}
          connect={!available || site.customDomain ? "off" : site.plan.customDomain ? "open" : "plan"}
          planHref={choosePath(id, { plan: "pro", interval: "monthly" })}
        />
        {!site.plan.customDomain ? (
          <div className="st-card st-dom-card">
            <p>{t.needsPlan}</p>
            <p>
              <Link className="st-btn" href={choosePath(id, { plan: "pro", interval: "monthly" })}>{t.seePlans}</Link>
            </p>
          </div>
        ) : available ? (
          <DomainManager key={site.customDomain ?? "none"} siteId={id} initial={initial?.ok ? initial.view : null} notice={initial?.ok ? initial.notice : undefined} published={Boolean(site.published)} />
        ) : (
          <p className="st-card st-dom-card">{t.unavailable}</p>
        )}
      </main>
      </BusinessFrame>
    </>
  );
}
