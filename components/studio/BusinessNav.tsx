"use client";

import Link from "@/components/studio/StudioLink";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";

export type NavItem = { href: string; icon: IconName; label: string; badge?: number; attention?: boolean };

// The menu last shown for each business, so the loading screen between two of
// its pages keeps the same entries and badges (see StudioLoading).
const lastItems = new Map<string, NavItem[]>();
export const lastNavItems = (base: string) => lastItems.get(base);

/**
 * The one menu for everything about a business: home, website, enquiries,
 * directory, domain, stats, plan. A column on computers, a row of tabs that
 * scrolls sideways on phones.
 */
export function BusinessNav({ items, label, back }: { items: NavItem[]; label: string; back: { href: string; label: string } }) {
  // The app host serves the Studio without its /studio prefix (middleware), so compare without it.
  const home = items[0].href;
  useEffect(() => {
    lastItems.set(home, items);
  }, [home, items]);
  const bare = (p: string) => p.replace(/^\/studio(?=\/)/, "");
  const path = bare(usePathname() ?? "");
  return (
    <nav className="bf-nav" aria-label={label}>
      <Link href={back.href} className="bf-back">
        <Icon name="arrowLeft" size={15} />
        {back.label}
      </Link>
      <ul data-tour="menu">
        {items.map((item) => {
          const on = path === bare(item.href);
          return (
            <li key={item.href}>
              <Link href={item.href} aria-current={on ? "page" : undefined} className={item.attention ? "is-attention" : undefined}>
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
                {item.badge ? <b className="bf-badge">{item.badge}</b> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
