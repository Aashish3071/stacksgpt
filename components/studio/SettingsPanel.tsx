"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { groupedCategories } from "@/lib/sites/categories";
import type { CategoryId, SiteContent } from "@/lib/sites/content";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import type { Place } from "@/lib/places/types";
import { whatsappNumber } from "@/lib/sites/live";
import { CallNumberInput } from "./WhatsAppCard";
import { DeleteSiteDialog } from "./SiteMenu";
import Link from "./StudioLink";
import { useI18n } from "./I18n";
import { choosePath } from "@/lib/billing/intent";

/**
 * The few settings that are not a design or wording change, so they stay
 * outside the AI: the type of business, the language of the page's own
 * labels, the WhatsApp number, and deleting the site. Everything else is changed by asking the AI.
 */

type Props = {
  siteId: string;
  siteName: string;
  addressLabel: string | null;
  content: SiteContent;
  category: CategoryId;
  update: (fn: (draft: SiteContent) => void) => void;
  changeCategory: (id: CategoryId) => void;
  onClose: () => void;
  /** Set for a business with no Google listing: its details are edited on their own page. */
  ownDetails?: boolean;
  place: Place;
  /** The plan shows the WhatsApp button on the site (Starter and Pro). */
  whatsappButton: boolean;
};

export function SettingsPanel({ siteId, siteName, addressLabel, content, category, update, changeCategory, onClose, ownDetails = false, place, whatsappButton }: Props) {
  const { t: all, base } = useI18n();
  const t = all.manual;
  const whatsapp = content.contact.whatsapp;
  const badNumber = Boolean(whatsapp.trim()) && !whatsappNumber(whatsapp);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="ed-settings">
      <div className="ed-settings-head">
        <h2>{all.comment.settings}</h2>
        <button type="button" className="st-icon-btn" onClick={onClose} aria-label={all.comment.close}>
          <Icon name="close" size={16} />
        </button>
      </div>
      {ownDetails && (
        <p className="ed-field">
          <a className="st-btn st-btn-sm st-btn-ghost" href={`/studio/sites/${siteId}/details`}>
            {t.editDetails}
          </a>
        </p>
      )}
      <label className="ed-field">
        <span className="ed-label">{t.businessType}</span>
        <select value={category} onChange={(e) => changeCategory(e.target.value as CategoryId)}>
          {groupedCategories().map(({ group, items }) => (
            <optgroup key={group} label={base.categoryGroups[group]}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>
                  {base.categories[c.id].label}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="ed-field">
        <span className="ed-label">{t.websiteLanguage}</span>
        <select
          value={siteLanguage(content)}
          onChange={(e) => {
            const value = e.target.value;
            if (isLanguage(value)) update((d) => void (d.language = value));
          }}
        >
          {LANGUAGE_IDS.map((id) => (
            <option key={id} value={id}>
              {LANGUAGES[id].native}
              {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
            </option>
          ))}
        </select>
        <span className="ed-hint">{t.languageHint}</span>
      </label>
      <label className="ed-field" htmlFor="ed-settings-phone">
        <span className="ed-label">{t.phone}</span>
        <CallNumberInput id="ed-settings-phone" place={place} phone={content.contact.phone} onChange={(phone) => update((d) => void (d.contact.phone = phone))} />
        {!ownDetails && place.phone && <span className="ed-hint">{t.phoneHint.replace("{phone}", place.phone)}</span>}
      </label>
      {whatsappButton ? (
        <label className="ed-field">
          <span className="ed-label">{t.whatsapp}</span>
          <input
            type="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="+91 98765 43210"
            value={whatsapp}
            aria-invalid={badNumber || undefined}
            // Only the characters a saved number may have (SiteContentSchema).
            onChange={(e) => {
              const value = e.target.value.replace(/[^+\d\s()-]/g, "");
              update((d) => void (d.contact.whatsapp = value));
            }}
          />
          <span className="ed-hint">{t.whatsappHint}</span>
        </label>
      ) : (
        <p className="ed-field">
          <span className="ed-label">{t.whatsapp}</span>
          <Link className="ed-hint" href={choosePath(siteId, { plan: "starter", interval: "monthly" })}>
            {all.plan.whatsappLocked}
          </Link>
        </p>
      )}
      <button type="button" className="ed-delete" onClick={() => setDeleting(true)}>
        <Icon name="trash" size={15} />
        {t.deleteButton}
      </button>
      {deleting && <DeleteSiteDialog siteId={siteId} name={siteName} addressLabel={addressLabel} onClose={() => setDeleting(false)} />}
    </div>
  );
}
