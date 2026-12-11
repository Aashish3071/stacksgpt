import { retiredPaths } from "@/lib/seo/retired";
import { siteUrl } from "../site";

// Old news-site addresses (all answer 410 Gone). See lib/seo/retired.ts.
export const dynamic = "force-static";

export function GET() {
  const lastmod = "2026-12-10";
  const urls = retiredPaths()
    .map((path) => `  <url><loc>${siteUrl(path)}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join("\n");
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
