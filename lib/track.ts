/**
 * Funnel events for Google Tag Manager. Each call pushes `{ event, ...params }`
 * to `window.dataLayer`; the ad pixels (Meta, Google Ads) are set up inside
 * GTM against these event names, not in code.
 *
 * Events: business_search, sign_up, site_built, site_published, begin_checkout,
 * purchase, and credits_purchase for a credit pack and domain_purchase for a
 * domain name (kept apart from plan purchases, so ad conversions for paid
 * plans do not count them).
 * Only our own pages load GTM, never published customer sites.
 */
import posthog from "posthog-js";

export type TrackEvent = "business_search" | "sign_up" | "site_built" | "site_published" | "begin_checkout" | "purchase" | "credits_purchase" | "domain_purchase";

type Layer = { dataLayer?: Record<string, unknown>[] };

export function track(event: TrackEvent, params: Record<string, string | number | undefined> = {}): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as Layer;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event, ...params });
  // The same funnel events go to PostHog, attributed to whoever is identified.
  if (posthog.__loaded) posthog.capture(event, params);
}

/** Like `track`, but only once per browser for the given key (e.g. a site id). */
export function trackOnce(event: TrackEvent, key: string, params: Record<string, string | number | undefined> = {}): void {
  if (typeof window === "undefined") return;
  const flag = `sg_tracked_${event}_${key}`;
  try {
    if (localStorage.getItem(flag)) return;
    localStorage.setItem(flag, "1");
  } catch {
    // Storage blocked: still send the event.
  }
  track(event, params);
}

/**
 * A product event for PostHog only (not sent to Tag Manager), for steps of
 * the journey that are not ad conversions. Does nothing until PostHog has
 * started, so it respects the cookie choice like every other event.
 */
export function capture(event: string, params: Record<string, string | number | boolean | null | undefined> = {}): void {
  if (typeof window === "undefined") return;
  if (posthog.__loaded) posthog.capture(event, params);
}
