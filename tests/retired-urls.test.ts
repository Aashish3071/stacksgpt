import { describe, expect, it } from "vitest";
import { isRetiredPath, retiredPaths } from "@/lib/seo/retired";

describe("retired news-site addresses", () => {
  it("answers 410 for old articles, categories, blueprints and pages", () => {
    for (const path of ["/article/openai-agents-api", "/category/coding", "/tag/llm", "/blueprints", "/blueprints/content-automation", "/latest", "/about", "/feed.xml", "/sitemaps/1"]) {
      expect(isRetiredPath(path), path).toBe(true);
    }
  });

  it("never catches a live page", () => {
    for (const path of ["/", "/de", "/pricing", "/blog", "/blog/google-business-profile-vs-website", "/resources", "/resources/quickstart", "/directory", "/de/directory/de/berlin", "/contact", "/no-listing", "/privacy", "/terms", "/refund-policy", "/studio", "/studio/new", "/sitemap.xml", "/llms.txt", "/aboutus", "/articles-of-association"]) {
      expect(isRetiredPath(path), path).toBe(false);
    }
  });

  it("lists only addresses that answer 410", () => {
    const paths = retiredPaths();
    expect(paths.length).toBeGreaterThan(40);
    for (const path of paths) expect(isRetiredPath(path), path).toBe(true);
  });
});
