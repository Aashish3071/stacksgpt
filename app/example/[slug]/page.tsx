import { notFound } from "next/navigation";
import Link from "next/link";
import { SiteView } from "@/components/site/SiteView";
import "@/components/site/site.css";
import "@/app/landing.css";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { EXAMPLES } from "@/lib/sites/examples";

export const dynamicParams = false;
export const metadata = { title: "Example website | StacksGPT", robots: { index: false, follow: false } };
export function generateStaticParams() { return EXAMPLES.map(({ slug }) => ({ slug })); }

export default async function Example({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const example = EXAMPLES.find(item => item.slug === slug);
  if (!example) notFound();
  const sample = demoPlace(example.id);
  if (!sample) notFound();
  const place = { ...sample, phone: undefined, internationalPhone: undefined, photos: [{ url: example.image, width: 1000, height: 700 }] };
  const content = templateContent(example.category, place);
  return <><aside className="example-toolbar"><Link href="/#examples">← StacksGPT</Link><span>Fictional business · Example website</span><Link href="/studio/new">Build my website →</Link></aside>
    <SiteView content={content} category={example.category} place={place} /></>;
}
