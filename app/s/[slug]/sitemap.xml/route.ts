import { builtPages } from "@/lib/sites/pages";
import { loadPublished, publicUrl } from "@/lib/sites/published";

export const dynamic = "force-dynamic";

/** The sitemap of a published site (its home page and any other pages) for a published site, at {slug}.stacksgpt.com/sitemap.xml. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadPublished(decodeURIComponent(slug));
  if (!data || data.place?.demo) return new Response("Not found", { status: 404 });
  const url = publicUrl(data.site);
  const pages = builtPages(data.site.published.content.code);
  // Pro: the same pages in the second language, at /{language}/….
  const second = data.site.plan.languages >= 2 ? data.site.published.content.second?.language : undefined;
  const bases = second ? [url, `${url}/${second}`] : [url];
  const urls = bases
    .flatMap((base) => (pages.length ? pages : ["home"]).map((p) => (p === "home" ? `${base}/` : `${base}/${p}`)))
    .map((loc) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${data.site.published.at.toISOString()}</lastmod>\n  </url>`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
