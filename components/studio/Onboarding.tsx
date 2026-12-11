"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";

/**
 * First-run help in the editor: a three-step checklist until the website is
 * first published, then a "you're live" screen with what to do next.
 */

export type GuideProgress = { checked: boolean; edited: boolean; hidden: boolean };

const EMPTY: GuideProgress = { checked: false, edited: false, hidden: false };
const key = (siteId: string) => `sg_guide_${siteId}`;

/** The checklist's progress for one site, kept in this browser. */
export function useGuideProgress(siteId: string): [GuideProgress, (change: Partial<GuideProgress>) => void] {
  const [progress, setProgress] = useState<GuideProgress>(EMPTY);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key(siteId)) ?? "null") as Partial<GuideProgress> | null;
      if (saved) setProgress({ ...EMPTY, ...saved });
    } catch {
      // Private browsing or bad data: start fresh.
    }
  }, [siteId]);

  const mark = (change: Partial<GuideProgress>) =>
    setProgress((prev) => {
      if (Object.entries(change).every(([k, v]) => prev[k as keyof GuideProgress] === v)) return prev;
      const next = { ...prev, ...change };
      try {
        localStorage.setItem(key(siteId), JSON.stringify(next));
      } catch {
        // Not saved; the checklist still works for this visit.
      }
      return next;
    });

  return [progress, mark];
}

