import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { fetchPage, isPublicIp } from "@/lib/sites/website";

// Temporary, preview only: why can a function not read a published site? Fixed public host, no input.
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const HOST = "advocate-ujjwal-sharma.stacksgpt.com";

export async function GET() {
  if (process.env.VERCEL_ENV === "production") return new Response(null, { status: 404 });
  const addresses = await lookup(HOST, { all: true }).catch((e) => String(e));
  const seen: unknown[] = [];
  const raw = await new Promise((resolve) => {
    const a = Array.isArray(addresses) ? addresses[0] : null;
    if (!a) return resolve("no address");
    const t = Date.now();
    get(`https://${HOST}/`, { family: a.family, agent: false, lookup: (_h, o, cb) => { seen.push(o); cb(null, a.address, a.family); }, signal: AbortSignal.timeout(20000), headers: { "user-agent": "Mozilla/5.0 (compatible; StacksGPT site reader)", accept: "text/html" } }, (r) => { r.resume(); resolve({ status: r.statusCode, headers: r.headers, ms: Date.now() - t }); }).on("error", (e) => resolve(`${e.name}: ${e.message} ${(e as NodeJS.ErrnoException).code}`));
  });
  const plain = await fetch(`https://${HOST}/`, { cache: "no-store" }).then((r) => ({ status: r.status, type: r.headers.get("content-type") }), (e) => `${e} ${e?.cause}`);
  const why: string[] = [];
  const t = Date.now();
  const page = await fetchPage(new URL(`https://${HOST}/`), { onFail: (r) => why.push(r) });
  return Response.json({ node: process.version, region: process.env.VERCEL_REGION, addresses, public: Array.isArray(addresses) ? addresses.map((a) => isPublicIp(a.address)) : null, seen, raw, plain, fetchPage: page ? page.html.length : null, ms: Date.now() - t, why });
}
