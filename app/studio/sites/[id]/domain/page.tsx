import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import { DomainFinder } from "@/components/studio/DomainFinder";
import { DomainManager } from "@/components/studio/DomainManager";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { requireUser } from "@/lib/auth";
import { checkoutPath } from "@/lib/billing/intent";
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
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();

  const available = domainsEnabled() || !env.isProduction;
  const [initial, { b }, place] = await Promise.all([
    available && site.customDomain ? checkDomainAction(id) : null,
    getBuilder(),
    businessFacts(site),
  ]);
  const t = b.domain;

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
        <DomainFinder
          siteId={id}
          defaultQuery={place?.name ?? site.content.label ?? ""}
          free={!available ? "off" : site.freeDomain ? "asked" : site.plan.id !== "free" && site.planInterval === "yearly" ? "open" : "yearly"}
          asked={site.freeDomain}
          yearlyHref={checkoutPath(id, { plan: site.plan.id === "pro" ? "pro" : "starter", interval: "yearly" })}
        />
        {!site.plan.customDomain ? (
          <div className="st-card st-dom-card">
            <p>{t.needsPlan}</p>
            <p>
              <Link className="st-btn" href={checkoutPath(id, { plan: "starter", interval: "monthly" })}>{b.plan.upgradeTo.replace("{plan}", "Starter")}</Link>
            </p>
          </div>
        ) : available ? (
          <DomainManager siteId={id} initial={initial?.ok ? initial.view : null} notice={initial?.ok ? initial.notice : undefined} published={Boolean(site.published)} />
        ) : (
          <p className="st-card st-dom-card">{t.unavailable}</p>
        )}
      </main>
      </BusinessFrame>
    </>
  );
}
