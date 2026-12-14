"use server";

import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { candidateDomains, searchDomains } from "@/lib/domains/search";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { reserveServiceCall } from "@/lib/usage";
import { dnsRecordsFor, normalizeDomain, type DnsRecord } from "@/lib/domains/names";
import { addDomain, domainsEnabled, domainStatus, removeDomain, type Verification } from "@/lib/domains/vercel";
import { aiFake, env } from "@/lib/env";
import { domainTaken, getOwnedSite, markDomainVerified, setCustomDomain } from "@/lib/sites/store";

export type DomainView = {
  domain: string;
  records: DnsRecord[];
  verification: Verification[];
  /** DNS points at us and the domain is ours: the site is served there. */
  live: boolean;
  configured: boolean;
  checkedAt: string;
};

export type DomainResult = { ok: true; view: DomainView | null } | { ok: false; message: string };

/**
 * Without Vercel settings, development pretends every domain works at once,
 * so the flow can be tried locally (with a Host header). Production says
 * the feature is not available.
 */
const simulate = () => !domainsEnabled() && !env.isProduction;

async function describe(userId: string, siteId: string, domain: string): Promise<DomainView> {
  const status = simulate() ? { verified: true, configured: true, verification: [] } : await domainStatus(domain);
  const live = Boolean(status?.verified && status.configured);
  await markDomainVerified(userId, siteId, live);
  return {
    domain,
    records: dnsRecordsFor(domain),
    verification: status?.verification ?? [],
    live,
    configured: Boolean(status?.configured),
    checkedAt: new Date().toISOString(),
  };
}

export async function connectDomainAction(siteId: string, input: string): Promise<DomainResult> {
  const user = await requireUser();
  if (!domainsEnabled() && !simulate()) return { ok: false, message: "Own domains are not available yet." };
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if (!site.plan.customDomain) return { ok: false, message: "Your own domain comes with the Starter and Pro plans." };

  const parsed = normalizeDomain(String(input ?? ""));
  if (!parsed.ok) return parsed;
  const { domain } = parsed;
  if (await domainTaken(domain, siteId)) return { ok: false, message: "That domain is already connected to another website." };

  if (!simulate()) {
    const added = await addDomain(domain);
    if (!added.ok) return added;
    if (site.customDomain && site.customDomain !== domain) await removeDomain(site.customDomain);
  }
  await setCustomDomain(user.id, siteId, domain);
  await captureStudio("custom_domain_connected", user, { site_id: siteId, plan: site.plan.id });
  const view = await describe(user.id, siteId, domain);
  return { ok: true, view };
}

export async function checkDomainAction(siteId: string): Promise<DomainResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if (!site.customDomain) return { ok: true, view: null };
  try {
    return { ok: true, view: await describe(user.id, siteId, site.customDomain) };
  } catch (error) {
    console.error("Domain check failed", error);
    return { ok: false, message: "We could not check your domain right now. Please try again in a few minutes." };
  }
}

export async function removeDomainAction(siteId: string): Promise<DomainResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if (site.customDomain) {
    if (!simulate()) await removeDomain(site.customDomain);
    await setCustomDomain(user.id, siteId, null);
  }
  return { ok: true, view: null };
}

export type NameOffer = { domain: string; price?: number; renewalPrice?: number; premium: boolean };
export type NameSearchResult = { ok: true; offers: NameOffer[]; taken: number } | { ok: false; message: "notFound" | "invalid" | "busy" | "failed" };

/** Free names that fit the business, with prices. Nothing is bought here. */
export async function searchNamesAction(siteId: string, query: string): Promise<NameSearchResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  const q = String(query ?? "").trim().slice(0, 80);
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  const business = { name: place?.name ?? site.content.label, city: place?.city };
  const candidates = candidateDomains(q || business.name || "", business, place?.country);
  if (!candidates.length) return { ok: false, message: "invalid" };
  if (!(await reserveServiceCall("domain_search"))) return { ok: false, message: "busy" };
  // Development with AI_FAKE=1 has no network: every second name is "free".
  const found = aiFake ? candidates.map((domain, i) => ({ domain, available: i % 2 === 0, price: 11.99, renewalPrice: 14.99, premium: false })) : await searchDomains(candidates);
  if (!found) return { ok: false, message: "failed" };
  const offers = found.filter((r) => r.available).map((r) => ({ domain: r.domain, price: r.price, renewalPrice: r.renewalPrice, premium: Boolean(r.premium) }));
  await captureStudio("domain_search", user, { site_id: site.id, typed_query: Boolean(q), offers: offers.length });
  return { ok: true, offers, taken: found.length - offers.length };
}
