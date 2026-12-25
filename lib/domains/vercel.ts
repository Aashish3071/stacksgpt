import "server-only";
import { alertError } from "@/lib/monitoring/alert";
import { twinDomain } from "./names";

/**
 * Connects owners' domains to this Vercel project, which then issues and
 * renews HTTPS certificates by itself. Needs VERCEL_API_TOKEN and
 * VERCEL_PROJECT_ID (and VERCEL_TEAM_ID for a team project).
 */

const API = "https://api.vercel.com";

function config() {
  const token = process.env.VERCEL_API_TOKEN?.trim();
  const project = process.env.VERCEL_PROJECT_ID?.trim();
  const team = process.env.VERCEL_TEAM_ID?.trim();
  return token && project ? { token, project, team } : null;
}

export const domainsEnabled = () => Boolean(config());

async function call(path: string, init: RequestInit = {}): Promise<{ status: number; body: Record<string, unknown> }> {
  const c = config();
  if (!c) throw new Error("Custom domains are not configured");
  const url = new URL(`${API}${path.replace("{project}", encodeURIComponent(c.project))}`);
  if (c.team) url.searchParams.set("teamId", c.team);
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20_000),
    ...init,
    headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json", ...init.headers },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, body };
}

export type Verification = { type: string; domain: string; value: string };

export type DomainStatus = {
  /** Vercel accepts that the domain belongs to this project. */
  verified: boolean;
  /** DNS points at Vercel, so the site (and HTTPS) can be served. */
  configured: boolean;
  /** TXT records Vercel asks for when the domain is used elsewhere. */
  verification: Verification[];
};

export type AddResult = { ok: true } | { ok: false; message: string };

/** Adds a domain to the project; with `redirectTo`, one that only forwards to that domain. */
export async function addDomain(domain: string, redirectTo?: string): Promise<AddResult> {
  const { status, body } = await call(`/v10/projects/{project}/domains`, {
    method: "POST",
    body: JSON.stringify({ name: domain, ...(redirectTo ? { redirect: redirectTo, redirectStatusCode: 308 } : {}) }),
  });
  if (status < 300) return { ok: true };
  const code = (body.error as { code?: string } | undefined)?.code;
  // Already on this project (a retry): fine.
  if (code === "domain_already_in_use" || code === "domain_already_exists") {
    const existing = await call(`/v9/projects/{project}/domains/${encodeURIComponent(domain)}`);
    if (existing.status < 300) {
      // Left over from before: make it serve or forward as asked now.
      if ((existing.body.redirect ?? null) !== (redirectTo ?? null)) {
        await call(`/v9/projects/{project}/domains/${encodeURIComponent(domain)}`, {
          method: "PATCH",
          body: JSON.stringify({ redirect: redirectTo ?? null, redirectStatusCode: redirectTo ? 308 : null }),
        });
      }
      return { ok: true };
    }
    return { ok: false, message: "That domain is already connected to another website. Remove it there first." };
  }
  if (code === "invalid_domain" || status === 400) return { ok: false, message: "That domain cannot be used. Please check how it is spelt." };
  console.error("Vercel add domain failed", status, code);
  await alertError("domains", `Vercel answered ${status}${code ? ` (${code})` : ""}`, `Adding ${domain}`);
  return { ok: false, message: "We could not connect that domain right now. Please try again in a few minutes." };
}

/**
 * Where a domain stands, or null when it is not on the project. Throws when
 * Vercel does not give an answer (an outage, a rate limit, an expired token),
 * so that is never mistaken for a domain that stopped working.
 */
export async function domainStatus(domain: string): Promise<DomainStatus | null> {
  const d = encodeURIComponent(domain);
  const project = await call(`/v9/projects/{project}/domains/${d}`);
  if (project.status === 404) return null;
  if (project.status >= 300) throw new Error(`Vercel answered ${project.status} for a domain`);
  let verified = project.body.verified === true;
  if (!verified) {
    const check = await call(`/v9/projects/{project}/domains/${d}/verify`, { method: "POST" });
    verified = check.body.verified === true;
  }
  const config = await call(`/v6/domains/${d}/config`);
  if (config.status >= 300) throw new Error(`Vercel answered ${config.status} for a domain's DNS`);
  return {
    verified,
    configured: config.body.misconfigured === false,
    verification: ((project.body.verification as Verification[] | undefined) ?? []).map(({ type, domain, value }) => ({ type, domain, value })),
  };
}

/** Takes a domain off the project, after its twin that forwards to it. */
export async function removeDomain(domain: string): Promise<void> {
  if (!config()) return;
  for (const d of [twinDomain(domain), domain]) {
    if (!d) continue;
    const { status } = await call(`/v9/projects/{project}/domains/${encodeURIComponent(d)}`, { method: "DELETE" });
    if (status >= 300 && status !== 404) console.error("Vercel remove domain failed", status);
  }
}
