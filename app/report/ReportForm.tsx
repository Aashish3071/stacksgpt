"use client";

import { useActionState } from "react";
import { reportAction, type ReportState } from "./actions";

export function ReportForm({ slug, reasons }: { slug: string; reasons: [string, string][] }) {
  const [state, action, pending] = useActionState<ReportState, FormData>(reportAction, null);

  if (state?.ok) return <p className="doc-ok" role="status">{state.message}</p>;

  return (
    <form className="doc-form" action={action}>
      <label>
        Website address
        <input type="text" name="slug" defaultValue={slug} required maxLength={200} placeholder="yourbusiness.stacksgpt.com" />
      </label>
      <fieldset>
        <legend>What is wrong?</legend>
        {reasons.map(([id, label]) => (
          <label key={id} className="opt">
            <input type="radio" name="reason" value={id} required />
            {label}
          </label>
        ))}
      </fieldset>
      <label>
        Details
        <span className="hint">What should we know? Links help.</span>
        <textarea name="details" maxLength={2000} />
      </label>
      <label>
        Your email (optional)
        <span className="hint">Only used to reply to you about this report.</span>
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
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
