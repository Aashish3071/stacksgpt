"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getPlace, PlacesUnavailableError, searchPlaces } from "@/lib/places/client";
import { fetchPage, parseWebsiteUrl } from "@/lib/sites/website";
import { analyseHtml, analyseListing, type CheckResult } from "@/lib/growth/analyse";

export type CheckState =
  | { ok: false; error: "needInput" | "badWebsite" | "tooMany" | "unavailable" }
  | {
      ok: true;
      listing: { name: string; address: string } | null;
      url: string | null;
      google: CheckResult[] | null;
      site: CheckResult[];
    }
  | null;

/** Checks per visitor per hour, per server instance. The daily service caps in lib/usage.ts are the real backstop. */
const PER_HOUR = 8;
const recent = new Map<string, number[]>();

function allowed(ip: string): boolean {
  const key = createHash("sha256").update(ip).digest("hex").slice(0, 16);
  const now = Date.now();
  const times = (recent.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (times.length >= PER_HOUR) return false;
  times.push(now);
  recent.set(key, times);
  if (recent.size > 5000) recent.clear();
  return true;
}

/**
 * The free local SEO check: finds the business on Google Maps, then reads
 * its home page. Nothing is stored; listing details are shown once and dropped.
 */
export async function runLocalSeoCheck(_prev: CheckState, form: FormData): Promise<CheckState> {
  if (String(form.get("company") ?? "")) return null; // bots fill in the hidden field
  const name = String(form.get("name") ?? "").trim().slice(0, 120);
  const city = String(form.get("city") ?? "").trim().slice(0, 80);
  const websiteInput = String(form.get("website") ?? "").trim().slice(0, 300);
  if (!name && !websiteInput) return { ok: false, error: "needInput" };
  const typed = websiteInput ? parseWebsiteUrl(websiteInput) : null;
  if (websiteInput && !typed) return { ok: false, error: "badWebsite" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!allowed(ip)) return { ok: false, error: "tooMany" };

  let listing: { name: string; address: string } | null = null;
  let google: CheckResult[] | null = null;
  let listingWebsite: string | undefined;
  if (name) {
    try {
      const [first] = await searchPlaces(city ? `${name}, ${city}` : name);
      const place = first ? await getPlace(first.id) : null;
      google = analyseListing(
        place
          ? {
              website: place.website,
              hasHours: Boolean(place.hours?.lines.length),
              photos: place.photos.length,
              reviews: place.ratingCount ?? 0,
              hasPhone: Boolean(place.phone || place.internationalPhone),
            }
          : null,
      );
      if (place) {
        listing = { name: place.name, address: place.address };
        listingWebsite = place.website;
      }
    } catch (error) {
      if (!(error instanceof PlacesUnavailableError)) console.error("Local SEO check: listing", error);
      if (!typed) return { ok: false, error: "unavailable" };
    }
  }

  const start = typed ?? (listingWebsite ? parseWebsiteUrl(listingWebsite) : null);
  let site: CheckResult[] = [];
  if (start) {
    const page = await fetchPage(start).catch(() => null);
    site = page ? analyseHtml(page.html, page.url, city || undefined) : [{ id: "siteReachable", ok: false }];
  }
  return { ok: true, listing, url: start ? start.href : null, google, site };
}
