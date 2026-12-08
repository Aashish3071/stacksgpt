import { ImageResponse } from "next/og";
import { BLOG_ARTICLES } from "@/lib/blog/articles";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "StacksGPT Blog: Google Business Profile vs. Website";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = BLOG_ARTICLES.find((item) => item.slug === slug);
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: 68, color: "#fff", background: "linear-gradient(135deg,#2b1d6b 0%,#4c32b0 58%,#7550d2 100%)", fontFamily: "Arial, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, color: "#a3f0bd", fontSize: 26, fontWeight: 700 }}><span style={{ display: "flex", width: 18, height: 18, borderRadius: 99, background: "#a3f0bd" }} />STACKSGPT · THE BLOG</div>
      <div style={{ display: "flex", maxWidth: 1040, marginTop: 76, fontSize: 64, fontWeight: 750, lineHeight: 1.07, letterSpacing: -2 }}>{article?.title ?? "Practical advice for your business online"}</div>
      <div style={{ display: "flex", marginTop: "auto", color: "#e2dafb", fontSize: 25 }}>Clear advice for building a small-business website.</div>
    </div>,
    size,
  );
}
