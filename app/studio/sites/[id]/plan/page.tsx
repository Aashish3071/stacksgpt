import Link from "@/components/studio/StudioLink";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CancelRenewalButton } from "@/components/studio/CancelRenewalButton";
import { EmailUpgrade } from "@/components/studio/PlanChooser";
import { PlanCheckout } from "@/components/studio/PlanCheckout";
import { RazorpayCheckout } from "@/components/studio/RazorpayCheckout";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/app/site";
import { requireUser } from "@/lib/auth";
import { intentQuery, parseIntent, type PaidPlan } from "@/lib/billing/intent";
import { checkoutFor, checkoutTesting, gatewayFor, paddle, subscriptionsFor } from "@/lib/billing/config";
import { firstCharge, timeLeft } from "@/lib/billing/razorpay";
import { catchUpSubscriptions, renewals } from "@/lib/billing/subscriptions";
import { getBuilder } from "@/lib/i18n/builder/server";
import { FOUNDING_SPOTS, monthStart, PLANS, PRICES, type PlanId } from "@/lib/plans";
import { domainsEnabled } from "@/lib/domains/vercel";
import { siteAddress } from "@/lib/sites/address";
import { creditsUsed, getOwnedSite, paidSiteCount } from "@/lib/sites/store";
import { PlanUnlocked } from "@/components/studio/PlanUnlocked";
import { planFeatures, unlockedFeatures, type FeatureKey } from "@/lib/plan-features";
import { inGrace, RENEWAL_GRACE_DAYS } from "@/lib/plans";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.plan.metaTitle };
}
export const dynamic = "force-dynamic";

/** Where each feature is used, for the welcome after buying a plan. "" is the editor. */
const FEATURE_PAGES: Partial<Record<FeatureKey, string>> = {
  whatsapp: "?whatsapp=1",
  domain: "/domain",
  seoMonthly: "/seo",
  seoWeekly: "/seo",
  stats: "/stats",
  bookings: "/bookings",
  crm: "/enquiries",
  language: "/languages",
};

