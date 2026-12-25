"use client";

import { useEffect, useRef, useState } from "react";
import { checkSlugAction, publishAction, unpublishAction, type PublishState } from "@/app/studio/actions";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { trackOnce } from "@/lib/track";
import { SITES_DOMAIN, slugify, slugProblem, SLUG_MAX } from "@/lib/sites/address";
import { useI18n } from "./I18n";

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
  const [needsVerify, setNeedsVerify] = useState(false);
  const [justPublished, setJustPublished] = useState(false);
  const [copied, setCopied] = useState(false);
  // On by default (the owner's choice, 2026-12-09); the owner sees and can untick it.
  const [listInDirectory, setListInDirectory] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);
  const { t: all, msg, locale } = useI18n();
  const t = all.publish;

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
      setCheck(slug ? { kind: "bad", message: msg(problem) } : { kind: "idle" });
      return;
    }
    setCheck({ kind: "checking" });
    const timer = setTimeout(async () => {
      const result = await checkSlugAction(siteId, slug).catch(() => null);
      if (!result) return setCheck({ kind: "bad", message: t.failed });
      setCheck(result.ok ? { kind: "ok" } : { kind: "bad", message: result.message ? msg(result.message) : t.chooseAnother });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- msg and t only change with the language
  }, [slug, siteId, live]);

  async function publish(address: string) {
    setError(null);
    setBusy("publish");
    try {
      if (!(await beforePublish())) {
        setError(t.saveFailed);
        return;
      }
      const result = await publishAction(siteId, address, live ? undefined : listInDirectory);
      if (!result.ok) {
        if (result.needsVerification) {
          setNeedsVerify(true);
          return;
        }
        setError(msg(result.message));
        return;
      }
      setJustPublished(!live);
      if (!live) trackOnce("site_published", siteId);
      onPublished(result.state);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(null);
    }
  }

  async function takeOffline() {
    if (!window.confirm(t.offlineConfirm)) return;
    setBusy("offline");
    try {
      await unpublishAction(siteId);
      onUnpublished();
    } catch {
      setError(t.failed);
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
    <div className="pub" ref={panelRef} role="dialog" aria-label={t.dialog}>
      {live ? (
        <>
          <div className="pub-head">
            <p className="pub-title">{justPublished ? t.online : t.published}</p>
            <p className="pub-note">{t.anyone}</p>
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
                {copied ? t.copied : t.copyLink}
              </button>
              <a
                className="st-btn st-btn-ghost st-btn-sm"
                href={`https://wa.me/?text=${encodeURIComponent(t.shareText.replace("{url}", live.url))}`}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsAppIcon size={15} />
                {t.share}
              </a>
            </div>

            {hasChanges ? (
              <>
                <p className="pub-changes">
                  <Icon name="info" size={15} />
                  {t.pending}
                </p>
                <button type="button" className="st-btn pub-go" disabled={busy !== null} onClick={() => void publish(live.slug)}>
                  {busy === "publish" ? t.updating : t.updateLive}
                </button>
              </>
            ) : (
              <p className="pub-synced">
                <Icon name="check" size={15} />
                {t.upToDate}
              </p>
            )}

            {needsVerify && (
              <div className="pub-changes" role="alert">
                <Icon name="info" size={15} />
                <span>
                  {t.needsVerify}{" "}
                  <a href={`/studio/sites/${siteId}/verify`}>{t.verifyButton}</a>
                </span>
              </div>
            )}
            {error && (
              <p className="pub-error" role="alert">
                {error}
              </p>
            )}

            <a className="pub-domain" href={`/studio/sites/${siteId}/domain`}>
              <Icon name="globe" size={16} />
              {t.ownDomain}
              <Icon name="chevronRight" size={14} />
            </a>
            <a className="pub-domain" href={`/studio/sites/${siteId}/directory`}>
              <Icon name="search" size={16} />
              {t.directoryLink}
              <Icon name="chevronRight" size={14} />
            </a>
            <a className="pub-domain" href={`/studio/sites/${siteId}/languages`}>
              <Icon name="globe" size={16} />
              {all.languages.link}
              <Icon name="chevronRight" size={14} />
            </a>
            <a className="pub-domain" href={`/studio/sites/${siteId}/stats`}>
              <Icon name="layout" size={16} />
              {all.stats.link}
              <Icon name="chevronRight" size={14} />
            </a>
            <a className="pub-domain" href={`/studio/sites/${siteId}/plan`}>
              <Icon name="sliders" size={16} />
              {all.plan.link}
              <Icon name="chevronRight" size={14} />
            </a>
          </div>
          <div className="pub-foot">
            <span>{t.publishedOn.replace("{date}", new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(live.publishedAt)))}</span>
            <button type="button" className="pub-offline" disabled={busy !== null} onClick={() => void takeOffline()}>
              {busy === "offline" ? t.takingOffline : t.takeOffline}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pub-head">
            <p className="pub-title">{t.title}</p>
            <p className="pub-note">{t.note}</p>
          </div>
          <div className="pub-body">
            <label className="pub-field">
              <span className="ed-label">{t.address}</span>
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
              {check.kind === "checking" && t.checking}
              {check.kind === "ok" && (
                <>
                  <Icon name="check" size={14} />
                  {t.available}
                </>
              )}
              {check.kind === "bad" && check.message}
            </p>
            <label className="pub-dir">
              <input type="checkbox" checked={listInDirectory} onChange={(e) => setListInDirectory(e.target.checked)} />
              <span>
                <strong>{t.directory}</strong>
                <small>{t.directoryHint}</small>
              </span>
            </label>
            {needsVerify && (
              <div className="pub-changes" role="alert">
                <Icon name="info" size={15} />
                <span>
                  {t.needsVerify}{" "}
                  <a href={`/studio/sites/${siteId}/verify`}>{t.verifyButton}</a>
                </span>
              </div>
            )}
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
              {busy === "publish" ? t.publishing : t.publish}
            </button>
          </div>
          <div className="pub-foot">
            <span>{t.foot}</span>
          </div>
        </>
      )}
    </div>
  );
}
