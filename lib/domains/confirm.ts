import "server-only";
import { markDomainVerified, pendingDomainSite } from "@/lib/sites/store";
import { domainsEnabled, domainStatus } from "./vercel";

/** How long to wait before asking Vercel about the same domain again. */
const RETRY_MS = 60_000;
const asked = new Map<string, number>();

/**
 * Called when someone opens an own domain that is not switched on yet. DNS
 * can take hours to change, and owners do not sit on the domain page until
 * it has, so the first visit that reaches us checks with Vercel and switches
 * the domain on. Returns whether it is on now.
 */
export async function confirmOnVisit(domain: string, now = Date.now()): Promise<boolean> {
  if (!domainsEnabled()) return false;
  if (now - (asked.get(domain) ?? -Infinity) < RETRY_MS) return false;
  const site = await pendingDomainSite(domain);
  if (!site) return false;
  if (asked.size > 500) asked.clear();
  asked.set(domain, now);
  try {
    const status = await domainStatus(domain);
    if (!status?.verified || !status.configured) return false;
    await markDomainVerified(site.userId, site.id, true);
    return true;
  } catch (error) {
    console.error("Domain check on a visit failed", error);
    return false;
  }
}