export function GettingStarted({
  progress,
  onHide,
  onPublish,
  tour,
}: {
  progress: GuideProgress;
  onHide: () => void;
  onPublish: () => void;
  /** "Show me around": starts the first-time tour again. */
  tour?: ReactNode;
}) {
  const { t: all } = useI18n();
  const t = all.onboarding;
  const steps = [
    { done: progress.checked, title: t.stepCheck, hint: t.stepCheckHint },
    { done: progress.edited, title: t.stepEdit, hint: t.stepEditHint },
    { done: false, title: t.stepPublish, hint: t.stepPublishHint },
  ];
  const done = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);
  // Collapsed by default so the chat stays the main thing in the panel.
  const [open, setOpen] = useState(false);

  return (
    <section className={`ob-guide ${open ? "is-open" : "is-closed"}`} aria-labelledby="ob-guide-title">
      <div className="ob-guide-head">
        <button type="button" className="ob-guide-toggle" aria-expanded={open} aria-controls="ob-guide-steps" onClick={() => setOpen((o) => !o)}>
          <span>
            <span id="ob-guide-title" className="ob-guide-title">
              {t.guideTitle}
            </span>
            <span className="ob-guide-count">{t.guideProgress.replace("{done}", String(done))}</span>
          </span>
          <Icon name="chevronDown" size={16} className="ob-guide-chevron" />
        </button>
        <button type="button" className="ob-hide" onClick={onHide}>
          {t.hide}
        </button>
      </div>
      <div className="ob-bar" aria-hidden>
        <span style={{ width: `${(done / 3) * 100}%` }} />
      </div>
      <ol className="ob-steps" id="ob-guide-steps" hidden={!open}>
        {steps.map((step, i) => (
          <li key={step.title} className={step.done ? "is-done" : i === current ? "is-current" : ""}>
            <span className="ob-dot" aria-hidden>
              {step.done ? <Icon name="check" size={12} /> : i + 1}
            </span>
            <div>
              <p className="ob-step-title">{step.title}</p>
              {i === current && <p className="ob-step-hint">{step.hint}</p>}
              {i === current && i === 2 && (
                <button type="button" className="st-btn st-btn-sm ob-publish" onClick={onPublish}>
                  <Icon name="globe" size={15} />
                  {t.publishNow}
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      {open && tour}
    </section>
  );
}

export function LiveCelebration({
  siteId,
  name,
  url,
  onClose,
}: {
  siteId: string;
  name: string;
  url: string;
  onClose: () => void;
}) {
  const { t: all } = useI18n();
  const t = all.onboarding;
  const p = all.publish;
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const shown = url.replace(/^https?:\/\//, "");

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="ob-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ob-live" role="dialog" aria-modal="true" aria-labelledby="ob-live-title">
        <button type="button" className="ob-close st-icon-btn" onClick={onClose} aria-label={t.close} ref={closeRef}>
          <Icon name="close" size={18} />
        </button>
        <span className="ob-live-badge" aria-hidden>
          <Icon name="check" size={26} />
        </span>
        <h2 id="ob-live-title">{t.liveTitle}</h2>
        <p className="ob-live-lead">{t.liveLead.replace("{name}", name)}</p>

        <div className="ob-live-url">
          <span className="ed-live-dot" aria-hidden />
          <a href={url} target="_blank" rel="noreferrer">
            {shown}
          </a>
        </div>
        <div className="ob-live-actions">
          <a className="st-btn" href={url} target="_blank" rel="noreferrer">
            {t.open}
            <Icon name="external" size={15} />
          </a>
          <button type="button" className="st-btn st-btn-ghost" onClick={() => void copy()}>
            <Icon name={copied ? "check" : "copy"} size={15} />
            {copied ? p.copied : p.copyLink}
          </button>
        </div>

        <h3 className="ob-next-title">{t.nextTitle}</h3>
        <ul className="ob-next">
          <li>
            <span className="ob-next-icon" aria-hidden>
              <Icon name="pin" size={17} />
            </span>
            <div>
              <p className="ob-next-head">{t.nextGoogle}</p>
              <p>{t.nextGoogleHint}</p>
              <a href="https://business.google.com/" target="_blank" rel="noreferrer" className="ob-next-link">
                {t.nextGoogleButton}
                <Icon name="external" size={13} />
              </a>
            </div>
          </li>
          <li>
            <span className="ob-next-icon" aria-hidden>
              <WhatsAppIcon size={17} />
            </span>
            <div>
              <p className="ob-next-head">{t.nextShare}</p>
              <p>{t.nextShareHint}</p>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(p.shareText.replace("{url}", url))}`}
                target="_blank"
                rel="noreferrer"
                className="ob-next-link"
              >
                {p.share}
                <Icon name="external" size={13} />
              </a>{" "}
              <a href={`mailto:?subject=${encodeURIComponent(name)}&body=${encodeURIComponent(p.shareText.replace("{url}", url))}`} className="ob-next-link">
                {t.shareEmail}
                <Icon name="external" size={13} />
              </a>
            </div>
          </li>
          <li>
            <span className="ob-next-icon" aria-hidden>
              <Icon name="globe" size={17} />
            </span>
            <div>
              <p className="ob-next-head">{t.nextDomain}</p>
              <p>{t.nextDomainHint}</p>
              <a href={`/studio/sites/${siteId}/domain`} className="ob-next-link">
                {p.ownDomain}
                <Icon name="chevronRight" size={13} />
              </a>
            </div>
          </li>
        </ul>

        <button type="button" className="st-link-btn ob-done" onClick={onClose}>
          {t.done}
        </button>
      </div>
    </div>
  );
}

/**
 * Shown to a guest once their free preview is built: saving (signing up)
 * keeps the site and gives them 10 AI credits to keep editing.
 */
export function GuestSavePrompt({ saveHref, onClose }: { saveHref: string; onClose: () => void }) {
  const { t: all } = useI18n();
  const t = all.guest;
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="ob-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ob-live" role="dialog" aria-modal="true" aria-labelledby="ob-guest-title">
        <button type="button" className="ob-close st-icon-btn" onClick={onClose} aria-label={all.onboarding.close} ref={closeRef}>
          <Icon name="close" size={18} />
        </button>
        <span className="ob-live-badge" aria-hidden>
          <Icon name="check" size={26} />
        </span>
        <h2 id="ob-guest-title">{t.readyTitle}</h2>
        <p className="ob-live-lead">{t.readyLead}</p>
        <div className="ob-live-actions">
          <a className="st-btn" href={saveHref}>
            {t.readySave}
          </a>
          <button type="button" className="st-btn st-btn-ghost" onClick={onClose}>
            {t.readyLater}
          </button>
        </div>
      </div>
    </div>
  );
}
