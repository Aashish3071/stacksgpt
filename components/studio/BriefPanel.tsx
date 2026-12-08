"use client";

import { useState } from "react";
import { saveBriefAction } from "@/app/studio/actions";
import { Icon } from "@/components/ui/Icon";
import { BRIEF_FIELDS, EMPTY_BRIEF, type Brief, type BriefField } from "@/lib/sites/brief";
import type { SiteContent } from "@/lib/sites/content";
import { useI18n } from "./I18n";

/**
 * The questions asked before the first build (and any time later from
 * "Business details"). Answers are the owner's own facts, so the AI may put
 * their prices, years and team on the site. Everything is optional.
 */
/** The order the questions are shown in, for their numbers. */
const ORDER: BriefField[] = ["services", "years", "booking", "team", "different", "tone"];

export function BriefPanel(props: {
  siteId: string;
  brief: Brief | undefined;
  /** The website on the Google listing, to suggest. */
  googleWebsite?: string;
  /** First run: the main button builds the site; later it saves and redesigns. */
  firstRun: boolean;
  onDone: (content: SiteContent | null) => void;
  onCancel?: () => void;
}) {
  const { t: all, msg } = useI18n();
  const t = all.brief;
  const [values, setValues] = useState<Record<BriefField, string>>(() => {
    const b = props.brief ?? EMPTY_BRIEF;
    return Object.fromEntries(BRIEF_FIELDS.map((f) => [f, b[f]])) as Record<BriefField, string>;
  });
  const [website, setWebsite] = useState(props.brief?.website?.url ?? props.googleWebsite ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (f: BriefField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [f]: e.target.value }));

  async function submit(answers: Record<BriefField, string>) {
    setBusy(true);
    setError("");
    const result = await saveBriefAction(props.siteId, answers, website).catch(() => null);
    setBusy(false);
    if (!result) return setError(msg("Your details could not be saved. Please try again."));
    if (!result.ok) return setError(msg(result.message));
    props.onDone(result.content);
  }

  const field = (f: BriefField, label: string, hint: string, rows = 0) => (
    <label className="brief-field">
      <span className="brief-label">
        <span className="brief-num" aria-hidden>{String(ORDER.indexOf(f) + 1).padStart(2, "0")}</span>
        {label}
      </span>
      {rows ? <textarea rows={rows} value={values[f]} onChange={set(f)} maxLength={f === "services" ? 1500 : 800} /> : <input value={values[f]} onChange={set(f)} maxLength={300} />}
      <span className="brief-hint">{hint}</span>
    </label>
  );

  return (
    <div className="brief-overlay" role="dialog" aria-modal="true" aria-labelledby="brief-title">
      <form
        className="brief-card"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(values);
        }}
      >
        <header>
          <div>
            <p className="brief-eyebrow">{t.eyebrow}</p>
            <h2 id="brief-title">{t.title}</h2>
            <p>{t.lead}</p>
          </div>
          {props.onCancel && (
            <button type="button" className="st-icon-btn" onClick={props.onCancel} aria-label={t.cancel} disabled={busy}>
              <Icon name="close" size={16} />
            </button>
          )}
        </header>
        <div className="brief-body">
          {field("services", t.services, t.servicesHint, 4)}
          <div className="brief-row">
            {field("years", t.years, t.yearsHint)}
            {field("booking", t.booking, t.bookingHint)}
          </div>
          {field("team", t.team, t.teamHint, 2)}
          {field("different", t.different, t.differentHint, 2)}
          <div className="brief-field">
            <span className="brief-label">
              <span className="brief-num" aria-hidden>06</span>
              {t.tone}
            </span>
            <div className="brief-chips">
              {t.tones.map((tone) => (
                <button
                  type="button"
                  key={tone}
                  className={values.tone === tone ? "is-on" : ""}
                  aria-pressed={values.tone === tone}
                  onClick={() => setValues((v) => ({ ...v, tone: v.tone === tone ? "" : tone }))}
                >
                  {tone}
                </button>
              ))}
            </div>
          </div>
          <label className="brief-field">
            <span className="brief-label">
              <span className="brief-num" aria-hidden>07</span>
              {t.website}
            </span>
            <input value={website} onChange={(e) => setWebsite(e.target.value)} maxLength={500} placeholder="www.example.com" inputMode="url" />
            <span className="brief-hint">{t.websiteHint}</span>
          </label>
        </div>
        {error && (
          <p className="brief-error" role="alert">
            {error}
          </p>
        )}
        <footer>
          {props.firstRun ? (
            <button type="button" className="brief-skip" disabled={busy} onClick={() => void submit({ ...EMPTY_BRIEF })}>
              {t.skip}
            </button>
          ) : (
            <button type="button" className="brief-skip" disabled={busy} onClick={props.onCancel}>
              {t.cancel}
            </button>
          )}
          <button type="submit" className="brief-go" disabled={busy}>
            {busy ? (
              <>
                <span className="st-spinner" aria-hidden /> {t.saving}
              </>
            ) : props.firstRun ? (
              t.build
            ) : (
              t.save
            )}
          </button>
        </footer>
      </form>
    </div>
  );
}
