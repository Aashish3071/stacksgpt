"use client";

import { useMemo, type FormEvent, type ReactNode } from "react";
import { OWN_COUNTRIES_FIRST } from "@/lib/places/own-shared";
import type { Messages } from "@/lib/i18n/messages/en";

/** Countries in the form: the launch markets first, then the rest by name. */
const COUNTRIES = [
  "ae", "au", "at", "bd", "be", "bh", "br", "ca", "ch", "cz", "de", "dk", "eg", "es", "fi", "fr", "gb", "gr", "hk", "id", "ie", "il", "in", "it",
  "jp", "ke", "kw", "lk", "my", "mx", "ng", "nl", "no", "np", "nz", "om", "ph", "pk", "pl", "pt", "qa", "ro", "sa", "se", "sg", "th", "tr", "us", "vn", "za",
];

export type OwnDetails = {
  name: string;
  typeLabel?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  phone?: string | null;
  website?: string | null;
  summary?: string | null;
  hours?: string[] | null;
};

/** Reads the form into the shape the server checks (lib/places/own-shared.ts). */
export function readOwnForm(form: HTMLFormElement) {
  const data = new FormData(form);
  const get = (k: string) => String(data.get(k) ?? "");
  return {
    name: get("name"),
    typeLabel: get("typeLabel"),
    address: get("address"),
    city: get("city"),
    country: get("country"),
    phone: get("phone"),
    website: get("website"),
    summary: get("summary"),
    hours: get("hours"),
  };
}

/**
 * The details of a business that has no Google listing: used to build its
 * website ("Describe your business") and to change them later.
 */
export function OwnBusinessForm({
  t,
  locale,
  initial,
  onSubmit,
  children,
}: {
  t: Messages["newSite"];
  locale: string;
  initial?: OwnDetails | null;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Extra fields and the buttons, placed after the details. */
  children: ReactNode;
}) {
  const countries = useMemo(() => {
    let names: Intl.DisplayNames | null = null;
    try {
      names = new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      names = null;
    }
    const label = (c: string) => names?.of(c.toUpperCase()) ?? c.toUpperCase();
    const first = OWN_COUNTRIES_FIRST.map((c) => ({ c, name: label(c) }));
    const rest = COUNTRIES.filter((c) => !(OWN_COUNTRIES_FIRST as readonly string[]).includes(c))
      .map((c) => ({ c, name: label(c) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale));
    return [...first, ...rest];
  }, [locale]);

  return (
    <form className="st-own-form" onSubmit={onSubmit}>
      <label className="ed-field">
        <span className="ed-label">{t.ownName}</span>
        <input name="name" required minLength={2} maxLength={120} defaultValue={initial?.name ?? ""} autoComplete="organization" />
      </label>
      <label className="ed-field">
        <span className="ed-label">{t.ownWhat}</span>
        <input name="typeLabel" maxLength={80} defaultValue={initial?.typeLabel ?? ""} placeholder={t.ownWhatHint} />
      </label>
      <div className="st-own-row">
        <label className="ed-field">
          <span className="ed-label">{t.ownCity}</span>
          <input name="city" required minLength={2} maxLength={80} defaultValue={initial?.city ?? ""} autoComplete="address-level2" />
        </label>
        <label className="ed-field">
          <span className="ed-label">{t.ownCountry}</span>
          <select name="country" required defaultValue={initial?.country ?? ""}>
            <option value="" disabled>
              {t.ownCountryChoose}
            </option>
            {countries.map(({ c, name }) => (
              <option key={c} value={c}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="ed-field">
        <span className="ed-label">
          {t.ownAddress} <small>{t.ownOptional}</small>
        </span>
        <input name="address" maxLength={200} defaultValue={initial?.address ?? ""} autoComplete="street-address" />
      </label>
      <div className="st-own-row">
        <label className="ed-field">
          <span className="ed-label">{t.ownPhone}</span>
          <input name="phone" type="tel" maxLength={40} defaultValue={initial?.phone ?? ""} autoComplete="tel" />
        </label>
        <label className="ed-field">
          <span className="ed-label">
            {t.ownWebsite} <small>{t.ownOptional}</small>
          </span>
          <input name="website" maxLength={200} defaultValue={initial?.website ?? ""} placeholder="www.…" autoComplete="url" />
        </label>
      </div>
      <label className="ed-field">
        <span className="ed-label">{t.ownSummary}</span>
        <textarea name="summary" rows={3} maxLength={600} defaultValue={initial?.summary ?? ""} placeholder={t.ownSummaryHint} />
      </label>
      <label className="ed-field">
        <span className="ed-label">
          {t.ownHours} <small>{t.ownOptional}</small>
        </span>
        <textarea name="hours" rows={3} maxLength={600} defaultValue={(initial?.hours ?? []).join("\n")} placeholder={t.ownHoursHint} />
      </label>
      {children}
    </form>
  );
}
