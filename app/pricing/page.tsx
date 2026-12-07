import { MarketingHeader, MarketingFooter } from "@/components/marketing/Shell";
import { Icon } from "@/components/ui/Icon";
import { getMessages } from "@/lib/i18n/server";
import { PRICING } from "@/lib/i18n/pricing";
import { CONTACT_EMAIL } from "../site";
import Link from "next/link";

export async function generateMetadata() {
  const { locale } = await getMessages();
  return { title: PRICING[locale].title + " | StacksGPT", description: PRICING[locale].notice, alternates: { canonical: "/pricing" } };
}

export default async function Pricing() {
  const { locale, t } = await getMessages();
  const copy = PRICING[locale];
  return <div className="builder-landing" lang={locale}>
    <MarketingHeader locale={locale} landing={false} />
    <main className="wrap price-page">
      <div className="price-intro">
        <h1>{copy.title}</h1><p>{copy.notice}</p>
        <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(copy.title + " · StacksGPT")}`}>{copy.contact} ↗</a>
      </div>
      <section className="price-available">
        <h2>{copy.available}</h2>
        <ul>{copy.features.map(text => <li key={text}><Icon name="check" size={17}/>{text}</li>)}</ul>
        <Link href="/studio/new" className="nav-cta">{t.common.getStarted} →</Link>
      </section>
    </main>
    <MarketingFooter locale={locale} />
  </div>;
}
