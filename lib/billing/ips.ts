import "server-only";
import { ipsUrl } from "./config";

/**
 * Paddle's webhook sender addresses, read from its /ips endpoint (the source
 * of truth; it can change) and kept for an hour. Null when the list cannot
 * be fetched, so the caller can fall back to the signature check alone.
 */
let cache: { at: number; ips: Set<string> } | null = null;

export async function paddleIps(): Promise<Set<string> | null> {
  if (cache && Date.now() - cache.at < 3600_000) return cache.ips;
  try {
    const res = await fetch(ipsUrl, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
    const json = (await res.json()) as { data?: { ipv4_cidrs?: string[] } };
    const list = json.data?.ipv4_cidrs ?? [];
    if (!res.ok || !list.length) return cache?.ips ?? null;
    cache = { at: Date.now(), ips: new Set(list.map((c) => c.replace(/\/32$/, ""))) };
    return cache.ips;
  } catch {
    return cache?.ips ?? null;
  }
}

/** The caller's address on Vercel (first x-forwarded-for entry, set by Vercel's edge). */
export function callerIp(headers: Headers): string | null {
  const fwd = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || headers.get("x-real-ip") || null;
}