export default async function PlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string; plan?: string; interval?: string; checkout?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const { paid } = query;
  // From an upgrade button: the plan choice comes first, with this plan picked.
  // checkout=1 (a plan already chosen on the pricing page) also opens the payment.
  const intent = parseIntent(query.plan, query.interval);
  const user = await requireUser(`/studio/sites/${id}/plan${intent ? `?${intentQuery(intent)}${query.checkout === "1" ? "&checkout=1" : ""}` : ""}`);
  const caughtUp = await catchUpSubscriptions(user.id);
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
  const renewal = (await renewals([site])).get(site.id) ?? null;
  const visitor = gatewayFor((await headers()).get("x-vercel-ip-country"), locale, user.email);
  // A site renewed through Razorpay stays in rupees, wherever the owner is now.
  const { gateway, currency } = renewal ? { gateway: "razorpay" as const, currency: "INR" as const } : visitor;
  const autopay = subscriptionsFor(user.email);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
  const subscribed = Boolean(site.paddleSubscriptionId);
  // A site with a Paddle subscription keeps changing it there, wherever the owner is now.
  const rupees = gateway === "razorpay" && !subscribed;
  const checkoutEnabled = !rupees && checkoutFor(user.email);
  // The current plan can be renewed or upgraded. With autopay every change is a new subscription that
  // waits for the time already paid for, so going down to Starter works too.
  const rupeeOffers = (["starter", "pro"] as const).filter(
    (p) => (autopay && Boolean(site.planUntil)) || PLANS[p].editsPerMonth > plan.editsPerMonth || (p === plan.id && Boolean(site.planUntil)),
  );
  // With a subscription the owner can switch to the other paid plan (or interval); otherwise only upgrades show.
  const offers = (["starter", "pro"] as const).filter((p) => (subscribed ? true : PLANS[p].editsPerMonth > plan.editsPerMonth));
  const higher = offers.filter((p) => PLANS[p].editsPerMonth > plan.editsPerMonth);
  const offerOf = (p: PaidPlan) => ({
    plan: p,
    name: PLANS[p].name,
    monthly: money.format(PRICES[p][currency].monthly),
    yearly: money.format(PRICES[p][currency].yearly),
  });
  const fullDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const startsOn = (p: PaidPlan) => {
    const first = firstCharge(timeLeft({ plan: plan.id, planUntil: site.planUntil }, p, now), now);
    return first ? fullDate.format(first) : null;
  };
  const graceEnd = site.planUntil ? new Date(site.planUntil.getTime() + RENEWAL_GRACE_DAYS * 86_400_000) : null;
  const shown = rupees ? rupeeOffers : checkoutEnabled ? offers : higher;
  /** The owner tapped an upgrade: the plans go above the current plan. */
  const choosing = Boolean(intent && shown.length > 0 && !paid);
  // The plan picked at first: the one asked for, else the next one up (or the one to renew).
  const initialPlan: PaidPlan = intent && shown.includes(intent.plan) ? intent.plan : (subscribed ? higher[0] : shown.find((p) => p === (renewal?.plan ?? plan.id)) ?? shown[0]) ?? shown[shown.length - 1] ?? "starter";
  const choice = { initialPlan, initialInterval: intent?.interval ?? renewal?.interval ?? ("monthly" as const), domainSoon: !domainsOn };
  const foundingOpen = checkoutEnabled && !checkoutTesting && !subscribed && (paddle.foundingDiscountIds.monthly || paddle.foundingDiscountIds.yearly)
    ? await paidSiteCount().then((n) => n < FOUNDING_SPOTS).catch(() => false)
    : false;
  const address = site.slug ? siteAddress(site.slug) : null;

  // Until online payment opens, an upgrade is an email; the plan is then switched by hand.
  const upgradeHref = (to: Exclude<PlanId, "free">) =>
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Upgrade to ${PLANS[to].name}`)}&body=${encodeURIComponent(
      `Please switch my website to ${PLANS[to].name}.\n\nWebsite: ${address ?? "not published yet"}\nSite ID: ${site.id}\nAccount: ${user.email}\n`,
    )}`;

  const currentPlan = (
    <section className="st-card st-acct-card">
      <p className="st-plan-label">{t.current}</p>
      <p className="st-plan-name">
        {plan.name}
        {plan.id !== "free" && site.planUntil && (
          <span>
            {renewal && renewal.next && graceEnd
              ? renewal.failing
                ? t.autoFailed.replace("{date}", fullDate.format(graceEnd))
                : t.autoRenews.replace("{date}", fullDate.format(renewal.next)).replace("{price}", money.format(renewal.rupees))
              : inGrace({ plan: plan.id, planUntil: site.planUntil, paddleSubscriptionId: site.paddleSubscriptionId })
              ? t.graceUntil.replace("{date}", date.format(site.planUntil)).replace("{end}", date.format(new Date(site.planUntil.getTime() + RENEWAL_GRACE_DAYS * 86_400_000)))
              : t.until.replace("{date}", (rupees ? fullDate : date).format(site.planUntil))}
          </span>
        )}
      </p>

      {renewal && site.planUntil && <CancelRenewalButton siteId={site.id} planName={PLANS[renewal.plan].name} until={fullDate.format(site.planUntil)} />}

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
        {planFeatures(plan).map(([key, on]) => (
          <li key={key} className={on ? "is-on" : "is-off"}>
            <Icon name={on ? "check" : "lock"} size={15} />
            <span>
              {key === "domain" && !domainsOn ? `${t.features.domain} (${t.soon})` : t.features[key]}
              {key === "whatsapp" && on && !site.content.contact.whatsapp && (
                <>
                  {" "}
                  <Link href={`/studio/sites/${site.id}?whatsapp=1`}>{b.manual.whatsappAddButton}</Link>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
  // Autopay switched off again: a site that still has it can only cancel.
  const chooser = renewal && !autopay ? null : rupees && rupeeOffers.length > 0 ? (
    <section className="st-card st-acct-card">
      {!choosing && <h2>{plan.id === "free" ? t.upgradeTitle : t.changeTitle}</h2>}
      <RazorpayCheckout
        // Starts afresh after a payment, when the thank-you is shown above.
        key={paid ? "paid" : "open"}
        siteId={site.id}
        name={user.name}
        email={user.email}
        offers={rupeeOffers.map((p) => ({ ...offerOf(p), renew: p === plan.id, startsOn: autopay ? startsOn(p) : null }))}
        autopay={autopay}
        current={renewal && !renewal.failing ? { plan: renewal.plan, interval: renewal.interval } : null}
        {...choice}
        autoOpen={intent && query.checkout === "1" ? intent.plan : null}
      />
    </section>
  ) : checkoutEnabled && (offers.length > 0 || site.paddleCustomerId) ? (
    <section className="st-card st-acct-card">
      {!choosing && <h2>{subscribed ? t.changeTitle : t.upgradeTitle}</h2>}
      <PlanCheckout
        siteId={site.id}
        userId={user.id}
        email={user.email}
        offers={offers.map(offerOf)}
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
        {...choice}
        autoOpen={intent && query.checkout === "1" && !paid ? intent.plan : null}
      />
    </section>
  ) : higher.length > 0 ? (
    <section className="st-card st-acct-card">
      {!choosing && <h2>{t.upgradeTitle}</h2>}
      <p>{t.upgradeText}</p>
      <EmailUpgrade offers={higher.map(offerOf)} hrefs={Object.fromEntries(higher.map((p) => [p, upgradeHref(p)]))} {...choice} />
    </section>
  ) : null;

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page st-acct st-plan">
        <h1>{choosing ? t.chooseTitle : t.title}</h1>
        <p className="st-lead st-dom-lead">{choosing && shown.length > 1 ? t.chooseText : t.lead}</p>

        {(paid || caughtUp.includes(site.id)) && plan.id !== "free" && (
          <PlanUnlocked
            siteId={site.id}
            planId={plan.id}
            planName={plan.name}
            features={[
              { label: `${t.creditsMonthly}: ${plan.editsPerMonth}`, href: `/studio/sites/${site.id}` },
              ...unlockedFeatures(plan)
                .filter((key) => key !== "domain" || domainsOn)
                .map((key) => ({ label: t.features[key], href: FEATURE_PAGES[key] === undefined ? undefined : `/studio/sites/${site.id}${FEATURE_PAGES[key]}` })),
            ]}
          />
        )}
        {paid && <p className="st-card st-dom-card st-plan-ok" role="status">{paid === "auto" ? t.autoDone : t.paid}</p>}

        {choosing ? (
          <>
            {chooser}
            {currentPlan}
          </>
        ) : (
          <>
            {currentPlan}
            {chooser}
          </>
        )}
      </main>
      </BusinessFrame>
    </>
  );
}
