import { notFound } from "next/navigation";
import { Editor } from "@/components/studio/Editor";
import { requireOwner } from "@/lib/auth";
import { GUEST_DAYS } from "@/lib/guests";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { aiCopyEnabled, blobPresigned, uploadsEnabled } from "@/lib/env";
import { siteAddress } from "@/lib/sites/address";
import { getOwnedSite, listMessages } from "@/lib/sites/store";
import type { Metadata } from "next";
import { getBuilder } from "@/lib/i18n/builder/server";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.editor.metaTitle };
}
export const dynamic = "force-dynamic";
// The AI takes a minute or two to design and code a page.
export const maxDuration = 300;

export default async function EditSitePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireOwner(`/studio/sites/${id}`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);

  if (!place) {
    const t = (await getBuilder()).b.editor;
    return (
      <main className="st-wrap st-page st-narrow">
        <div className="st-card st-flow-card">
          <h1>{t.loadFailedTitle}</h1>
          <p className="st-lead">{t.loadFailedText}</p>
        </div>
      </main>
    );
  }

  const messages = await listMessages(site.id);
  const live =
    site.published && site.slug
      ? {
          slug: site.slug,
          url: site.customDomainVerified && site.customDomain && site.plan.customDomain ? `https://${site.customDomain}` : siteAddress(site.slug),
          publishedAt: site.published.at.toISOString(),
          content: site.published.content,
          category: site.published.category,
        }
      : null;

  return (
    <Editor
      siteId={site.id}
      initialCategory={site.category}
      initialContent={site.content}
      place={place}
      aiEnabled={aiCopyEnabled}
      // Guests cannot upload files until they save their site.
      uploadsEnabled={uploadsEnabled && !user.isAnonymous}
      uploadsPresigned={blobPresigned}
      initialMessages={messages}
      initialSlug={site.slug}
      initialLive={live}
      guestDays={user.isAnonymous ? GUEST_DAYS : undefined}
    />
  );
}
