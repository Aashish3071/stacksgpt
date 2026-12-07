"use client";

import { useEffect, useRef, useState } from "react";
import { checkSlugAction, publishAction, unpublishAction, type PublishState } from "@/app/studio/actions";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { SITES_DOMAIN, slugify, slugProblem, SLUG_MAX } from "@/lib/sites/address";

/**
 * Publishing, opened from the editor's top bar. First time: choose a web
 * address and publish. After that: the live link, "Update live site" when
 * the draft has changed, and taking the site offline.
 */

type Props = {
  siteId: string;
  businessName: string;
  initialSlug: string | null;
  live: PublishState | null;
  hasChanges: boolean;
  beforePublish: () => Promise<boolean>;
  onPublished: (state: PublishState) => void;
  onUnpublished: () => void;
  onClose: () => void;
};

type Check = { kind: "idle" } | { kind: "checking" } | { kind: "ok" } | { kind: "bad"; message: string };

export function PublishPanel(props: Props) {
  const { siteId, businessName, initialSlug, live, hasChanges, beforePublish, onPublished, onUnpublished, onClose } = props;
  const [slug, setSlug] = useState(initialSlug ?? slugify(businessName));
  const [check, setCheck] = useState<Check>({ kind: "idle" });
  const [busy, setBusy] = useState<"publish" | "offline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justPublished, setJustPublished] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape or a click outside.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!panelRef.current?.contains(target) && !target.closest(".ed-publish-btn")) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);

  // Check the address shortly after typing stops.
  useEffect(() => {
    if (live) return;
    const problem = slugProblem(slug);
    if (problem) {
      setCheck(slug ? { kind: "bad", message: problem } : { kind: "idle" });
      return;
    }
    setCheck({ kind: "checking" });
    const timer = setTimeout(async () => {
      const result = await checkSlugAction(siteId, slug);
      setCheck(result.ok ? { kind: "ok" } : { kind: "bad", message: result.message ?? "Please choose another." });
    }, 400);
    return () => clearTimeout(timer);
  }, [slug, siteId, live]);

  async function publish(address: string) {
    setError(null);
    setBusy("publish");
    try {
      if (!(await beforePublish())) {
        setError("Your latest edits could not be saved, so nothing was published. Please check them first.");
        return;
      }
      const result = await publishAction(siteId, address);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setJustPublished(!live);
      onPublished(result.state);
    } catch {
      setError("Publishing did not work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function takeOffline() {
    if (!window.confirm("Take your website offline? People will not be able to see it until you publish again.")) return;
    setBusy("offline");
    try {
      await unpublishAction(siteId);
      onUnpublished();
    } finally {
      setBusy(null);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const prefix = SITES_DOMAIN ? null : `${(process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/^https?:\/\//, "")}/s/`;
  const suffix = SITES_DOMAIN ? `.${SITES_DOMAIN}` : null;

  return (
    <div className="pub" ref={panelRef} role="dialog" aria-label="Publish your website">
      {live ? (
        <>
          <div className="pub-head">
            <p className="pub-title">{justPublished ? "Your website is online" : "Published"}</p>
            <p className="pub-note">Anyone with the link can see it.</p>
          </div>
          <div className="pub-body">
            <div className="pub-live">
              <span className="ed-live-dot" aria-hidden />
              <a href={live.url} target="_blank" rel="noreferrer">
                {live.url.replace(/^https?:\/\//, "")}
              </a>
              <Icon name="external" size={15} />
            </div>
            <div className="pub-row">
              <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={() => void copy(live.url)}>
                <Icon name={copied ? "check" : "copy"} size={15} />
                {copied ? "Copied" : "Copy link"}
              </button>
              <a
                className="st-btn st-btn-ghost st-btn-sm"
                href={`https://wa.me/?text=${encodeURIComponent(`Our new website: ${live.url}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon size={15} />
                Share
              </a>
            </div>

            {hasChanges ? (
              <>
                <p className="pub-changes">
                  <Icon name="info" size={15} />
                  You have changes that are not on the live website yet.
                </p>
                <button type="button" className="st-btn pub-go" disabled={busy !== null} onClick={() => void publish(live.slug)}>
                  {busy === "publish" ? "Updating…" : "Update live website"}
                </button>
              </>
            ) : (
              <p className="pub-synced">
                <Icon name="check" size={15} />
                The live website is up to date.
              </p>
            )}

            {error && (
              <p className="pub-error" role="alert">
                {error}
              </p>
            )}

            <a className="pub-domain" href={`/studio/sites/${siteId}/domain`}>
              <Icon name="globe" size={16} />
              Use your own domain
              <Icon name="chevronRight" size={14} />
            </a>
          </div>
          <div className="pub-foot">
            <span>Published {new Intl.DateTimeFormat("en", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(live.publishedAt))}</span>
            <button type="button" className="pub-offline" disabled={busy !== null} onClick={() => void takeOffline()}>
              {busy === "offline" ? "Taking offline…" : "Take offline"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pub-head">
            <p className="pub-title">Publish your website</p>
            <p className="pub-note">Choose the address people will type or tap.</p>
          </div>
          <div className="pub-body">
            <label className="pub-field">
              <span className="ed-label">Web address</span>
              <span className={`pub-address is-${check.kind}`}>
                {prefix && <span className="pub-fix is-pre">{prefix}</span>}
                <input
                  value={slug}
                  maxLength={SLUG_MAX}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                  aria-describedby="pub-check"
                />
                {suffix && <span className="pub-fix">{suffix}</span>}
              </span>
            </label>
            <p id="pub-check" className={`pub-check is-${check.kind}`} role="status">
              {check.kind === "checking" && "Checking…"}
              {check.kind === "ok" && (
                <>
                  <Icon name="check" size={14} />
                  Available
                </>
              )}
              {check.kind === "bad" && check.message}
            </p>
            {error && (
              <p className="pub-error" role="alert">
                {error}
              </p>
            )}
            <button
              type="button"
              className="st-btn pub-go"
              disabled={check.kind !== "ok" || busy !== null}
              onClick={() => void publish(slug)}
            >
              {busy === "publish" ? "Publishing…" : "Publish"}
            </button>
          </div>
          <div className="pub-foot">
            <span>You can keep editing after publishing. Changes go live when you press Update.</span>
          </div>
        </>
      )}
    </div>
  );
}
