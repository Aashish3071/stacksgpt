"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { dnsRecordsFor, normalizeDomain, type DnsRecord } from "@/lib/domains/names";
import { addDomain, domainsEnabled, domainStatus, removeDomain, type Verification } from "@/lib/domains/vercel";
import { env } from "@/lib/env";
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
  const view = await describe(user.id, siteId, domain);
  revalidatePath(`/studio/sites/${siteId}/domain`);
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
  revalidatePath(`/studio/sites/${siteId}/domain`);
  return { ok: true, view: null };
}
