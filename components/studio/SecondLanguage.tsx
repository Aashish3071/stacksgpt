"use client";

import { useEffect, useState, useTransition } from "react";
import {
  removeSecondLanguageAction,
  secondLanguageStatusAction,
  setSecondLanguageAction,
  type LanguageResult,
} from "@/app/studio/sites/[id]/languages/actions";
import { LANGUAGE_IDS, LANGUAGES, type LanguageId } from "@/lib/sites/languages";
import { useI18n } from "./I18n";
import { useActionError } from "./useActionError";

type Status = { running: boolean; done: number; total: number };

/** Pro plan: choose, update or remove the site's second language. */
export function SecondLanguage({ siteId, main, initial, status: first }: { siteId: string; main: LanguageId; initial: LanguageId | null; status: Status }) {
  const [current, setCurrent] = useState<LanguageId | null>(initial);
  const [choice, setChoice] = useState<LanguageId>(initial ?? (LANGUAGE_IDS.find((l) => l !== main && l !== "en") ?? "en"));
  const [status, setStatus] = useState<Status>(first);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const actionError = useActionError();
  const { t: all, msg } = useI18n();
  const t = all.languages;

  // Follow a translation while it runs.
  useEffect(() => {
    if (!status.running) return;
    const timer = setInterval(async () => {
      const next = await secondLanguageStatusAction(siteId).catch(() => null);
      if (next) setStatus(next);
    }, 5000);
    return () => clearInterval(timer);
  }, [siteId, status.running]);

  const run = (fn: () => Promise<LanguageResult>, after: () => void) =>
    start(async () => {
      setError(null);
      const result = await fn().catch((e) => ({ ok: false as const, message: actionError(e) }));
      if (!result.ok) return setError(msg(result.message));
      after();
      const next = await secondLanguageStatusAction(siteId).catch(() => null);
      if (next) setStatus(next);
    });

  return (
    <div className="st-card st-dom-card st-lang-card">
      <p>{t.main.replace("{lang}", LANGUAGES[main].native)}</p>
      <label className="st-field ed-field">
        <span>{t.choose}</span>
        <select value={choice} onChange={(e) => setChoice(e.target.value as LanguageId)} disabled={pending || status.running}>
          {LANGUAGE_IDS.filter((l) => l !== main).map((l) => (
            <option key={l} value={l}>
              {LANGUAGES[l].native}
            </option>
          ))}
        </select>
      </label>
      <p className="st-lang-actions">
        <button
          type="button"
          className="st-btn"
          disabled={pending || status.running}
          onClick={() => run(() => setSecondLanguageAction(siteId, choice), () => setCurrent(choice))}
        >
          {current === choice ? t.update : t.start}
        </button>
        {current && (
          <button type="button" className="st-btn st-btn-ghost" disabled={pending} onClick={() => run(() => removeSecondLanguageAction(siteId), () => setCurrent(null))}>
            {t.remove}
          </button>
        )}
      </p>
      {status.running && <p className="st-note" role="status">{t.working}</p>}
      {current && (
        <p className="st-note">
          {t.progress.replace("{n}", String(status.done)).replace("{total}", String(status.total))} {t.publishNote}
        </p>
      )}
      {error && (
        <p className="pub-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
