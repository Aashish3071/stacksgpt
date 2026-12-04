"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPES, type BusinessType } from "@/lib/builder/schema";
import { requestPreview, STEP_LABELS } from "./progress";

type Candidate = {
  placeId: string;
  name: string;
  address?: string;
  typeLabel?: string;
  rating?: number;
  ratingCount?: number;
  detectedType: BusinessType | null;
  closed: boolean;
};

type Stage =
  | { kind: "input" }
  | { kind: "candidates"; candidates: Candidate[] }
  | { kind: "pickType"; candidate: Candidate }
  | { kind: "generating"; name: string; steps: string[] };

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const UTM_COOKIE = "sg_utm";

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

function track(event: string) {
  fetch("/api/builder/public/event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event }),
    keepalive: true,
  }).catch(() => {});
}

export default function SitesStart() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [stage, setStage] = useState<Stage>({ kind: "input" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileToken = useRef<string>("");
  const widgetId = useRef<string | undefined>(undefined);

  // First-touch attribution and landing view.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const src = params.get("utm_source");
    if (src && !document.cookie.includes(`${UTM_COOKIE}=`)) {
      document.cookie = `${UTM_COOKIE}=${encodeURIComponent(src.slice(0, 40))}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax; Secure`;
    }
    track("sites_landing_view");
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const render = () => {
      if (window.turnstile && turnstileRef.current && !widgetId.current) {
        widgetId.current = window.turnstile.render(turnstileRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          size: "flexible",
          callback: (t: string) => (turnstileToken.current = t),
        });
      }
    };
    if (window.turnstile) return render();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, []);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!input.trim()) {
      setError("Paste your Google Maps link, or type your business name and city.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/builder/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input, turnstileToken: turnstileToken.current }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setStage({ kind: "candidates", candidates: data.candidates });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      window.turnstile?.reset(widgetId.current);
      turnstileToken.current = "";
    } finally {
      setBusy(false);
    }
  }

  async function generate(candidate: Candidate, type?: BusinessType) {
    setError("");
    setStage({ kind: "generating", name: candidate.name, steps: [] });
    try {
      const result = await requestPreview(candidate.placeId, type ?? candidate.detectedType ?? undefined, (step) =>
        setStage((s) => (s.kind === "generating" ? { ...s, steps: [...s.steps, step] } : s)),
      );
      if (result.status === "ok") {
        router.push(`/sites/preview/${result.token}`);
      } else if (result.status === "needs_type") {
        setStage({ kind: "pickType", candidate });
      } else {
        setError(`Google lists ${result.name} as permanently closed, so we can't build a site for it.`);
        setStage({ kind: "input" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStage({ kind: "input" });
    }
  }

  return (
    <div className="w-full">
      {stage.kind === "input" && (
        <form onSubmit={lookup} className="w-full">
          <label htmlFor="gmb-link" className="mb-2 block text-sm font-medium text-ink">
            Your Google Maps link or business name
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="gmb-link"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="https://maps.app.goo.gl/… or Smile Dental, Kothrud, Pune"
              autoComplete="off"
              inputMode="url"
              className="min-h-[52px] flex-1 rounded-md border border-rule-strong bg-surface px-4 text-base text-ink placeholder:text-faint focus:border-ink focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[52px] rounded-md bg-ink px-6 text-base font-semibold text-paper transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {busy ? "Finding your business…" : "Build my website"}
            </button>
          </div>
          {TURNSTILE_SITE_KEY && <div ref={turnstileRef} className="mt-3" />}
          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            className="mt-3 text-sm text-muted underline"
            aria-expanded={showHelp}
          >
            How do I find my link?
          </button>
          {showHelp && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>Open the Google Maps app and search for your business.</li>
              <li>Tap your business, then tap Share.</li>
              <li>Tap Copy link and paste it here. On a computer, copy the address from your browser instead.</li>
            </ol>
          )}
        </form>
      )}

      {stage.kind === "candidates" && (
        <div>
          <p className="mb-3 font-medium text-ink">
            {stage.candidates.length > 1 ? "Which one is your business?" : "Is this your business?"}
          </p>
          <ul className="space-y-3">
            {stage.candidates.map((c) => (
              <li key={c.placeId} className="rounded-lg border border-rule bg-surface p-4">
                <p className="font-semibold text-ink">{c.name}</p>
                {c.address && <p className="mt-1 text-sm text-muted">{c.address}</p>}
                <p className="mt-1 text-sm text-muted">
                  {[c.typeLabel, c.rating ? `${c.rating.toFixed(1)}★ (${c.ratingCount ?? 0})` : null].filter(Boolean).join(" · ")}
                </p>
                {c.closed ? (
                  <p className="mt-3 text-sm text-accent">Google lists this business as permanently closed.</p>
                ) : (
                  <button
                    onClick={() => (c.detectedType ? generate(c) : setStage({ kind: "pickType", candidate: c }))}
                    className="mt-3 min-h-[44px] rounded-md bg-ink px-5 font-semibold text-paper"
                  >
                    Yes, this is my business
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button onClick={() => setStage({ kind: "input" })} className="mt-4 text-sm text-muted underline">
            Not mine, search again
          </button>
        </div>
      )}

      {stage.kind === "pickType" && (
        <div>
          <p className="mb-1 font-medium text-ink">What kind of business is {stage.candidate.name}?</p>
          <p className="mb-4 text-sm text-muted">We&apos;ll pick a design and wording that suit it. You can change this later.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {BUSINESS_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => generate(stage.candidate, t)}
                className="min-h-[52px] rounded-md border border-rule-strong bg-surface px-4 font-semibold text-ink hover:border-ink"
              >
                {BUSINESS_TYPE_LABELS[t]}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted">
            Other kinds of business are coming soon.{" "}
            <button onClick={() => setStage({ kind: "input" })} className="underline">
              Start again
            </button>
          </p>
        </div>
      )}

      {stage.kind === "generating" && (
        <div role="status" aria-live="polite" className="rounded-lg border border-rule bg-surface p-6">
          <p className="font-semibold text-ink">Building a website for {stage.name}</p>
          <ul className="mt-4 space-y-2">
            {["profile", "design", "writing", "photos"].map((step) => {
              const reached = stage.steps.includes(step);
              const current = reached && stage.steps[stage.steps.length - 1] === step;
              return (
                <li key={step} className={`flex items-center gap-3 text-sm ${reached ? "text-ink" : "text-faint"}`}>
                  <span
                    aria-hidden
                    className={`inline-block h-2.5 w-2.5 rounded-full ${current ? "animate-pulse bg-accent" : reached ? "bg-ink" : "bg-rule-strong"}`}
                  />
                  {STEP_LABELS[step]}
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted">This usually takes under a minute.</p>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-md bg-accent-soft px-4 py-3 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
