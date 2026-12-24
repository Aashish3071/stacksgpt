import type { Metadata } from "next";
import { headers } from "next/headers";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { PRICING } from "@/lib/i18n/pricing";
import { OWN_DOMAIN } from "@/lib/i18n/own-domain";
import { getLocale } from "@/lib/i18n/server";
import { localeDir } from "@/lib/i18n/locales";
import { aedInUsd, FOUNDING_SPOTS, PLANS, PRICES } from "@/lib/plans";
import { paidSiteCount } from "@/lib/sites/store";
import { getCurrentUser } from "@/lib/auth";
import { checkoutFor, checkoutOpen, checkoutTesting, gatewayFor } from "@/lib/billing/config";
import { domainsEnabled } from "@/lib/domains/vercel";
import { env } from "@/lib/env";
import { upgradePath, type Interval, type PaidPlan } from "@/lib/billing/intent";
import { CONTACT_EMAIL, SITE_NAME, siteUrl } from "../site";
import "./pricing.css";
import { BuilderLink } from "@/components/marketing/BuilderLink";

export async function generateMetadata(): Promise<Metadata> {
  const copy = PRICING[await getLocale()];
  return {
    title: `${copy.title} | ${SITE_NAME}`,
    description: copy.intro,
    alternates: { canonical: siteUrl("/pricing") },
  };
}

export const dynamic = "force-dynamic";

/** Founding places left, or null when the database cannot be reached. */
async function foundingLeft(): Promise<number | null> {
  try {
    return Math.max(0, FOUNDING_SPOTS - (await paidSiteCount()));
  } catch (error) {
    console.error("Founding count failed", error);
    return null;
  }
}

