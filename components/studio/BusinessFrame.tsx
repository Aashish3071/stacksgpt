import type { ReactNode } from "react";
import { getBuilder } from "@/lib/i18n/builder/server";
import { listingVerificationRequired } from "@/lib/env";
import { isListingVerified } from "@/lib/ownership/server";
import { unreadCounts } from "@/lib/sites/enquiries";
import type { SiteRecord } from "@/lib/sites/store";
import { BusinessNav, type NavItem } from "./BusinessNav";

/**
 * Wraps every page about one business (home, enquiries, directory, domain,
 * stats, plan…) in the same side menu, so they read as one product rather
 * than separate screens with their own back links.
 */
export async function BusinessFrame({ site, userId, children }: { site: SiteRecord; userId: string; children: ReactNode }) {
  const base = `/studio/sites/${site.id}`;
  const own = site.placeId.startsWith("own_");
  const [{ b }, unread, verified] = await Promise.all([
    getBuilder(),
    unreadCounts([site.id]).catch(() => new Map<string, number>()),
    // Confirming the listing only matters before the first publish of a Google business.
    own || site.published || !listingVerificationRequired ? Promise.resolve(true) : isListingVerified(userId, site.placeId).catch(() => true),
  ]);
  const t = b.home;
  const items: NavItem[] = [
    { href: `${base}/home`, icon: "layout", label: t.navHome },
    { href: base, icon: "sparkle", label: t.navWebsite },
    { href: `${base}/enquiries`, icon: "mail", label: t.navEnquiries, badge: unread.get(site.id) ?? 0 },
    { href: `${base}/bookings`, icon: "calendar", label: t.navBookings },
    { href: `${base}/seo`, icon: "search", label: t.navSeo },
    { href: `${base}/directory`, icon: "pin", label: t.menuDirectory },
    { href: `${base}/domain`, icon: "link", label: t.menuDomain },
    { href: `${base}/stats`, icon: "eye", label: t.menuStats },
    { href: `${base}/languages`, icon: "globe", label: t.menuLanguages },
    ...(own ? [{ href: `${base}/details`, icon: "pencil" as const, label: t.navDetails }] : []),
    ...(verified ? [] : [{ href: `${base}/verify`, icon: "check" as const, label: t.navVerify, attention: true }]),
    { href: `${base}/plan`, icon: "sliders", label: t.menuPlan },
  ];
  return (
    <div className="st-wrap bf">
      <BusinessNav items={items} label={t.menuLabel} back={{ href: "/studio?list=1", label: t.allWebsites }} />
      <div className="bf-main">
        {site.suspended && (
          <p className="enq-note bf-suspended" role="status">
            {b.errors.suspended}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
