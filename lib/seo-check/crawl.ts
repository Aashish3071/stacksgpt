import "server-only";
import { get as httpGet } from "node:http";
import { env } from "@/lib/env";
import { fetchPage, publicFileExists } from "@/lib/sites/website";
import { MAX_PAGES, readPage, type PageFacts, type SiteFacts } from "./core";

/**
 * Reads the live website the way a search engine would: the home page,
 * then the pages it links to (up to MAX_PAGES), and whether it has a
 * sitemap. Only public addresses are fetched (lib/sites/website.ts); in
 * development, *.localhost sites are read directly.
 */

/** Development only: *.localhost does not resolve in Node, so ask 127.0.0.1 with the site's Host (fetch ignores a Host header). */
function localFetch(url: URL, init: { signal?: AbortSignal } = {}): Promise<{ status: number; ok: boolean; text: () => Promise<string> }> {
  return new Promise((resolve, reject) => {
    const req = httpGet({ host: "127.0.0.1", port: url.port || 80, path: url.pathname + url.search, headers: { host: url.host }, signal: init.signal }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => {
        const status = res.statusCode ?? 0;
        resolve({ status, ok: status >= 200 && status < 300, text: async () => Buffer.concat(chunks).toString("utf8") });
      });
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}

const local = (url: URL) => !env.isProduction && (url.hostname === "localhost" || url.hostname.endsWith(".localhost"));

/**
 * How long one page may take. A published site reads its Google listing and
 * the database on every request, so a cold first request can be slow; giving
 * up early would tell the owner their website is down when it is not.
 */
const PAGE_TIMEOUT_MS = 20_000;

async function get(url: URL): Promise<{ status: number; html: string; ms: number; url: URL } | null> {
  const started = Date.now();
  if (local(url)) {
    const res = await localFetch(url, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!res) return null;
    return { status: res.status, html: res.ok ? await res.text() : "", ms: Date.now() - started, url };
  }
  const page = await fetchPage(url, {
    timeout: PAGE_TIMEOUT_MS,
    onFail: (reason) => console.error(`SEO check could not read ${url.hostname}${url.pathname}: ${reason}`),
  }).catch(() => null);
  return page ? { status: 200, html: page.html, ms: Date.now() - started, url: page.url } : { status: 0, html: "", ms: Date.now() - started, url };
}

async function exists(url: URL): Promise<boolean> {
  if (local(url)) return Boolean((await localFetch(url, { signal: AbortSignal.timeout(8000) }).catch(() => null))?.ok);
  // fetchPage reads HTML only; a sitemap is XML, so it has its own checked fetch.
  return publicFileExists(url).catch(() => false);
}

export async function crawl(address: string): Promise<{ pages: PageFacts[]; site: SiteFacts } | null> {
  let start: URL;
  try {
    start = new URL(address);
  } catch {
    return null;
  }
  // Local development serves sites over plain http.
  if (local(start)) start.protocol = "http:";
  let home = await get(start);
  // Once more before telling the owner the website cannot be opened.
  if (!home?.html) {
    await new Promise((r) => setTimeout(r, 1500));
    home = await get(start);
  }
  if (!home || !home.html) return null;
  const first = readPage(home.html, home.url, home.status, home.ms);
  const paths = first.internalLinks.filter((p) => p !== first.path && !/\.(pdf|jpe?g|png|webp|xml|txt)$/i.test(p) && !/^\/(api|book)\b/.test(p)).slice(0, MAX_PAGES - 1);
  const rest = await Promise.all(
    paths.map(async (path) => {
      const res = await get(new URL(path, home.url));
      return res ? readPage(res.html, new URL(path, home.url), res.html ? res.status : res.status || 0, res.ms) : null;
    }),
  );
  const pages = [first, ...rest.filter((p): p is PageFacts => Boolean(p))];
  return { pages, site: { https: home.url.protocol === "https:" || local(home.url), sitemap: await exists(new URL("/sitemap.xml", home.url)) } };
}
