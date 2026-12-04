/**
 * Funnel analytics, aggregated per day and first-touch source.
 * See docs/SITE_BUILDER_SPEC.md section 13.
 */
import prisma from "@/lib/db";

export const FUNNEL_EVENTS = [
  "sites_landing_view",
  "link_submitted",
  "link_resolved",
  "preview_generated",
  "preview_viewed",
  "claim_started",
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

export const SOURCES = ["twitter", "linkedin", "facebook", "instagram", "whatsapp", "site_footer", "google", "referral", "direct"] as const;

export const UTM_COOKIE = "sg_utm";

export function normaliseSource(value: string | null | undefined): string {
  const v = (value ?? "").toLowerCase().trim();
  if (v === "x" || v === "t.co") return "twitter";
  if (v === "fb" || v === "meta") return "facebook";
  if (v === "ig") return "instagram";
  if (v === "wa") return "whatsapp";
  return (SOURCES as readonly string[]).includes(v) ? v : v ? "referral" : "direct";
}

export async function recordEvent(event: FunnelEvent, source?: string | null) {
  const day = new Date().toISOString().slice(0, 10);
  const src = normaliseSource(source);
  try {
    await prisma.builderEvent.upsert({
      where: { day_event_source: { day, event, source: src } },
      create: { day, event, source: src, count: 1 },
      update: { count: { increment: 1 } },
    });
  } catch (e) {
    // Analytics must never break the product flow.
    console.warn("builder event not recorded", event, e instanceof Error ? e.message : e);
  }
}

export function sourceFromCookie(cookieHeader: string | null) {
  const m = cookieHeader?.match(new RegExp(`(?:^|;\\s*)${UTM_COOKIE}=([^;]+)`));
  return m ? normaliseSource(decodeURIComponent(m[1])) : "direct";
}
