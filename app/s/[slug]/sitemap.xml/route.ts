import { siteAddress } from "@/lib/sites/address";
import { loadPublished } from "@/lib/sites/published";

export const dynamic = "force-dynamic";

/** A one-page sitemap for a published site, at {slug}.stacksgpt.com/sitemap.xml. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadPublished(slug);
  if (!data || data.place?.demo) return new Response("Not found", { status: 404 });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteAddress(slug)}/</loc>
    <lastmod>${data.site.published.at.toISOString()}</lastmod>
  </url>
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
