"use client";

import { useMemo, useState, useTransition } from "react";
import { saveListingAction } from "@/app/studio/sites/[id]/directory/actions";
import { Icon } from "@/components/ui/Icon";
import { COUNTRY_CODES, countryName, type ListingInput } from "@/lib/directory/core";
import { useI18n } from "./I18n";

/** The owner's profile in the public directory: on or off, name, place and one line. */
export function DirectoryForm({ siteId, initial, publicUrl }: { siteId: string; initial: ListingInput; publicUrl: string | null }) {
  const [form, setForm] = useState<ListingInput>(initial);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const { t: all, locale } = useI18n();
  const t = all.directory;

  const countries = useMemo(
    () => COUNTRY_CODES.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) => a.name.localeCompare(b.name, locale)),
    [locale],
  );

  const set = <K extends keyof ListingInput>(key: K, value: ListingInput[K]) => {
    setState("idle");
    setForm((f) => ({ ...f, [key]: value }));
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveListingAction(siteId, form);
      setState(result.ok ? "saved" : "error");
    });
  };

  return (
    <form className="st-card st-dom-card st-dir-form" onSubmit={save}>
      <label className="st-dir-toggle">
        <input type="checkbox" checked={form.listed} onChange={(e) => set("listed", e.target.checked)} />
        <span>{t.listed}</span>
      </label>
      {!form.listed && <p className="st-note">{t.hidden}</p>}

      <label className="st-field ed-field">
        <span>{t.name}</span>
        <input value={form.name} maxLength={80} required onChange={(e) => set("name", e.target.value)} />
      </label>
      <div className="st-dir-row">
        <label className="st-field ed-field">
          <span>{t.city}</span>
          <input value={form.city} maxLength={60} required autoComplete="address-level2" onChange={(e) => set("city", e.target.value)} />
        </label>
        <label className="st-field ed-field">
          <span>{t.country}</span>
          <select value={form.country} required onChange={(e) => set("country", e.target.value)}>
            <option value="">{t.chooseCountry}</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="st-field ed-field">
        <span>{t.area}</span>
        <input value={form.area} maxLength={60} onChange={(e) => set("area", e.target.value)} />
      </label>
      <label className="st-field ed-field">
        <span>{t.summary}</span>
        <textarea value={form.summary} maxLength={160} rows={2} onChange={(e) => set("summary", e.target.value)} />
        <small className="st-note">{t.summaryHint}</small>
      </label>

      <p className="st-lang-actions">
        <button type="submit" className="st-btn" disabled={pending}>
          {pending ? t.saving : t.save}
        </button>
        {state === "saved" && (
          <span className="pub-synced" role="status">
            <Icon name="check" size={15} />
            {t.saved}
          </span>
        )}
        {publicUrl && form.listed && (
          <a className="st-btn st-btn-ghost" href={publicUrl} target="_blank" rel="noreferrer">
            {t.view}
            <Icon name="external" size={14} />
          </a>
        )}
      </p>
      {state === "error" && (
        <p className="pub-error" role="alert">
          {t.failed}
        </p>
      )}
    </form>
  );
}
