"use server";

import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { domainSalesFor, gatewayFor } from "@/lib/billing/config";
import { rupeePrices } from "@/lib/domains/price";
import { moveOutCode } from "@/lib/domains/orders";
import { dollarRate } from "@/lib/domains/registrar";
import { getBuilder } from "@/lib/i18n/builder/server";
import { captureStudio } from "@/lib/posthog-server";
import { askedDomain, candidateDomains, searchDomains, type DomainOffer } from "@/lib/domains/search";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { reserveServiceCall } from "@/lib/usage";
import { dnsRecordsFor, normalizeDomain, recordName, twinDomain, type DnsRecord } from "@/lib/domains/names";
import { addDomain, domainsEnabled, domainStatus, removeDomain, type Verification } from "@/lib/domains/vercel";
import { aiFake, env } from "@/lib/env";
import { domainTaken, getOwnedSite, markDomainVerified, setCustomDomain, type SiteRecord } from "@/lib/sites/store";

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
  if (!site.plan.customDomain) return { ok: false, message: "Your own domain comes with Pro, and with Starter when you pay yearly." };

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

/** `rupees`: what the name costs when bought from us; missing when we do not sell it to this visitor. */
export type NameOffer = Omit<DomainOffer, "state"> & { rupees?: { first: number; renewal: number } };
/** `asked`: the very name the owner typed, whatever its state. `offers` are all free. */
export type NameSearchResult = { ok: true; asked: DomainOffer | null; offers: NameOffer[]; taken: number } | { ok: false; message: "notFound" | "invalid" | "busy" | "failed" };

/** Whether this visitor can buy names from us: India only, where payments are in rupees. */
async function sellsHere(email: string): Promise<boolean> {
  const { locale } = await getBuilder();
  return domainSalesFor(email) && gatewayFor((await headers()).get("x-vercel-ip-country"), locale, email).gateway === "razorpay";
}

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
  const found: DomainOffer[] | null = aiFake
    ? candidates.map((domain, i) => ({ domain, state: i % 2 === 0 ? "free" : "taken", price: 11.99, renewalPrice: 14.99, years: 1, premium: false }))
    : await searchDomains(candidates);
  if (!found) return { ok: false, message: "failed" };
  const askedName = askedDomain(q, place?.country);
  const asked = found.find((o) => o.domain === askedName) ?? null;
  const rate = (await sellsHere(user.email)) ? await dollarRate() : null;
  const offers = found
    .filter((o) => o.state === "free")
    .map((o) => ({ domain: o.domain, price: o.price, renewalPrice: o.renewalPrice, years: o.years, premium: o.premium, rupees: (rate && rupeePrices(o, rate)) || undefined }));
  await captureStudio("domain_search", user, { site_id: site.id, typed_query: Boolean(q), offers: offers.length, asked: asked?.state ?? null });
  return { ok: true, asked, offers, taken: found.filter((o) => o.state === "taken" && o !== asked).length };
}

/** The code to move a name bought from us to another provider. */
export async function moveDomainAction(domain: string): Promise<{ code: string } | "wait" | null> {
  const user = await requireUser();
  return moveOutCode(user.id, String(domain).toLowerCase());
}
