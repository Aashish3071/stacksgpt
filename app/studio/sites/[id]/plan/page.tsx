import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/app/site";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { currencyFor, monthStart, PLANS, PRICES, type Plan, type PlanId } from "@/lib/plans";
import { siteAddress } from "@/lib/sites/address";
import { editsThisMonth, getOwnedSite } from "@/lib/sites/store";
import type { Builder } from "@/lib/i18n/builder";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.plan.metaTitle };
}
export const dynamic = "force-dynamic";

type Feature = keyof Builder["plan"]["features"];

/** What each plan includes, in the order the pricing page lists it. */
function features(plan: Plan): [Feature, boolean][] {
  return [
    ["pages", true],
    ["address", true],
    ["noBadge", !plan.badge],
    ["domain", plan.customDomain],
    ["alerts", plan.alerts],
    ["stats", plan.stats],
    ["language", plan.languages >= 2],
    ["priority", plan.prioritySupport],
  ];
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/plan`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [{ b, locale }, used] = await Promise.all([getBuilder(), editsThisMonth(site.id)]);
  const t = b.plan;
  const plan = site.plan;
  const limit = plan.editsPerMonth;
  const share = Math.min(100, Math.round((used / limit) * 100));
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const now = new Date();
  const reset = monthStart(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)));
  const currency = currencyFor((await headers()).get("x-vercel-ip-country"), locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const higher = (["starter", "pro"] as const).filter((p) => PLANS[p].editsPerMonth > plan.editsPerMonth);
  const address = site.slug ? siteAddress(site.slug) : null;

  // Until online payment opens, an upgrade is an email; the plan is then switched by hand.
  const upgradeHref = (to: Exclude<PlanId, "free">) =>
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Upgrade to ${PLANS[to].name}`)}&body=${encodeURIComponent(
      `Please switch my website to ${PLANS[to].name}.\n\nWebsite: ${address ?? "not published yet"}\nSite ID: ${site.id}\nAccount: ${user.email}\n`,
    )}`;

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct st-plan">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>

        <section className="st-card st-acct-card">
          <p className="st-plan-label">{t.current}</p>
          <p className="st-plan-name">
            {plan.name}
            {plan.id !== "free" && site.planUntil && <span>{t.until.replace("{date}", date.format(site.planUntil))}</span>}
          </p>

          <div className="st-plan-usage">
            <p>
              <b>{t.edits}</b> <span>{t.editsUsed.replace("{used}", String(used)).replace("{limit}", String(limit))}</span>
            </p>
            <div className="st-plan-bar" role="progressbar" aria-valuemin={0} aria-valuemax={limit} aria-valuenow={Math.min(used, limit)} aria-label={t.edits}>
              <span style={{ width: `${share}%` }} className={share >= 100 ? "is-full" : share >= 80 ? "is-high" : ""} />
            </div>
            <small>{t.editsReset.replace("{date}", date.format(reset))}</small>
          </div>

          <ul className="st-plan-features">
            {features(plan).map(([key, on]) => (
              <li key={key} className={on ? "is-on" : "is-off"}>
                <Icon name={on ? "check" : "lock"} size={15} />
                {t.features[key]}
              </li>
            ))}
          </ul>
        </section>

        {higher.length > 0 && (
          <section className="st-card st-acct-card">
            <h2>{t.upgradeTitle}</h2>
            <p>{t.upgradeText}</p>
            <div className="st-plan-offers">
              {higher.map((p) => (
                <a key={p} className="st-plan-offer" href={upgradeHref(p)}>
                  <b>{t.upgradeTo.replace("{plan}", PLANS[p].name)}</b>
                  <span>{t.perMonth.replace("{price}", money.format(PRICES[p][currency].monthly))}</span>
                </a>
              ))}
            </div>
            <p>
              <Link href="/pricing">{t.seePlans}</Link>
            </p>
          </section>
        )}

        <p className="st-back">
          <Link href={`/studio/sites/${id}`}>
            <Icon name="arrowLeft" size={16} />
            {t.back}
          </Link>
        </p>
      </main>
    </>
  );
}
