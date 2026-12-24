"use client";

import type { FormEvent, ReactNode } from "react";
import type { CountryOption } from "@/lib/places/own-shared";
import type { Messages } from "@/lib/i18n/messages/en";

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
  countries,
  initial,
  onSubmit,
  children,
}: {
  t: Messages["newSite"];
  /** From ownCountries() on the server: browsers name and sort countries differently, which breaks hydration. */
  countries: CountryOption[];
  initial?: OwnDetails | null;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  /** Extra fields and the buttons, placed after the details. */
  children: ReactNode;
}) {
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
            {countries.map(({ code, name }) => (
              <option key={code} value={code}>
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
