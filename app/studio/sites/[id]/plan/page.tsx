import Link from "@/components/studio/StudioLink";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PlanCheckout } from "@/components/studio/PlanCheckout";
import { RazorpayCheckout } from "@/components/studio/RazorpayCheckout";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/app/site";
import { requireUser } from "@/lib/auth";
import { intentQuery, parseIntent } from "@/lib/billing/intent";
import { checkoutFor, checkoutTesting, gatewayFor, paddle } from "@/lib/billing/config";
import { getBuilder } from "@/lib/i18n/builder/server";
import { FOUNDING_SPOTS, monthStart, PLANS, PRICES, type Plan, type PlanId } from "@/lib/plans";
import { domainsEnabled } from "@/lib/domains/vercel";
import { siteAddress } from "@/lib/sites/address";
import { creditsUsed, getOwnedSite, paidSiteCount } from "@/lib/sites/store";
import type { Builder } from "@/lib/i18n/builder";
import { inGrace, RENEWAL_GRACE_DAYS } from "@/lib/plans";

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
    ["whatsapp", plan.whatsappButton],
    [({ once: "seoOnce", monthly: "seoMonthly", weekly: "seoWeekly" } as const)[plan.seoCheck], true],
    ["alerts", plan.alerts],
    ["stats", plan.stats],
    ["bookings", plan.bookings],
    ["crm", plan.crm],
    ["weekly", plan.weeklyEmail],
    ["language", plan.languages >= 2],
    ["priority", plan.prioritySupport],
  ];
}

export default async function PlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string; plan?: string; interval?: string; checkout?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const { paid } = query;
  // From the pricing page: open the checkout for the plan chosen there.
  const intent = parseIntent(query.plan, query.interval);
  const user = await requireUser(`/studio/sites/${id}/plan${intent ? `?${intentQuery(intent)}&checkout=1` : ""}`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [{ b, locale }, { used, period }] = await Promise.all([getBuilder(), creditsUsed(site)]);
  const t = b.plan;
  const plan = site.plan;
  const domainsOn = domainsEnabled();
  const limit = period.limit;
  const share = Math.min(100, Math.round((used / limit) * 100));
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const now = new Date();
  const reset = period.resets;
  // India pays in rupees through Razorpay; everyone else through Paddle.
  const { gateway, currency } = gatewayFor((await headers()).get("x-vercel-ip-country"), locale, user.email);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const subscribed = Boolean(site.paddleSubscriptionId);
  // A site with a Paddle subscription keeps changing it there, wherever the owner is now.
  const rupees = gateway === "razorpay" && !subscribed;
  const checkoutEnabled = !rupees && checkoutFor(user.email);
  // Rupee payments do not renew on their own: the current plan can be renewed (adding time) or upgraded.
  const rupeeOffers = (["starter", "pro"] as const).filter(
    (p) => PLANS[p].editsPerMonth > plan.editsPerMonth || (p === plan.id && Boolean(site.planUntil)),
  );
  // With a subscription the owner can switch to the other paid plan (or interval); otherwise only upgrades show.
  const offers = (["starter", "pro"] as const).filter((p) => (subscribed ? true : PLANS[p].editsPerMonth > plan.editsPerMonth));
  const higher = offers.filter((p) => PLANS[p].editsPerMonth > plan.editsPerMonth);
  const foundingOpen = checkoutEnabled && !checkoutTesting && !subscribed && (paddle.foundingDiscountIds.monthly || paddle.foundingDiscountIds.yearly)
    ? await paidSiteCount().then((n) => n < FOUNDING_SPOTS).catch(() => false)
    : false;
  const address = site.slug ? siteAddress(site.slug) : null;

  // Until online payment opens, an upgrade is an email; the plan is then switched by hand.
  const upgradeHref = (to: Exclude<PlanId, "free">) =>
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Upgrade to ${PLANS[to].name}`)}&body=${encodeURIComponent(
      `Please switch my website to ${PLANS[to].name}.\n\nWebsite: ${address ?? "not published yet"}\nSite ID: ${site.id}\nAccount: ${user.email}\n`,
    )}`;

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page st-acct st-plan">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>

        <section className="st-card st-acct-card">
          <p className="st-plan-label">{t.current}</p>
          <p className="st-plan-name">
            {plan.name}
            {plan.id !== "free" && site.planUntil && (
              <span>
                {inGrace({ plan: plan.id, planUntil: site.planUntil, paddleSubscriptionId: site.paddleSubscriptionId })
                  ? t.graceUntil.replace("{date}", date.format(site.planUntil)).replace("{end}", date.format(new Date(site.planUntil.getTime() + RENEWAL_GRACE_DAYS * 86_400_000)))
                  : t.until.replace("{date}", date.format(site.planUntil))}
              </span>
            )}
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
                <span>
                  {key === "domain" && !domainsOn ? `${t.features.domain} (${t.soon})` : t.features[key]}
                  {key === "whatsapp" && on && !site.content.contact.whatsapp && (
                    <>
                      {" "}
                      <Link href={`/studio/sites/${site.id}`}>{t.whatsappAdd}</Link>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {paid && <p className="st-card st-dom-card st-plan-ok" role="status">{t.paid}</p>}

        {rupees && rupeeOffers.length > 0 ? (
          <section className="st-card st-acct-card">
            <h2>{plan.id === "free" ? t.upgradeTitle : t.changeTitle}</h2>
            <RazorpayCheckout
              siteId={site.id}
              name={user.name}
              email={user.email}
              offers={rupeeOffers.map((p) => ({
                plan: p,
                name: PLANS[p].name,
                monthly: money.format(PRICES[p][currency].monthly),
                yearly: money.format(PRICES[p][currency].yearly),
                renew: p === plan.id,
              }))}
              initialInterval={intent?.interval ?? "monthly"}
              autoOpen={intent && query.checkout === "1" ? intent.plan : null}
            />
            <p>
              <Link href="/pricing">{t.seePlans}</Link>
            </p>
          </section>
        ) : checkoutEnabled && (offers.length > 0 || site.paddleCustomerId) ? (
          <section className="st-card st-acct-card">
            <h2>{subscribed ? t.changeTitle : t.upgradeTitle}</h2>
            <PlanCheckout
              siteId={site.id}
              userId={user.id}
              email={user.email}
              offers={offers.map((p) => ({
                plan: p,
                name: PLANS[p].name,
                monthly: money.format(PRICES[p][currency].monthly),
                yearly: money.format(PRICES[p][currency].yearly),
              }))}
              prices={{
                starter: { monthly: paddle.prices.starter.monthly!, yearly: paddle.prices.starter.yearly! },
                pro: { monthly: paddle.prices.pro.monthly!, yearly: paddle.prices.pro.yearly! },
              }}
              subscribed={subscribed}
              hasPortal={Boolean(site.paddleCustomerId && paddle.apiKey)}
              environment={paddle.environment}
              clientToken={paddle.clientToken!}
              discountIds={{
                monthly: foundingOpen ? paddle.foundingDiscountIds.monthly ?? null : null,
                yearly: foundingOpen ? paddle.foundingDiscountIds.yearly ?? null : null,
              }}
              customerId={site.paddleCustomerId}
              initialInterval={intent?.interval ?? "monthly"}
              autoOpen={intent && query.checkout === "1" && !paid ? intent.plan : null}
            />
            <p>
              <Link href="/pricing">{t.seePlans}</Link>
            </p>
          </section>
        ) : higher.length > 0 ? (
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
        ) : null}
      </main>
      </BusinessFrame>
    </>
  );
}
