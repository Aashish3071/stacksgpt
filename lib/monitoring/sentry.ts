/**
 * A small error reporter for Sentry (or any Sentry-compatible service such
 * as GlitchTip), used on the server and in the browser. It sends nothing
 * unless a DSN is set: SENTRY_DSN on the server, NEXT_PUBLIC_SENTRY_DSN in
 * the browser (they can be the same value).
 *
 * Only the error and the page address are sent: no cookies, request bodies,
 * IP addresses or user details.
 */

type Dsn = { endpoint: string; auth: string; dsn: string };

export function parseDsn(dsn: string | undefined): Dsn | null {
  if (!dsn) return null;
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\/+|\/+$/g, "").split("/").pop();
    if (!url.username || !projectId) return null;
    const prefix = url.pathname.replace(/\/?[^/]*\/?$/, "");
    return {
      dsn,
      endpoint: `${url.protocol}//${url.host}${prefix}/api/${projectId}/envelope/`,
      auth: `Sentry sentry_version=7, sentry_client=stacksgpt/1.0, sentry_key=${url.username}`,
    };
  } catch {
    return null;
  }
}

function frames(stack: string | undefined) {
  if (!stack) return undefined;
  const out = stack
    .split("\n")
    .slice(1, 40)
    .map((line) => {
      const m = line.match(/at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/);
      return m ? { function: m[1] ?? "?", filename: m[2], lineno: Number(m[3]), colno: Number(m[4]) } : null;
    })
    .filter(Boolean)
    .reverse(); // Sentry wants the oldest frame first.
  return out.length ? { frames: out } : undefined;
}

export type ErrorContext = {
  platform: "node" | "javascript";
  url?: string;
  tags?: Record<string, string>;
  environment?: string;
  release?: string;
};

export function buildEnvelope(dsn: Dsn, error: unknown, ctx: ErrorContext): string {
  const err = error instanceof Error ? error : new Error(typeof error === "string" ? error : "Unknown error");
  const eventId = Array.from({ length: 32 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: ctx.platform,
    level: "error",
    environment: ctx.environment ?? "production",
    release: ctx.release,
    tags: ctx.tags,
    request: ctx.url ? { url: ctx.url } : undefined,
    exception: {
      values: [{ type: err.name || "Error", value: err.message.slice(0, 2000), stacktrace: frames(err.stack) }],
    },
  };
  return [
    JSON.stringify({ event_id: eventId, dsn: dsn.dsn, sent_at: new Date().toISOString() }),
    JSON.stringify({ type: "event" }),
    JSON.stringify(event),
  ].join("\n");
}

export async function sendToSentry(dsnValue: string | undefined, error: unknown, ctx: ErrorContext): Promise<void> {
  const dsn = parseDsn(dsnValue);
  if (!dsn) return;
  try {
    await fetch(dsn.endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-sentry-envelope", "x-sentry-auth": dsn.auth },
      body: buildEnvelope(dsn, error, ctx),
      keepalive: true,
      signal: AbortSignal.timeout(5_000),
    });
  } catch {
    // Reporting must never break the page.
  }
}
