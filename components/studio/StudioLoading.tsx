"use client";

import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BusinessNav, lastNavItems, type NavItem } from "./BusinessNav";
import { useI18n } from "./I18n";

/** Grey shapes where a page's heading and cards will be. */
export function PageSkeleton() {
  return (
    <main className="st-page st-skel" aria-busy="true">
      <span className="st-skel-bar is-title" />
      <span className="st-skel-bar is-lead" />
      <div className="st-skel-cards">
        <span className="st-skel-card" />
        <span className="st-skel-card" />
        <span className="st-skel-card" />
      </div>
    </main>
  );
}

/** The editor's frame: top bar, chat column and preview. */
function EditorSkeleton() {
  return (
    <div className="ed" aria-busy="true">
      <div className="ed-top" />
      <div />
      <div className="ed-main">
        <div className="ed-panel st-skel st-skel-chat">
          <span className="st-skel-bar is-title" />
          <span className="st-skel-bar" />
          <span className="st-skel-bar is-lead" />
        </div>
        <div className="ed-preview st-skel">
          <span className="st-skel-card is-tall" />
        </div>
      </div>
    </div>
  );
}

/**
 * Shown the moment an owner opens any page of a business, until the server
 * answers. The business menu stays in place with the new page already
 * selected, so another entry can be picked without waiting.
 */
export function SiteLoading({ header }: { header: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = (usePathname() ?? "").replace(/^\/studio(?=\/)/, "").replace(/\/$/, "");
  const { t: all } = useI18n();
  const base = `/studio/sites/${id}`;
  if (path === `/sites/${id}`) return <EditorSkeleton />;
  if (path === `/sites/${id}/preview`) return <PageSkeleton />;
  const t = all.home;
  const items: NavItem[] = lastNavItems(`${base}/home`) ?? [
    { href: `${base}/home`, icon: "layout", label: t.navHome },
    { href: base, icon: "sparkle", label: t.navWebsite },
    { href: `${base}/enquiries`, icon: "mail", label: t.navEnquiries },
    { href: `${base}/bookings`, icon: "calendar", label: t.navBookings },
    { href: `${base}/seo`, icon: "search", label: t.navSeo },
    { href: `${base}/directory`, icon: "pin", label: t.menuDirectory },
    { href: `${base}/domain`, icon: "link", label: t.menuDomain },
    { href: `${base}/stats`, icon: "eye", label: t.menuStats },
    { href: `${base}/languages`, icon: "globe", label: t.menuLanguages },
    { href: `${base}/plan`, icon: "sliders", label: t.menuPlan },
  ];
  return (
    <>
      {header}
      <div className="st-wrap bf">
        <BusinessNav items={items} label={t.menuLabel} back={{ href: "/studio?list=1", label: t.allWebsites }} />
        <div className="bf-main">
          <PageSkeleton />
        </div>
      </div>
    </>
  );
}
