import type { Metadata } from "next";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { PRICING } from "@/lib/i18n/pricing";
import { getLocale } from "@/lib/i18n/server";
import { CONTACT_EMAIL, SITE_NAME, siteUrl } from "../site";
import "./pricing.css";

export async function generateMetadata(): Promise<Metadata> {
  const copy = PRICING[await getLocale()];
  return {
    title: `${copy.title} | ${SITE_NAME}`,
    description: copy.intro,
    alternates: { canonical: siteUrl("/pricing") },
  };
}

export default async function PricingPage() {
  const locale = await getLocale();
  const copy = PRICING[locale];
  const money = new Intl.NumberFormat(locale, {
    style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0,
  });
  const plans = [
    {
      name: "Free Preview",
      monthly: 0,
      yearly: null,
      features: copy.free,
      action: <Link className="pricing-action" href="/studio/new">{copy.preview}</Link>,
    },
    {
      name: "Website",
      monthly: 12,
      yearly: 120,
      features: copy.website,
      featured: true,
      action: <a className="pricing-action" href={`mailto:${CONTACT_EMAIL}?subject=StacksGPT%20Website`}>{copy.ask}</a>,
    },
    {
      name: "Website Plus",
      monthly: 19,
      yearly: 190,
      features: copy.plus,
      status: copy.comingSoon,
    },
  ];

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
          <div className="pricing-grid">
            {plans.map((plan) => (
              <article className={`pricing-card${plan.featured ? " pricing-featured" : ""}`} key={plan.name}>
                <div className="pricing-card-heading">
                  <h2>{plan.name}</h2>
                  {plan.status && <span className="pricing-status">{plan.status}</span>}
                </div>
                <div className="pricing-rates">
                  <p><strong>{money.format(plan.monthly)}</strong>{plan.yearly !== null && <span> {copy.monthly}</span>}</p>
                  {plan.yearly !== null && <p className="pricing-year">{copy.yearly.replace("{price}", money.format(plan.yearly))}</p>}
                </div>
                <ul>
                  {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
                </ul>
                {plan.action}
              </article>
            ))}
          </div>
          <p className="pricing-note">USD · {copy.forthcoming}</p>
        </section>
      </main>
      <MarketingFooter locale={locale} pricing />
    </div>
  );
}
