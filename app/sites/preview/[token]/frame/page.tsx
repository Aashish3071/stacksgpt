import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteRenderer from "@/components/builder/SiteRenderer";
import { loadPreview } from "@/lib/builder/previews";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** The bare generated site, rendered inside the preview shell's iframe. */
export default async function PreviewFrame({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const preview = await loadPreview(token);
  if (!preview) notFound();
  const photoCredits = Object.fromEntries(preview.details.photos.map((p) => [p.name, p.attributions]));
  return (
    <SiteRenderer
      doc={preview.doc}
      live={{
        reviews: preview.details.reviews,
        photoCredits,
        mapsEmbedKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY,
        mode: "preview",
      }}
    />
  );
}
