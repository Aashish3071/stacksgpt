"use client";

import { useState } from "react";
import { deleteLeadAction, saveLeadNoteAction, setLeadStatusAction } from "@/app/studio/sites/[id]/enquiries/actions";
import { LEAD_STATUSES } from "@/lib/tools/leads";
import { useI18n } from "./I18n";

/** Status picker for a lead, and (Starter and Pro) the owner's private note. */
export function LeadControls({ siteId, id, status, note, canNote }: { siteId: string; id: string; status: string; note: string; canNote: boolean }) {
  const { t: all } = useI18n();
  const t = all.enquiries as unknown as Record<string, string>;
  const [value, setValue] = useState(status);
  const [text, setText] = useState(note);
  const [saved, setSaved] = useState(note);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="lead-controls">
      <label className="lead-status">
        <span>{t.status}</span>
        <select
          value={value}
          onChange={async (e) => {
            const next = e.target.value;
            const before = value;
            setValue(next);
            if (!(await setLeadStatusAction(siteId, id, next).catch(() => false))) setValue(before);
          }}
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t[`st_${s}`]}
            </option>
          ))}
        </select>
      </label>
      {canNote && (
        <label className="lead-note">
          <span>{t.noteLabel}</span>
          <textarea
            rows={2}
            maxLength={2000}
            value={text}
            placeholder={t.notePlaceholder}
            onChange={(e) => setText(e.target.value)}
            onBlur={async () => {
              if (text === saved) return;
              if (await saveLeadNoteAction(siteId, id, text).catch(() => false)) setSaved(text);
            }}
          />
        </label>
      )}
      <button
        type="button"
        className="st-btn st-btn-sm st-btn-ghost lead-delete"
        disabled={deleting}
        onClick={async () => {
          if (!window.confirm(t.deleteLeadConfirm)) return;
          setDeleting(true);
          if (!(await deleteLeadAction(siteId, id).catch(() => false))) setDeleting(false);
        }}
      >
        {t.deleteLead}
      </button>
    </div>
  );
}
