import { sendToSentry } from "@/lib/monitoring/sentry";

/**
 * PostHog runs only on StacksGPT's own pages: the marketing site and the app.
 * Published customer websites ({slug}.stacksgpt.com, owners' own domains and
 * /s/{slug}) promise their visitors no trackers, so it never starts there.
 */
const posthogToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const OUR_HOSTS = new Set(["stacksgpt.com", "www.stacksgpt.com", "app.stacksgpt.com"]);
const appUrl = process.env.NEXT_PUBLIC_APP_URL;
if (appUrl) {
  try {
    OUR_HOSTS.add(new URL(appUrl).hostname);
  } catch {
    // A malformed app URL just leaves the fixed list.
  }
}
/** Paths that show a customer's site, even on one of our hosts. */
const CUSTOMER_SITE_PATH = /^\/s(?:\/|$)/;

function onOurPage(): boolean {
  const { hostname, pathname } = window.location;
  const ours = OUR_HOSTS.has(hostname) || (process.env.NODE_ENV === "development" && hostname === "localhost");
  return ours && !CUSTOMER_SITE_PATH.test(pathname);
}

/**
 * stacksgpt.com and app.stacksgpt.com keep separate PostHog cookies (see
 * cross_subdomain_cookie below), so a visitor who pastes a link on the
 * landing page would start over as a new person on the app. Links and forms
 * that go from one of our hosts to the other carry the visitor's PostHog ids
 * in the address (ph_did, ph_sid); the other host starts from them when it
 * has no PostHog cookie of its own yet, and drops them from the address.
 */
const HANDOFF_ID = "ph_did";
const HANDOFF_SESSION = "ph_sid";
const SAFE_ID = /^[A-Za-z0-9_-]{8,100}$/;

/** Set by the middleware when the ids arrived on a page that then redirected (sign-in). */
const HANDOFF_COOKIE = "sg_ph";

function takeHandoff(token: string): { distinctID: string; sessionID?: string } | undefined {
  const url = new URL(window.location.href);
  let id = url.searchParams.get(HANDOFF_ID);
  let session = url.searchParams.get(HANDOFF_SESSION);
  const kept = document.cookie.match(new RegExp(`(?:^|; )${HANDOFF_COOKIE}=([^;]*)`))?.[1];
  if (kept) {
    document.cookie = `${HANDOFF_COOKIE}=; path=/; max-age=0`;
    if (!id) [id, session] = [decodeURIComponent(kept).split(".")[0] ?? null, decodeURIComponent(kept).split(".")[1] ?? null];
  }
  if (id === null && session === null) return undefined;
  if (url.searchParams.has(HANDOFF_ID) || url.searchParams.has(HANDOFF_SESSION)) {
    url.searchParams.delete(HANDOFF_ID);
    url.searchParams.delete(HANDOFF_SESSION);
    try {
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    } catch {
      // Keeping the address as it is does no harm.
    }
  }
  // A returning visitor keeps the id this host already knows.
  if (!id || !SAFE_ID.test(id) || document.cookie.includes(`ph_${token}_posthog=`)) return undefined;
  return { distinctID: id, ...(session && SAFE_ID.test(session) ? { sessionID: session } : {}) };
}

type PostHogLike = { get_distinct_id(): string; get_session_id(): string; capture(event: string, props?: Record<string, unknown>, options?: { transport?: "XHR" | "fetch" | "sendBeacon" }): unknown };

/** The other StacksGPT host a link or form goes to, or null when it stays on this one. */
function otherHost(href: string): URL | null {
  try {
    const url = new URL(href, window.location.href);
    if (url.hostname === window.location.hostname) {
      // stacksgpt.com/studio/... is redirected to the app host by the middleware.
      return /^\/studio(?:\/|$)/.test(url.pathname) && !window.location.hostname.startsWith("app.") ? url : null;
    }
    return OUR_HOSTS.has(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

function watchHandoffs(posthog: PostHogLike): void {
  const ids = () => ({ [HANDOFF_ID]: posthog.get_distinct_id(), [HANDOFF_SESSION]: posthog.get_session_id() });
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const url = otherHost(a.href);
      if (!url) return;
      for (const [k, v] of Object.entries(ids())) if (v) url.searchParams.set(k, v);
      const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && (!a.target || a.target === "_self");
      if (plain && url.hostname === window.location.hostname) {
        // A Next.js link to /studio would route in the page, and the server's
        // redirect to the app host would drop the ids: go there directly.
        e.preventDefault();
        e.stopPropagation();
        window.location.assign(url.toString());
        return;
      }
      a.href = url.toString();
    },
    true,
  );
  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target as HTMLFormElement | null;
      if (!form || form.method.toLowerCase() !== "get") return;
      // The landing page's "find your business" box: the first step of the journey.
      if (form.classList.contains("paste-form")) {
        const value = String(new FormData(form).get("q") ?? "").trim();
        posthog.capture("landing_link_submitted", { input_kind: /^https?:\/\//i.test(value) ? "link" : "name" }, { transport: "sendBeacon" });
      }
      if (!otherHost(form.action)) return;
      for (const [k, v] of Object.entries(ids())) {
        if (!v || form.querySelector(`input[name="${k}"]`)) continue;
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = k;
        input.value = v;
        form.appendChild(input);
      }
    },
    true,
  );
}

if (posthogToken && typeof window !== "undefined" && onOurPage()) {
  const handoff = takeHandoff(posthogToken);
  // Loaded only here, so customer sites never download it.
  void import("posthog-js")
    .then(({ default: posthog }) => {
      // Visitors from the EU, UK and Switzerland have not said yes yet (the layout
      // marks the page): nothing is stored or sent until they accept, which reloads the page.
      const waiting = document.documentElement.dataset.consent === "pending";
      posthog.init(posthogToken, {
        ...(waiting ? { opt_out_capturing_by_default: true, persistence: "memory" as const, disable_session_recording: true } : {}),
        ...(handoff && !waiting ? { bootstrap: handoff } : {}),
        // Page views on every route change, and a page-leave event when a visitor leaves a page.
        capture_pageview: "history_change",
        capture_pageleave: true,
        // Session replays (switched on in PostHog's project settings): typed text,
        // passwords and emails are masked, so replays never show what people type.
        session_recording: { maskAllInputs: true },
        ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.") ? "https://eu.posthog.com" : "https://us.posthog.com",
        defaults: "2026-08-30",
        capture_exceptions: true,
        // Keep the cookie on the host that set it, so it is never sent to customer sites on {slug}.stacksgpt.com.
        cross_subdomain_cookie: false,
        debug: process.env.NODE_ENV === "development",
        // A page that moves to a customer site in the same tab stops sending.
        before_send: (event) => (event && onOurPage() ? event : null),
      });
      if (!waiting) watchHandoffs(posthog);
    })
    .catch(() => {
      // Analytics must not interrupt the page if the SDK chunk cannot load.
    });
} else if (!posthogToken && process.env.NODE_ENV === "development") {
  console.error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured",
  );
}

/** Browser errors go to Sentry when NEXT_PUBLIC_SENTRY_DSN is set. */
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn && typeof window !== "undefined") {
  let sent = 0;
  const report = (error: unknown) => {
    // A broken page can throw in a loop; a few reports are enough.
    if (sent++ >= 5) return;
    void sendToSentry(dsn, error, {
      platform: "javascript",
      url: location.origin + location.pathname,
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    });
  };
  window.addEventListener("error", (e) => report(e.error ?? e.message));
  window.addEventListener("unhandledrejection", (e) => report(e.reason));
}
