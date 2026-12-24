"use server";

import { requireUser } from "@/lib/auth";
import { captureStudio } from "@/lib/posthog-server";
import { candidateDomains, searchDomains } from "@/lib/domains/search";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { reserveServiceCall } from "@/lib/usage";
import { dnsRecordsFor, normalizeDomain, recordName, twinDomain, type DnsRecord } from "@/lib/domains/names";
import { addDomain, domainsEnabled, domainStatus, removeDomain, type Verification } from "@/lib/domains/vercel";
import { aiFake, env } from "@/lib/env";
import { freeDomainOffer } from "@/lib/plans";
import { sendSupportRequest } from "@/lib/support";
import { siteAddress } from "@/lib/sites/address";
import { claimFreeDomain, domainTaken, getOwnedSite, releaseFreeDomain, markDomainVerified, setCustomDomain, type SiteRecord } from "@/lib/sites/store";

export type DomainView = {
  domain: string;
  records: DnsRecord[];
  verification: Verification[];
  /** DNS points at us and the domain is ours: the site is served there. */
  live: boolean;
  configured: boolean;
  checkedAt: string;
};

/** `notice`: the view is what we last knew, because Vercel could not be asked. */
export type DomainResult = { ok: true; view: DomainView | null; notice?: string } | { ok: false; message: string };

/**
 * Without Vercel settings, development pretends every domain works at once,
 * so the flow can be tried locally (with a Host header). Production says
 * the feature is not available.
 */
const simulate = () => !domainsEnabled() && !env.isProduction;

const NOT_CHECKED = "We could not check your domain right now. Please try again in a few minutes.";

/** The domain and its www (or bare) twin, which forwards to it. */
const withTwin = (domain: string) => [domain, twinDomain(domain)].filter((d): d is string => Boolean(d));

/** Asks Vercel how the domain is doing. No answer changes nothing: a live site stays live. */
async function describe(userId: string, site: Pick<SiteRecord, "id" | "customDomainVerified">, domain: string): Promise<DomainResult> {
  const view = (live: boolean, configured: boolean, verification: Verification[]): DomainView => ({
    domain,
    records: withTwin(domain).flatMap(dnsRecordsFor),
    verification: verification.map((v) => ({ ...v, domain: recordName(v.domain) })),
    live,
    configured,
    checkedAt: new Date().toISOString(),
  });
  try {
    const status = simulate() ? { verified: true, configured: true, verification: [] } : await domainStatus(domain);
    const live = Boolean(status?.verified && status.configured);
    await markDomainVerified(userId, site.id, live);
    return { ok: true, view: view(live, Boolean(status?.configured), status?.verification ?? []) };
  } catch (error) {
    console.error("Domain check failed", error);
    return { ok: true, view: view(site.customDomainVerified, site.customDomainVerified, []), notice: NOT_CHECKED };
  }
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
  if (await domainTaken(withTwin(domain), siteId)) return { ok: false, message: "That domain is already connected to another website." };

  if (!simulate()) {
    try {
      if (site.customDomain && site.customDomain !== domain) {
        await removeDomain(site.customDomain);
        await setCustomDomain(user.id, siteId, null);
      }
      const added = await addDomain(domain);
      if (!added.ok) return added;
      // Best effort: the website works without its twin.
      const twin = twinDomain(domain);
      if (twin) await addDomain(twin, domain).catch((error) => console.error("Adding the twin domain failed", error));
    } catch (error) {
      console.error("Connecting a domain failed", error);
      return { ok: false, message: "We could not connect that domain right now. Please try again in a few minutes." };
    }
  }
  await setCustomDomain(user.id, siteId, domain);
  await captureStudio("custom_domain_connected", user, { site_id: siteId, plan: site.plan.id });
  return describe(user.id, { id: siteId, customDomainVerified: false }, domain);
}

export async function checkDomainAction(siteId: string): Promise<DomainResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, siteId);
  if (!site) return { ok: false, message: "This website could not be found." };
  if (!site.customDomain) return { ok: true, view: null };
  return describe(user.id, site, site.customDomain);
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

export type NameOffer = { domain: string; price?: number; renewalPrice?: number; premium: boolean; /** Can be the yearly plan's free name. */ free: boolean };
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
  const offers = found.filter((r) => r.available).map((r) => ({ domain: r.domain, price: r.price, renewalPrice: r.renewalPrice, premium: Boolean(r.premium), free: freeDomainOffer(r) }));
  await captureStudio("domain_search", user, { site_id: site.id, typed_query: Boolean(q), offers: offers.length });
  return { ok: true, offers, taken: found.length - offers.length };
}

export type FreeDomainResult = { ok: true; domain: string } | { ok: false; message: "notFound" | "notYearly" | "already" | "notFree" | "busy" | "failed" };

/**
 * Asks for the yearly plan's free name. The name and its price are looked up
 * again here, so the browser cannot ask for a taken or expensive one. We buy
 * it by hand from the email this sends, and tell the owner when it is ready.
 */
export async function requestFreeDomainAction(siteId: string, input: string): Promise<FreeDomainResult> {
  const user = await requireUser();
  const site = await getOwnedSite(user.id, String(siteId));
  if (!site) return { ok: false, message: "notFound" };
  if (site.plan.id === "free" || site.planInterval !== "yearly") return { ok: false, message: "notYearly" };
  if (site.freeDomain) return { ok: false, message: "already" };
  const parsed = normalizeDomain(String(input ?? ""));
  if (!parsed.ok) return { ok: false, message: "notFree" };
  const { domain } = parsed;
  if (!(await reserveServiceCall("domain_search"))) return { ok: false, message: "busy" };
  const found = aiFake ? [{ domain, available: true, price: 11.99, renewalPrice: 14.99, premium: false }] : await searchDomains([domain]);
  if (!found) return { ok: false, message: "failed" };
  const offer = found.find((o) => o.domain === domain);
  if (!offer || !freeDomainOffer(offer)) return { ok: false, message: "notFree" };

  if (!(await claimFreeDomain(user.id, site.id, domain))) return { ok: false, message: "already" };
  const sent = await sendSupportRequest({
    email: user.email,
    name: user.name,
    planName: site.plan.name,
    priority: true,
    topic: `Free domain to buy: ${domain}`,
    message: `Please buy ${domain} for one year (US$${offer.price}) as the free domain of a yearly ${site.plan.name} plan, connect it to the website below, then reply to tell the owner it is ready.`,
    site: { id: site.id, address: site.published && site.slug ? siteAddress(site.slug) : null, planName: site.plan.name },
    appUrl: env.appUrl,
  }).catch(() => false);
  if (!sent) {
    await releaseFreeDomain(user.id, site.id);
    return { ok: false, message: "failed" };
  }
  await captureStudio("free_domain_requested", user, { site_id: site.id, plan: site.plan.id });
  return { ok: true, domain };
}
