"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BUSINESS_TYPE_LABELS, BUSINESS_TYPES, type BusinessType, type Theme } from "@/lib/builder/schema";
import { requestPreview, STEP_LABELS } from "./progress";

type PaletteChip = { key: string; label: string; primary: string; surface: string };

export default function PreviewShell(props: {
  token: string;
  name: string;
  placeId: string;
  businessType: BusinessType;
  theme: Theme;
  palettes: PaletteChip[];
  placeholders: string[];
  usedFallbackCopy: boolean;
  expiresAt: string;
}) {
  const router = useRouter();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [theme, setTheme] = useState(props.theme);
  const [frameKey, setFrameKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [showClaim, setShowClaim] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const viewed = useRef(false);

  useEffect(() => {
    setDevice(window.matchMedia("(min-width: 1024px)").matches ? "desktop" : "mobile");
    if (!viewed.current) {
      viewed.current = true;
      fetch("/api/builder/public/event", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event: "preview_viewed" }),
        keepalive: true,
      }).catch(() => {});
    }
  }, []);

  async function saveTheme(next: Theme) {
    setTheme(next);
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/builder/previews/${props.token}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Couldn't save that change.");
      setFrameKey((k) => k + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save that change.");
      setTheme(props.theme);
    } finally {
      setSaving(false);
    }
  }

  async function switchType(type: BusinessType) {
    if (type === props.businessType) return;
    setError("");
    setSwitching(STEP_LABELS.profile);
    try {
      const result = await requestPreview(props.placeId, type, (step) => setSwitching(STEP_LABELS[step] ?? step));
      if (result.status === "ok") router.push(`/sites/preview/${result.token}`);
      else throw new Error("Couldn't switch the design. Please try again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't switch the design.");
    } finally {
      setSwitching(null);
    }
  }

  function openClaim() {
    setShowClaim(true);
    fetch("/api/builder/public/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "claim_started" }),
      keepalive: true,
    }).catch(() => {});
  }

  const shareUrl = typeof window === "undefined" ? "" : window.location.href;
  const expires = new Date(props.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

  return (
    <div className="flex min-h-screen flex-col bg-[#ecebe6]">
      <div className="sticky top-0 z-40 border-b border-rule bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <Link href="/sites" className="text-sm font-semibold text-ink no-underline">
            StacksGPT <span className="text-accent">Sites</span>
          </Link>

          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="sr-only sm:not-sr-only">Business type</span>
            <select
              value={props.businessType}
              onChange={(e) => switchType(e.target.value as BusinessType)}
              disabled={Boolean(switching)}
              className="min-h-[40px] rounded-md border border-rule-strong bg-surface px-2 text-sm text-ink"
            >
              {BUSINESS_TYPES.map((t) => (
                <option key={t} value={t}>
                  {BUSINESS_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2" role="radiogroup" aria-label="Colour scheme">
            {props.palettes.map((p) => (
              <button
                key={p.key}
                role="radio"
                aria-checked={theme.palette === p.key}
                aria-label={p.label}
                title={p.label}
                disabled={saving}
                onClick={() => saveTheme({ ...theme, palette: p.key })}
                className={`h-8 w-8 rounded-full border-2 ${theme.palette === p.key ? "border-ink" : "border-transparent"}`}
                style={{ background: `linear-gradient(135deg, ${p.primary} 50%, ${p.surface} 50%)` }}
              />
            ))}
          </div>

          <div className="hidden items-center rounded-md border border-rule-strong sm:flex" role="radiogroup" aria-label="Preview size">
            {(["mobile", "desktop"] as const).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={device === d}
                onClick={() => setDevice(d)}
                className={`min-h-[36px] px-3 text-sm capitalize ${device === d ? "bg-ink text-paper" : "text-muted"}`}
              >
                {d}
              </button>
            ))}
          </div>

          <button onClick={openClaim} className="ml-auto min-h-[44px] rounded-md bg-accent px-5 text-sm font-semibold text-white">
            Make it yours
          </button>
        </div>

        {(switching || error || props.placeholders.length > 0 || props.usedFallbackCopy) && (
          <div className="mx-auto max-w-7xl px-4 pb-3 text-sm">
            {switching && <p className="text-muted">{switching}…</p>}
            {error && (
              <p role="alert" className="text-accent">
                {error}
              </p>
            )}
            {!switching && props.placeholders.length > 0 && (
              <p className="text-muted">
                <mark className="rounded bg-[#fff3c4] px-1 text-[#5c4400]">Highlighted</mark> gaps are things only you
                know, like your qualifications. You&apos;ll fill them in after you claim your site.
              </p>
            )}
            {!switching && props.usedFallbackCopy && (
              <p className="text-muted">We used simple starter wording for now. You can rewrite it after claiming.</p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 justify-center px-0 py-0 sm:px-4 sm:py-6">
        <iframe
          key={frameKey}
          title={`Website preview for ${props.name}`}
          src={`/sites/preview/${props.token}/frame`}
          className={`border-0 bg-white ${
            device === "mobile"
              ? "h-[calc(100vh-72px)] w-full sm:h-[780px] sm:w-[390px] sm:rounded-[28px] sm:shadow-xl sm:ring-8 sm:ring-ink"
              : "h-[calc(100vh-110px)] w-full max-w-7xl rounded-md shadow-lg"
          }`}
        />
      </div>

      {showClaim && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="claim-title">
          <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl">
            <h2 id="claim-title" className="font-serif text-2xl font-semibold text-ink">
              Make this website yours
            </h2>
            <p className="mt-3 leading-relaxed text-muted">
              Claiming opens very soon. You&apos;ll confirm you own {props.name} by signing in with the Google account that
              manages your business, or with a code sent to the phone number on your Google listing.
            </p>
            <p className="mt-3 leading-relaxed text-muted">
              This preview is saved until {expires}. Keep the link so you can come back to it.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`My website preview: ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[48px] flex-1 items-center justify-center whitespace-nowrap rounded-md bg-[#1fa855] px-4 font-semibold text-white no-underline"
              >
                Send to WhatsApp
              </a>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(shareUrl).catch(() => {});
                  setCopied(true);
                }}
                className="min-h-[48px] flex-1 rounded-md border border-rule-strong px-4 font-semibold text-ink"
              >
                {copied ? "Link copied" : "Copy link"}
              </button>
            </div>
            <button onClick={() => setShowClaim(false)} className="mt-4 w-full text-sm text-muted underline">
              Back to preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
