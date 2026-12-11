import type { MetadataRoute } from "next";
import { siteUrl } from "./site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // API routes and the signed-in Studio have nothing to index. The Studio
      // pages are also "noindex", for links that reach them anyway.
      { userAgent: "*", allow: "/", disallow: ["/api/", "/studio/"] },
    ],
    sitemap: [
      siteUrl("/sitemap.xml"),
      // Old news-site addresses that now answer 410, so crawlers drop them
      // sooner. Remove once Search Console no longer lists them.
      siteUrl("/retired-sitemap.xml"),
    ],
  };
}
