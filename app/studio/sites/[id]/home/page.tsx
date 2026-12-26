import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteUrl } from "@/app/site";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { BusinessHome, FoundCard, type GoogleState } from "@/components/studio/BusinessHome";
import { requireUser } from "@/lib/auth";
import { directoryPath } from "@/lib/directory/core";
import { getOwnListing } from "@/lib/directory/store";
import { getBuilder } from "@/lib/i18n/builder/server";
import { getPlace } from "@/lib/places/client";
import { missing } from "@/lib/missing";
import { businessFacts } from "@/lib/places/facts";
import { listEnquiries, unreadCounts } from "@/lib/sites/enquiries";
import { siteLanguage } from "@/lib/sites/languages";
import { siteAddress, siteAddressLabel } from "@/lib/sites/address";
import { creditsUsed, getOwnedSite } from "@/lib/sites/store";
import { EMPTY_TOTALS, totalsFor } from "@/lib/sites/stats";
import { gatewayFor } from "@/lib/billing/config";
import { choosePath } from "@/lib/billing/intent";
import { aedInUsd, PLANS, PRICES } from "@/lib/plans";
import { upgradeReason } from "@/lib/upgrade";
import { headers } from "next/headers";
import { formatWhen } from "@/lib/tools/booking";
import { getBookingSetup, listBookings } from "@/lib/tools/store";
import { listSeoReports } from "@/lib/seo-check/store";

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
  // Google can take a second to answer: its card is streamed in, and the page does not wait for it.
  const googlePlace = getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  const [place, bookingSetup, soon, [lastSeo], unread, enquiries, stats, listing, { b, count, locale }, credits, h] = await Promise.all([
    businessFacts(site),
    site.plan.bookings ? getBookingSetup(site.id).catch(() => null) : null,
    site.plan.bookings ? listBookings(site.id, new Date(), 100).catch(() => []) : [],
    listSeoReports(site.id, 1).catch(() => []),
    // Side numbers: if one cannot be read, the page still opens without it.
    unreadCounts([site.id]).catch(missing("unread count")),
    listEnquiries(site.id, 3).catch(() => []),
    site.published ? totalsFor([site.id], 7).catch(missing("visit totals")) : new Map(),
    getOwnListing(site.id).catch(() => null),
    getBuilder(),
    creditsUsed(site),
    headers(),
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
  const googleState = async (): Promise<GoogleState> => {
    if (own) return { kind: "own" };
    const listed = await googlePlace;
    if (!listed) return { kind: site.listingMissingAt ? "missing" : "unknown" };
    return {
      kind: "listed",
      rating: listed.rating ?? null,
      reviews: listed.ratingCount ?? 0,
      reviewUrl: listed.demo ? null : `https://search.google.com/local/writereview?placeid=${encodeURIComponent(listed.id)}`,
    };
  };

  // One upgrade reason, from this owner's own numbers (lib/upgrade.ts), priced yearly in their currency.
  const reason = upgradeReason({
    plan: site.plan,
    published: Boolean(live),
    address: live ? siteAddressLabel(site.slug!) : null,
    weekViews: week.views,
    unread: unread.get(site.id) ?? 0,
    credits: { used: credits.used, limit: credits.period.limit, resets: credits.period.resets },
    nextLimit: (to) => PLANS[to].editsPerMonth,
  });
  // Bookings card: locked below Pro, a setup nudge until switched on, else what is coming up.
  let bookings: { state: "locked" } | { state: "off" } | { state: "on"; upcoming: number; next: string | null } = { state: "locked" };
  if (site.plan.bookings) {
    if (!bookingSetup?.enabled) bookings = { state: "off" };
    else {
      const coming = soon.filter((x) => x.status === "confirmed");
      bookings = { state: "on", upcoming: coming.length, next: coming[0] ? formatWhen(coming[0].startsAt, bookingSetup.timeZone, locale) : null };
    }
  }

  // SEO card: the latest score and the best Maps position among the tracked searches.
  const bestMaps = lastSeo?.result.rankings?.filter((k) => k.maps).sort((a, b) => a.maps! - b.maps!)[0];
  const seo = lastSeo ? { score: lastSeo.score, maps: bestMaps ? { n: bestMaps.maps!, q: bestMaps.q } : null } : null;

  const th = b.home;
  let upgrade = null;
  if (reason) {
    const { currency } = gatewayFor(h.get("x-vercel-ip-country"), locale, user.email);
    const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
    const name = PLANS[reason.to].name;
    const { monthly, yearly } = PRICES[reason.to][currency];
    const text =
      reason.kind === "credits"
        ? th.upCredits.replace("{limit}", String(reason.limit)).replace("{plan}", name).replace("{next}", String(reason.nextLimit))
        : reason.kind === "enquiries"
          ? reason.n === 1
            ? th.upEnquiry
            : th.upEnquiries.replace("{n}", String(reason.n))
          : reason.kind === "visits"
            ? th.upVisits.replace("{n}", String(reason.n))
            : reason.kind === "bookings"
              ? th.upBookings.replace("{n}", String(reason.n))
              : th.upDomain.replace("{address}", reason.address);
    upgrade = {
      title: th.upTitle.replace("{plan}", name),
      text,
      price: b.plan.perMonth.replace("{price}", money.format(monthly)),
      yearly: { text: th.upPrice.replace("{price}", money.format(yearly)), href: choosePath(site.id, { plan: reason.to, interval: "yearly" }) },
      note: currency === "AED" ? th.upAedNote.replace("{usd}", `US$${aedInUsd(monthly)}`) : null,
      href: choosePath(site.id, { plan: reason.to, interval: "monthly" }),
      action: th.upAction.replace("{plan}", name),
    };
  }

  const name = site.content.label || place?.name || b.dashboard.untitled;

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
        <BusinessHome
          t={b.home}
          tour={b.tour}
          te={b.enquiries}
          siteId={site.id}
          name={name}
          businessPhone={place?.phone ?? null}
          planName={site.plan.name}
          live={live ? { url: siteAddress(site.slug!), label: siteAddressLabel(site.slug!) } : null}
          // Website visits are a paid feature; directory page views show on every plan.
          week={live && site.plan.stats ? week : null}
          unread={unread.get(site.id) ?? 0}
          enquiries={enquiries.map((e) => ({ id: e.id, name: e.name, contact: e.contact, message: e.message, read: e.read, at: e.createdAt.toISOString() }))}
          found={
            <Suspense fallback={<div className="bh-card st-skel-card" aria-hidden />}>
              <FoundCard t={b.home} siteId={site.id} name={name} google={googleState()} />
            </Suspense>
          }
          directory={directory}
          bookings={bookings}
          seo={seo}
          upgrade={upgrade}
          whatsapp={site.plan.whatsappButton && site.content.code && !site.content.contact.whatsapp.trim() ? { title: b.plan.features.whatsapp, value: b.manual.whatsappOff, note: b.manual.whatsappOffNote, action: b.manual.whatsappAddButton } : null}
          countLabel={count}
          formatTime={(iso) => ago(iso, locale)}
        />
      </BusinessFrame>
    </>
  );
}
