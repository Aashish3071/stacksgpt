import Link from "@/components/studio/StudioLink";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { RememberIntent } from "@/components/studio/PlanIntent";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { checkoutPath, parseIntent, upgradePath } from "@/lib/billing/intent";
import { getBuilder } from "@/lib/i18n/builder/server";
import { PLANS } from "@/lib/plans";
import { getPlace } from "@/lib/places/client";
import { siteAddressLabel } from "@/lib/sites/address";
import { siteLanguage } from "@/lib/sites/languages";
import { listSites } from "@/lib/sites/store";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ plan?: string }> }): Promise<Metadata> {
  const { b } = await getBuilder();
  const intent = parseIntent((await searchParams).plan);
  return { title: b.upgrade.title.replace("{plan}", intent ? PLANS[intent.plan].name : "") };
}
export const dynamic = "force-dynamic";

/**
 * Where the pricing page's "Choose Starter/Pro" buttons land (after sign-in
 * or sign-up). One website: straight to its checkout. Several: pick one.
 * None yet: build one first; the editor then offers the checkout.
 */
export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ plan?: string; interval?: string }> }) {
  const params = await searchParams;
  const intent = parseIntent(params.plan, params.interval);
  if (!intent) redirect("/pricing");
  const user = await requireUser(upgradePath(intent));
  const sites = await listSites(user.id);

  if (sites.length === 1) redirect(checkoutPath(sites[0].id, intent));
  if (sites.length === 0) return <RememberIntent intent={intent} then="/studio/new" />;

  const { b, base } = await getBuilder();
  const t = b.upgrade;
  const name = PLANS[intent.plan].name;
  const places = await Promise.all(sites.map((s) => getPlace(s.placeId, siteLanguage(s.content)).catch(() => null)));

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct st-upgrade">
        <h1>{t.title.replace("{plan}", name)}</h1>
        <p className="st-lead st-dom-lead">{t.lead.replace("{plan}", name)}</p>
        <ul className="st-upgrade-list">
          {sites.map((s, i) => {
            const already = s.plan.id === intent.plan;
            return (
              <li key={s.id}>
                <Link
                  className={`st-card st-upgrade-site${already ? " is-current" : ""}`}
                  href={already ? `/studio/sites/${s.id}/plan` : checkoutPath(s.id, intent)}
                >
                  <span className="st-upgrade-text">
                    <b>{places[i]?.name ?? t.untitled}</b>
                    <small>
                      {base.categories[s.category].label}
                      {s.published && s.slug ? ` · ${siteAddressLabel(s.slug)}` : ""}
                    </small>
                  </span>
                  <span className={`st-plan-chip is-${s.plan.id}`}>
                    {(already ? t.already : t.current).replace("{plan}", s.plan.name)}
                  </span>
                  <Icon name="arrowRight" size={18} />
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="st-back">
          <Link href="/pricing">
            <Icon name="arrowLeft" size={16} />
            {b.plan.seePlans}
          </Link>
        </p>
      </main>
    </>
  );
}