export default async function PricingPage() {
  const locale = await getLocale();
  const copy = PRICING[locale];
  const email = await getCurrentUser().then((u) => u?.email ?? null).catch(() => null);
  // India pays in rupees through Razorpay (once it is open, or for a signed-in tester); everyone else through Paddle.
  const { gateway, currency } = gatewayFor((await headers()).get("x-vercel-ip-country"), locale, email);
  const rupees = gateway === "razorpay";
  // In a right-to-left language a price like "15 US$" is shown as one left-to-right run,
  // or the dollar sign jumps to the other side ("$US 15").
  const ltr = (text: string) => localeDir(locale) === "rtl" ? `\u2066${text.replace(/\u200f/g, "")}\u2069` : text;
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0,
  });
  const money = { format: (value: number) => ltr(formatter.format(value)) };
  // What a yearly price comes to each month: rupees whole, other currencies to the cent when not whole.
  const perMonth = (yearly: number) => {
    const value = yearly / 12;
    const cents = currency !== "INR" && Math.round(value * 100) % 100 !== 0;
    return ltr(new Intl.NumberFormat(locale, {
      style: "currency", currency, currencyDisplay: "narrowSymbol",
      minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0,
    }).format(value));
  };
  // The founding offer is a Paddle discount, so it is not shown with rupee prices.
  const left = rupees ? 0 : await foundingLeft();
  // While checkout is limited to testers, a signed-in tester sees the real buttons
  // (on app.stacksgpt.com, where the sign-in cookie is); everyone else keeps the email button.
  const tester = checkoutTesting && checkoutFor(email);
  const buyable = rupees || checkoutOpen || tester;
  // With checkout on, the button goes to the Studio's website picker (signing in or up first if
  // needed), which opens the checkout for this plan at the billing the visitor picked on the switch.
  const buyHref = (plan: PaidPlan, interval: Interval) => `${env.appUrl}${upgradePath({ plan, interval })}`;
  const ask = (plan: PaidPlan, name: string) =>
    buyable ? (
      <>
        <a className="pricing-action" data-billing="monthly" href={buyHref(plan, "monthly")}>{copy.choose.replace("{plan}", name)}</a>
        <a className="pricing-action" data-billing="yearly" href={buyHref(plan, "yearly")}>{copy.choose.replace("{plan}", name)}</a>
      </>
    ) : (
      <a className="pricing-action" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`StacksGPT ${name}`)}`}>{copy.ask}</a>
    );
  // Own domains need the Vercel API keys (lib/domains/vercel.ts). Until they are set, the
  // feature is marked "coming soon" so nobody pays for something they cannot use yet.
  const domainsOn = domainsEnabled();
  const mark = (list: readonly string[]) =>
    domainsOn ? list : list.map((f) => (f === copy.domainFeature ? `${f} (${copy.soon})` : f));
  const domain = OWN_DOMAIN[locale];
  const plans = [
    {
      name: PLANS.free.name,
      monthly: 0,
      yearly: null as number | null,
      paid: null as PaidPlan | null,
      features: copy.free,
      action: <BuilderLink className="pricing-action" href="/studio/new">{copy.start}</BuilderLink>,
    },
    {
      name: PLANS.starter.name,
      monthly: PRICES.starter[currency].monthly,
      yearly: PRICES.starter[currency].yearly,
      features: mark(copy.starter),
      paid: "starter" as PaidPlan,
      featured: true,
      status: copy.popular,
      action: ask("starter", PLANS.starter.name),
    },
    {
      name: PLANS.pro.name,
      monthly: PRICES.pro[currency].monthly,
      yearly: PRICES.pro[currency].yearly,
      paid: "pro" as PaidPlan,
      features: mark(copy.pro),
      action: ask("pro", PLANS.pro.name),
    },
  ];
  const founding = left === null
    ? copy.foundingAll.replace("{total}", String(FOUNDING_SPOTS))
    : left > 0
      ? copy.founding.replace("{total}", String(FOUNDING_SPOTS)).replace("{left}", String(left))
      : null;

  return (
    <div className="builder-landing pricing-page" lang={locale}>
      <MarketingHeader locale={locale} pricing />
      <main>
        <section className="hero pricing-hero">
          <div className="wrap hero-head">
            <p className="kicker">{copy.title}</p>
            <h1>{copy.heading}</h1>
            <p className="lead">{copy.intro}</p>
          </div>
        </section>
        <section className="wrap pricing-offers" aria-label={copy.title}>
          {founding && <p className="pricing-founding">{founding}</p>}
          {/* Monthly first, so the lower price is what people see; the yearly option shows the saving.
              The switch is plain radio buttons and CSS (pricing.css), so it works without JavaScript. */}
          <fieldset className="pricing-switch">
            <legend className="pricing-hidden">{copy.billing}</legend>
            <label>
              <input type="radio" name="billing" value="monthly" defaultChecked />
              <span>{copy.monthlyOption}</span>
            </label>
            <label>
              <input type="radio" name="billing" value="yearly" />
              <span>{copy.yearlyOption} <span className="pricing-save">{domainsOn ? `${copy.twoFree} + ${copy.freeDomain}` : copy.twoFree}</span></span>
            </label>
          </fieldset>
          <div className="pricing-grid">
            {plans.map((plan) => (
              <article className={`pricing-card${plan.featured ? " pricing-featured" : ""}`} key={plan.name}>
                <div className="pricing-card-heading">
                  <h2>{plan.name}</h2>
                  {plan.status && <span className="pricing-status">{plan.status}</span>}
                </div>
                <div className="pricing-rates">
                  {plan.yearly === null ? (
                    <p><strong>{money.format(plan.monthly)}</strong></p>
                  ) : (
                    <>
                      <div data-billing="monthly">
                        <p><strong>{money.format(plan.monthly)}</strong> <span>{copy.monthly}</span></p>
                      </div>
                      <div data-billing="yearly">
                        <p><strong>{money.format(plan.yearly)}</strong> <span>{copy.perYear}</span></p>
                        <p className="pricing-year">{copy.perMonthYearly.replace("{price}", perMonth(plan.yearly))}</p>
                      </div>
                    </>
                  )}
                </div>
                <ul>
                  {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
                  {plan.paid && domainsOn && <li data-billing="yearly"><b>{copy.yearlyDomain}</b></li>}
                </ul>
                {plan.action}
              </article>
            ))}
          </div>
          <p className="pricing-note">{currency} · {buyable ? (rupees ? copy.vatIn : copy.vat) : copy.forthcoming}</p>
          {currency === "AED" && (
            <p className="pricing-note">
              {copy.aedNote
                .replace("{usd}", `US$${aedInUsd(PRICES.starter.AED.monthly)} / US$${aedInUsd(PRICES.pro.AED.monthly)}`)
                .replace("{usdYear}", `US$${aedInUsd(PRICES.starter.AED.yearly)} / US$${aedInUsd(PRICES.pro.AED.yearly)}`)}
            </p>
          )}
        </section>
        {domainsOn && (
          <section className="wrap pricing-domain" id="own-domain" aria-labelledby="own-domain-title">
            <h2 id="own-domain-title">{domain.title}</h2>
            <p className="pricing-domain-lead">{domain.lead}</p>
            <ol>
              {domain.steps.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="pricing-domain-included">
              <h3>{domain.includedTitle}</h3>
              <ul>
                {domain.included.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </div>
            <p className="pricing-note">{domain.note}</p>
          </section>
        )}
      </main>
      <MarketingFooter locale={locale} pricing />
    </div>
  );
}
