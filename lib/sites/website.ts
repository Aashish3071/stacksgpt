import "server-only";
import { lookup } from "node:dns/promises";
import { get as httpGet } from "node:http";
import { get as httpsGet } from "node:https";
import net from "node:net";
import { reserveServiceCall } from "@/lib/usage";

/**
 * Reads the owner's current website (their own words, not Google's) so the
 * AI can use the facts on it: services, prices, team, history. Fetches the
 * home page and up to three pages like "about" or "services", as plain
 * text. Only public web addresses are fetched.
 */

const TIMEOUT_MS = 8000;
const MAX_BYTES = 1_500_000;
export const MAX_WEBSITE_TEXT = 8000;
const EXTRA_PAGES = 3;
const USEFUL_PATH = /(about|service|treatment|team|doctor|staff|price|pricing|fees|menu|our-|who-we|what-we|work|portfolio|project)/i;
// Social and map pages need sign-in or block robots; they give us nothing.
const SKIP_HOSTS = /(^|\.)(google\.[a-z.]+|goo\.gl|facebook\.com|instagram\.com|wa\.me|whatsapp\.com|linkedin\.com|x\.com|twitter\.com|tiktok\.com|youtube\.com|linktr\.ee)$/i;

export type WebsiteText = { url: string; title: string; text: string };

/** False for loopback, private, link-local and other non-public addresses. */
export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 10 || a === 127 || a === 0 || a >= 224) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? isPublicIp(mapped[1]) : /^[23][a-f\d]{3}:/.test(v) && !v.startsWith("2002:") && !v.startsWith("2001:db8:");
  }
  return false;
}

/** A web address we may fetch: http(s), normal port, a public host name. */
export function parseWebsiteUrl(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || (url.port && url.port !== "80" && url.port !== "443")) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") return null;
  if (net.isIP(host.replace(/^\[|\]$/g, ""))) return null;
  if (SKIP_HOSTS.test(host)) return null;
  return url;
}

/** Connect to a checked DNS result while keeping the original Host and TLS name. `onFail` hears why nothing came back. */
export async function downloadPublic(url: URL, maxBytes: number, timeout: number, accept: string, onFail?: (reason: string) => void) {
  if (!parseWebsiteUrl(url.href)) {
    onFail?.("address not allowed");
    return null;
  }
  if (!(await reserveServiceCall("website_fetch"))) {
    onFail?.("daily website_fetch limit reached or counter unavailable");
    return null;
  }
  try {
    const addresses = await lookup(url.hostname, { all: true });
    if (!addresses.length || !addresses.every((a) => isPublicIp(a.address))) {
      onFail?.("not a public address");
      return null;
    }
    const pinned = addresses[0];
    const get = url.protocol === "https:" ? httpsGet : httpGet;
    return await new Promise<{ status: number; location?: string; type: string; body: Buffer } | null>((resolve) => {
      const req = get(url, {
        family: pinned.family,
        agent: false,
        lookup: (_host, _options, callback) => callback(null, pinned.address, pinned.family),
        signal: AbortSignal.timeout(timeout),
        headers: { "user-agent": "Mozilla/5.0 (compatible; StacksGPT site reader)", accept },
      }, async (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        const type = res.headers["content-type"] ?? "";
        const wanted = accept === "text/html" ? ["text/html"] : accept === "xml" ? ["application/xml", "text/xml", "text/plain", "application/xhtml+xml"] : ["image/"];
        if (status !== 200 || !wanted.some((w) => type.startsWith(w))) {
          res.destroy();
          resolve({ status, location, type, body: Buffer.alloc(0) });
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        try {
          for await (const chunk of res) {
            size += chunk.length;
            if (size > maxBytes) {
              res.destroy();
              onFail?.(`larger than ${maxBytes} bytes`);
              return resolve(null);
            }
            chunks.push(chunk);
          }
          resolve({ status, location, type, body: Buffer.concat(chunks, size) });
        } catch (error) {
          onFail?.(failure(error));
          resolve(null);
        }
      });
      req.on("error", (error) => {
        onFail?.(failure(error));
        resolve(null);
      });
    });
  } catch (error) {
    onFail?.(failure(error));
    return null;
  }
}

const failure = (error: unknown) => (error instanceof Error ? `${error.name}: ${error.message}` : "request failed");

/**
 * Whether a public file such as /sitemap.xml exists, fetched with the same
 * checks as page reading: public addresses only, each redirect checked again.
 */
export async function publicFileExists(start: URL): Promise<boolean> {
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    const res = await downloadPublic(url, 3_000_000, 8_000, "xml");
    if (!res) return false;
    if (res.status >= 300 && res.status < 400) {
      const target = res.location ? parseWebsiteUrl(new URL(res.location, url).toString()) : null;
      if (!target) return false;
      url = target;
      continue;
    }
    return res.status === 200 && res.body.length > 0;
  }
  return false;
}

