import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PreviewShell from "@/components/builder/PreviewShell";
import { findPlaceholders } from "@/lib/builder/schema";
import { loadPreview } from "@/lib/builder/previews";
import { PALETTES, PALETTES_BY_TYPE } from "@/lib/builder/theme";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const preview = await loadPreview(token).catch(() => null);
  return {
    title: preview ? `Preview: ${preview.details.name}` : "Preview",
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function PreviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const preview = await loadPreview(token);
  if (!preview) notFound();
  return (
    <PreviewShell
      token={token}
      name={preview.details.name}
      placeId={preview.details.placeId}
      businessType={preview.businessType}
      theme={preview.payload.theme}
      palettes={PALETTES_BY_TYPE[preview.businessType].map((k) => ({
        key: k,
        label: PALETTES[k].label,
        primary: PALETTES[k].primary,
        surface: PALETTES[k].surface,
      }))}
      placeholders={findPlaceholders(preview.doc)}
      usedFallbackCopy={preview.payload.copySource === "fallback"}
      expiresAt={preview.expiresAt.toISOString()}
    />
  );
}
