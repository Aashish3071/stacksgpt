import { siteAddress } from "@/lib/sites/address";
import { loadPublished } from "@/lib/sites/published";

export const dynamic = "force-dynamic";

/** robots.txt for one published site, at {slug}.stacksgpt.com/robots.txt. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadPublished(slug);
  const indexable = Boolean(data?.place && !data.place.demo);
  const body = indexable
    ? `User-agent: *\nAllow: /\n\nSitemap: ${siteAddress(slug)}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
