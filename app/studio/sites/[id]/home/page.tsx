import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessHome } from "@/components/studio/BusinessHome";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { unreadCounts } from "@/lib/sites/enquiries";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddress, siteAddressLabel } from "@/lib/sites/address";
import { getOwnedSite } from "@/lib/sites/store";
import { EMPTY_TOTALS, totalsFor } from "@/lib/sites/stats";
import { getOwnListing } from "@/lib/directory/store";
import { directoryPath } from "@/lib/directory/core";
import { siteUrl } from "@/app/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.home.metaTitle };
}

/** "My business": the screen an owner comes back to every day. */
export default async function BusinessHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/home`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const [place, unread, stats, listing, { b, count }] = await Promise.all([
    getPlace(site.placeId, siteLanguage(site.content)).catch(() => null),
    unreadCounts([site.id]),
    // Website visits are a paid feature; directory page views show on every plan.
    site.published ? totalsFor([site.id], 7) : Promise.resolve(new Map()),
    getOwnListing(site.id).catch(() => null),
    getBuilder(),
  ]);

  const week = stats.get(site.id) ?? EMPTY_TOTALS;
  const live = site.published && site.slug;
  const directory =
    !live
      ? ({ state: "notLive" } as const)
      : listing?.exists && listing.listed && listing.city && listing.country
        ? ({ state: "listed", views: week.dirViews, city: listing.city, url: siteUrl(directoryPath("en", "b", site.slug!)) } as const)
        : ({ state: "off" } as const);

  return (
    <>
      <StudioHeader user={user} />
      <BusinessHome
        t={b.home}
        siteId={site.id}
        name={site.content.label || place?.name || b.dashboard.untitled}
        planName={site.plan.name}
        live={site.published && site.slug ? { url: siteAddress(site.slug), label: siteAddressLabel(site.slug) } : null}
        visits={week.views}
        showVisits={site.plan.stats}
        unread={unread.get(site.id) ?? 0}
        directory={directory}
        countLabel={count}
      />
    </>
  );
}
