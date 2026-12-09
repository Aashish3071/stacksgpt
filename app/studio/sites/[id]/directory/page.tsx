import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { DirectoryForm } from "@/components/studio/DirectoryForm";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { siteUrl } from "@/app/site";
import { requireUser } from "@/lib/auth";
import { directoryPath } from "@/lib/directory/core";
import { getOwnListing, suggestedListing } from "@/lib/directory/store";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { getOwnedSite } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.directory.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function DirectoryListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/directory`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const { b, locale } = await getBuilder();
  const t = b.directory;

  // No profile yet: suggest one from the live Google listing for the owner to check and save.
  let listing = await getOwnListing(site.id);
  if (!listing) {
    const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
    listing = suggestedListing({ name: place?.name ?? "", city: place?.city, country: place?.country }, site.content.hero.subheadline);
  }
  const live = Boolean(site.published && site.slug);

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>
        {!live && <p className="st-card st-dom-card">{t.notPublished}</p>}
        <DirectoryForm
          siteId={site.id}
          initial={listing}
          publicUrl={live && site.slug ? siteUrl(directoryPath(locale, "b", site.slug)) : null}
        />
        <p className="st-back">
          <Link href={`/studio/sites/${id}`}>
            <Icon name="arrowLeft" size={16} />
            {t.back}
          </Link>
        </p>
      </main>
    </>
  );
}
