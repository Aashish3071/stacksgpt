"use client";

import { useState, useTransition, type FormEvent } from "react";
import { saveOwnDetailsAction } from "@/app/studio/actions";
import type { CountryOption } from "@/lib/places/own-shared";
import type { Messages } from "@/lib/i18n/messages/en";
import { OwnBusinessForm, readOwnForm, type OwnDetails } from "./OwnBusinessForm";
import { useActionError } from "./useActionError";

export function OwnDetailsEditor({ siteId, t, countries, initial }: { siteId: string; t: Messages["newSite"]; countries: CountryOption[]; initial: OwnDetails }) {
  const [pending, startTransition] = useTransition();
  const actionError = useActionError();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const details = readOwnForm(e.currentTarget);
    startTransition(async () => {
      const result = await saveOwnDetailsAction(siteId, details).catch((e) => ({ ok: false as const, message: actionError(e) }));
      setNote(result.ok ? { ok: true, text: t.detailsSaved } : { ok: false, text: result.message });
    });
  }

  return (
    <OwnBusinessForm t={t} countries={countries} initial={initial} onSubmit={onSubmit}>
      <div className="st-flow-actions">
        <button type="submit" className="st-btn" disabled={pending}>
          {t.detailsSave}
        </button>
        {note && (
          <p className={note.ok ? "st-hint" : "st-error"} role={note.ok ? "status" : "alert"}>
            {note.text}
          </p>
        )}
      </div>
    </OwnBusinessForm>
  );
}
