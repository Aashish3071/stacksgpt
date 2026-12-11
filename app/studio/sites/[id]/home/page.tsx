import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteUrl } from "@/app/site";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { BusinessHome, type GoogleState } from "@/components/studio/BusinessHome";
import { requireUser } from "@/lib/auth";
import { directoryPath } from "@/lib/directory/core";
import { getOwnListing } from "@/lib/directory/store";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { listEnquiries, unreadCounts } from "@/lib/sites/enquiries";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddress, siteAddressLabel } from "@/lib/sites/address";
import { getOwnedSite } from "@/lib/sites/store";
import { EMPTY_TOTALS, totalsFor } from "@/lib/sites/stats";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.home.metaTitle };
}

/** "2 hours ago": right in every time zone, unlike a clock time printed on the server. */
function ago(iso: string, locale: string): string {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (minutes > -60) return rtf.format(Math.min(minutes, -1), "minute");
  if (minutes > -60 * 24) return rtf.format(Math.round(minutes / 60), "hour");
  return rtf.format(Math.round(minutes / 1440), "day");
}

/** "My business": the screen an owner comes back to every day. */
export default async function BusinessHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/home`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const own = site.placeId.startsWith("own_");
  const [place, unread, enquiries, stats, listing, { b, count, locale }] = await Promise.all([
    getPlace(site.placeId, siteLanguage(site.content)).catch(() => null),
    unreadCounts([site.id]),
    listEnquiries(site.id, 3).catch(() => []),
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
  // Rating and review count are read live from Google, never stored.
  const google: GoogleState = own
    ? { kind: "own" }
    : place
      ? {
          kind: "listed",
          rating: place.rating ?? null,
          reviews: place.ratingCount ?? 0,
          reviewUrl: place.demo ? null : `https://search.google.com/local/writereview?placeid=${encodeURIComponent(place.id)}`,
        }
      : { kind: "unknown" };

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
        <BusinessHome
          t={b.home}
          te={b.enquiries}
          siteId={site.id}
          name={site.content.label || place?.name || b.dashboard.untitled}
          businessPhone={place?.phone ?? null}
          planName={site.plan.name}
          live={live ? { url: siteAddress(site.slug!), label: siteAddressLabel(site.slug!) } : null}
          // Website visits are a paid feature; directory page views show on every plan.
          week={live && site.plan.stats ? week : null}
          unread={unread.get(site.id) ?? 0}
          enquiries={enquiries.map((e) => ({ id: e.id, name: e.name, contact: e.contact, message: e.message, read: e.read, at: e.createdAt.toISOString() }))}
          google={google}
          directory={directory}
          countLabel={count}
          formatTime={(iso) => ago(iso, locale)}
        />
      </BusinessFrame>
    </>
  );
}
