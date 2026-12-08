import { siteUrl } from "@/app/site";

export type BlogArticleSummary = {
  slug: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
  category: string;
  metaDescription: string;
};

export const BLOG_ARTICLES: BlogArticleSummary[] = [
  {
    slug: "google-business-profile-vs-website",
    title: "Google Business Profile vs. Website: Do You Need Both?",
    excerpt: "Your Google Business Profile helps people find and contact you. A website gives you room to explain what you do. Here’s how to decide whether you need both.",
    publishedAt: "2026-12-08",
    readTime: "6 min read",
    category: "Small business websites",
    metaDescription: "See what your Google Business Profile does, when a website adds value, and how local businesses can use both without promising better rankings.",
  },
];

export function blogArticleUrl(slug: string) {
  return siteUrl(`/blog/${slug}`);
}
