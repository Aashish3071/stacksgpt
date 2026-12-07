"use client";

import { useActionState } from "react";
import { useI18n } from "@/components/studio/I18n";
import { reportAction, type ReportState } from "./actions";

export function ReportForm({ slug, reasons }: { slug: string; reasons: string[] }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportAction, null);
  const { t: all, msg } = useI18n();
  const t = all.report;

  if (state?.ok) return <p className="doc-ok" role="status">{msg(state.message)}</p>;

  return (
    <form className="doc-form" action={action}>
      <label>
        {t.address}
        <input type="text" name="slug" defaultValue={slug} required maxLength={200} placeholder="yourbusiness.stacksgpt.com" />
      </label>
      <fieldset>
        <legend>{t.whatsWrong}</legend>
        {reasons.map((id) => (
          <label key={id} className="opt">
            <input type="radio" name="reason" value={id} required />
            {t.reasons[id] ?? id}
          </label>
        ))}
      </fieldset>
      <label>
        {t.details}
        <span className="hint">{t.detailsHint}</span>
        <textarea name="details" maxLength={2000} />
      </label>
      <label>
        {t.yourEmail}
        <span className="hint">{t.emailHint}</span>
        <input type="email" name="email" maxLength={120} autoComplete="email" />
      </label>
      <div className="hp" aria-hidden>
        <label>
          Leave this empty
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state && !state.ok && (
        <p className="doc-error" role="alert">
          {msg(state.message)}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? t.sending : t.send}
      </button>
    </form>
  );
}
