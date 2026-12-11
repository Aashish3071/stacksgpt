"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addLeadAction } from "@/app/studio/sites/[id]/enquiries/actions";
import { useI18n } from "./I18n";

/** Adds a customer by hand: someone who phoned or walked in. */
export function AddLead({ siteId }: { siteId: string }) {
  const { t: all } = useI18n();
  const t = all.enquiries as unknown as Record<string, string>;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (!open)
    return (
      <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={() => setOpen(true)}>
        + {t.addLead}
      </button>
    );
  return (
    <form
      className="st-card lead-add"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(false);
        const ok = await addLeadAction(siteId, { name, contact, note }).catch(() => false);
        setBusy(false);
        if (!ok) return setError(true);
        setName("");
        setContact("");
        setNote("");
        setOpen(false);
        router.refresh();
      }}
    >
      <b>{t.addLead}</b>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.addName} maxLength={80} required />
      <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder={t.addContact} maxLength={120} required />
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.addNote} maxLength={1000} />
      {error && <p className="lead-error">{t.addFailed}</p>}
      <button className="st-btn st-btn-sm" disabled={busy}>
        {t.addSave}
      </button>
    </form>
  );
}
