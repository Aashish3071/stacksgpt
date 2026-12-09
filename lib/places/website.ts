import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";

/**
 * "Import from my website": reads an owner's current website just far
 * enough to find their business on Google Maps (its name and town).
 *
 * The page is fetched with strict limits because the URL comes from a
 * visitor: http(s) on the default ports only, every address the host
 * resolves to must be public (checked inside the socket's own DNS lookup,
 * so a second lookup cannot swap in a private address), at most 3
 * redirects, 5 seconds and 512 KB. Nothing from the page is stored.
 */

const TIMEOUT_MS = 5000;
const MAX_BYTES = 512 * 1024;
const MAX_REDIRECTS = 3;

/** True for loopback, private, link-local, CGNAT, multicast and other non-public ranges. */
export function isPrivateAddress(address: string): boolean {
  const v = isIP(address);
  if (v === 4) {
    const [a, b] = address.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (v === 6) {
    const s = address.toLowerCase();
    const mapped = s.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return s === "::" || s === "::1" || /^f[cd]/.test(s) || /^fe[89ab]/.test(s) || /^ff/.test(s) || s.startsWith("64:ff9b:");
  }
  return true;
}

/** Accepts only plain public web addresses. */
export function websiteUrl(input: string): URL | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
  if (url.port && url.port !== "80" && url.port !== "443") return null;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") return null;
  if (isIP(host) && isPrivateAddress(host)) return null;
  return url;
}

function safeLookup(
  hostname: string,
  options: object,
  callback: (err: NodeJS.ErrnoException | null, address: string | LookupAddress[], family?: number) => void,
) {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "");
    const list = addresses as LookupAddress[];
    if (!list.length || list.some((a) => isPrivateAddress(a.address))) {
      return callback(Object.assign(new Error("Blocked address"), { code: "EBLOCKED" }), "");
    }
    if ((options as { all?: boolean }).all) return callback(null, list);
    callback(null, list[0].address, list[0].family);
  });
}

type Page = { status: number; location?: string; html: string };

function get(url: URL): Promise<Page> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "http:" ? http : https;
    const req = mod.request(
      url,
      {
        method: "GET",
        lookup: safeLookup as never,
        timeout: TIMEOUT_MS,
        headers: { "user-agent": "Mozilla/5.0 (compatible; StacksGPT website import)", accept: "text/html" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : undefined;
        if (status >= 300 && status < 400) {
          res.resume();
          return resolve({ status, location, html: "" });
        }
        if (!/html/i.test(String(res.headers["content-type"] ?? "text/html"))) {
          res.resume();
          return resolve({ status, html: "" });
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            chunks.push(chunk.subarray(0, chunk.length - (size - MAX_BYTES)));
            res.destroy();
            return resolve({ status, html: Buffer.concat(chunks).toString("utf8") });
          }
          chunks.push(chunk);
        });
        res.on("end", () => resolve({ status, html: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", reject);
      },
    );
    req.on("timeout", () => req.destroy(new Error("Timed out")));
    req.on("error", reject);
    req.end();
  });
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/g, "’")
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function tidy(text: string | undefined | null): string {
  return decodeEntities(String(text ?? "")).replace(/\s+/g, " ").trim().slice(0, 120);
}

const BUSINESS_TYPES = /LocalBusiness|Organization|Store|Restaurant|Dentist|Physician|Clinic|Salon|Attorney|Legal|Accounting|Agent|Contractor|Plumber|Electrician|Service|Hotel|Cafe|Bakery|Gym|Club|School|Studio|Shop|Practice|Office/i;

type Found = { name?: string; town?: string };

function fromJsonLd(html: string): Found {
  const blocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  const found: Found = {};
  const visit = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    const obj = node as Record<string, unknown>;
    if (Array.isArray(obj["@graph"])) (obj["@graph"] as unknown[]).forEach(visit);
    const type = ([] as unknown[]).concat(obj["@type"] ?? []).join(" ");
    if (BUSINESS_TYPES.test(type) && typeof obj.name === "string") {
      const address = obj.address as Record<string, unknown> | string | undefined;
      const town = typeof address === "object" && address ? tidy(address.addressLocality as string) : "";
      // Prefer a business with an address over a bare organisation.
      if (!found.name || (town && !found.town)) {
        found.name = tidy(obj.name);
        if (town) found.town = town;
      }
    }
  };
  for (const block of blocks) {
    const json = block.replace(/^<script[^>]*>|<\/script>$/gi, "");
    try {
      visit(JSON.parse(json));
    } catch {
      /* ignore broken JSON-LD */
    }
  }
  return found;
}

function meta(html: string, key: string): string {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tidy(tag?.match(/content=["']([^"']*)["']/i)?.[1]);
}

/** Pure: the best guess at "Business name, Town" from a page's HTML. */
export function identityFromHtml(html: string): Found {
  const ld = fromJsonLd(html);
  if (ld.name) return ld;
  const site = meta(html, "og:site_name");
  if (site) return { name: site };
  const title = tidy(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  // "Home | Bright Smile Dental" or "Bright Smile Dental – Dentist in Riverside"
  const parts = title.split(/\s+[|–—\-·:]\s+/).map((p) => p.trim()).filter(Boolean);
  const name = parts.find((p) => !/^(home|welcome|homepage|startseite|accueil|inicio|start)$/i.test(p));
  return name ? { name } : {};
}

/** A Places search for the business behind a website, or null if the site gave nothing to go on. */
export async function queryFromWebsite(input: string): Promise<string | null> {
  let url = websiteUrl(input);
  if (!url) return null;
  const fallback = url.hostname.replace(/^www\./, "");
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const page = await get(url);
      if (page.location) {
        const next = websiteUrl(new URL(page.location, url).href);
        if (!next) return fallback;
        url = next;
        continue;
      }
      const { name, town } = identityFromHtml(page.html);
      if (!name) return fallback;
      return town && !name.toLowerCase().includes(town.toLowerCase()) ? `${name}, ${town}` : name;
    }
  } catch {
    /* unreachable site: fall back to its address */
  }
  return fallback;
}