/** Fetches one HTML page, following up to three redirects, each checked again. */
export async function fetchPage(start: URL, options: { timeout?: number; onFail?: (reason: string) => void } = {}): Promise<{ url: URL; html: string } | null> {
  const { timeout = TIMEOUT_MS, onFail } = options;
  let url = start;
  for (let hop = 0; hop < 4; hop++) {
    const res = await downloadPublic(url, MAX_BYTES, timeout, "text/html", onFail);
    if (!res) return null;
    if (res.status >= 300 && res.status < 400) {
      const next = res.location;
      const target = next ? parseWebsiteUrl(new URL(next, url).toString()) : null;
      if (!target) {
        onFail?.(`redirect (${res.status}) to an address that is not allowed`);
        return null;
      }
      url = target;
      continue;
    }
    if (!res.body.length) onFail?.(`answered ${res.status} (${res.type || "no content type"})`);
    return res.body.length ? { url, html: res.body.toString("utf8") } : null;
  }
  onFail?.("too many redirects");
  return null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", copy: "©", pound: "£", euro: "€", reg: "®", trade: "™" };

export function decode(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

/** The page's title, readable text (one line per block) and same-site links. */
export function htmlToText(html: string, base: URL): { title: string; text: string; links: URL[] } {
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const links: URL[] = [];
  for (const m of html.matchAll(/<a\s[^>]*href\s*=\s*["']([^"'#]+)/gi)) {
    try {
      const url = new URL(decode(m[1]), base);
      if (url.hostname === base.hostname && (url.protocol === "https:" || url.protocol === "http:")) links.push(url);
    } catch {
      // Not a web address.
    }
  }
  const body = html
    .replace(/<(script|style|noscript|svg|template|head|iframe)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/section|\/article|\/tr|\/header|\/footer|\/nav|\/ul|\/ol|\/dd|\/dt|\/blockquote)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  const seen = new Set<string>();
  const lines = decode(body)
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    // Drop menus, buttons and cookie notices: very short lines and repeats.
    .filter((l) => l.length >= 3 && !/cookie|privacy policy|all rights reserved/i.test(l) && !seen.has(l) && Boolean(seen.add(l)));
  return { title, text: lines.join("\n"), links };
}

/** The owner's website as text, or null when it cannot be read. */
export async function readWebsite(raw: string): Promise<WebsiteText | null> {
  const start = parseWebsiteUrl(raw);
  if (!start) return null;
  const home = await fetchPage(start).catch(() => null);
  if (!home) return null;
  const first = htmlToText(home.html, home.url);
  const extra = [...new Map(first.links.filter((l) => USEFUL_PATH.test(l.pathname) && l.pathname !== home.url.pathname).map((l) => [l.pathname, l])).values()].slice(0, EXTRA_PAGES);
  const pages = await Promise.all(extra.map((l) => fetchPage(l).catch(() => null)));
  let text = first.text;
  for (const page of pages) {
    if (!page) continue;
    text += `\n\n--- ${page.url.pathname} ---\n${htmlToText(page.html, page.url).text}`;
  }
  text = text.trim().slice(0, MAX_WEBSITE_TEXT);
  return text ? { url: home.url.toString().slice(0, 500), title: first.title.slice(0, 200), text } : null;
}
