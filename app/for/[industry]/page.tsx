import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Landing } from "@/components/marketing/Landing";
import { INDUSTRIES, industryBySlug } from "@/lib/marketing/industries";

/** Ad landing pages, one per industry (India and UAE ads, English). */
export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ industry: i.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ industry: string }> }): Promise<Metadata> {
  const industry = industryBySlug((await params).industry);
  if (!industry) return {};
  const path = `/for/${industry.slug}`;
  return {
    title: { absolute: industry.seoTitle },
    description: industry.seoDescription,
    alternates: { canonical: path },
    openGraph: { title: industry.seoTitle, description: industry.seoDescription, url: path },
  };
}

export default async function IndustryLanding({ params }: { params: Promise<{ industry: string }> }) {
  const industry = industryBySlug((await params).industry);
  if (!industry) notFound();
  return <Landing locale="en" industry={industry} />;
}
