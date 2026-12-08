import { BlogIndexView, blogIndexMetadata } from "@/components/blog/BlogViews";

export const metadata = blogIndexMetadata("en");

export default function BlogPage() {
  return <BlogIndexView locale="en" />;
}
