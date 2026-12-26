"use client";

import { useState } from "react";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { SiteContent } from "@/lib/sites/content";
import { fullNumber } from "@/lib/sites/whatsapp";
import type { Place } from "@/lib/places/types";
import { useI18n } from "./I18n";

type Contact = SiteContent["contact"];

/**
 * The site's WhatsApp button, in the editor. Before it is on: one tap adds it
 * with the business's own number, which the owner sees first because not
 * every business phone is on WhatsApp. Once it is on: the number, whether the
 * call button stays beside it, and a way to take it off again.
 */
export function WhatsAppCard({ place, contact, suggested, onChange, onClose }: { place: Place; contact: Contact; suggested?: string; onChange: (contact: Partial<Contact>) => void; onClose: () => void }) {
  const { t: all } = useI18n();
  const t = all.manual;
  const on = Boolean(contact.whatsapp.trim());
  const [value, setValue] = useState(contact.whatsapp || suggested || "");
  const number = fullNumber(value, place);
  const close = (
    <button type="button" className="st-icon-btn" onClick={onClose} aria-label={all.comment.close}>
      <Icon name="close" size={14} />
    </button>
  );
  const input = (
    <input
      id="ed-wa-number"
      type="tel"
      inputMode="tel"
      maxLength={20}
      placeholder="+91 98765 43210"
      value={value}
      aria-invalid={(on && !number) || undefined}
      onChange={(e) => {
        const next = e.target.value.replace(/[^+\d\s()-]/g, "");
        setValue(next);
        // Once the button is on, a complete new number is used straight away.
        const full = on ? fullNumber(next, place) : undefined;
        if (full) onChange({ whatsapp: full });
      }}
    />
  );

  if (!on) {
    return (
      <form
        className="ed-wa"
        onSubmit={(e) => {
          e.preventDefault();
          if (number) onChange({ whatsapp: number });
        }}
      >
        <div className="ed-wa-head">
          <WhatsAppIcon size={18} />
          <label htmlFor="ed-wa-number">{t.whatsappPrompt}</label>
          {close}
        </div>
        <div className="ed-wa-row">
          {input}
          <button type="submit" className="st-btn st-btn-sm" disabled={!number}>
            {t.whatsappPromptAdd}
          </button>
        </div>
        <p className="ed-hint">{t.whatsappPromptHint}</p>
      </form>
    );
  }

  return (
    <div className="ed-wa">
      <div className="ed-wa-head" role="status">
        <WhatsAppIcon size={18} />
        <strong>{t.whatsappOn}</strong>
        {close}
      </div>
      <label className="ed-wa-field" htmlFor="ed-wa-number">
        {t.whatsapp}
      </label>
      <div className="ed-wa-row">{input}</div>
      <label className="ed-wa-check">
        <input type="checkbox" checked={!contact.hideCall} onChange={(e) => onChange({ hideCall: e.target.checked ? undefined : true })} />
        <span>
          {t.whatsappKeepCall}
          <small>{t.whatsappKeepCallHint}</small>
        </span>
      </label>
      <div className="ed-wa-foot">
        <button
          type="button"
          className="st-link-btn"
          onClick={() => {
            onChange({ whatsapp: "", hideCall: undefined });
            onClose();
          }}
        >
          {t.whatsappRemove}
        </button>
        <button type="button" className="st-btn st-btn-sm" onClick={onClose}>
          {t.whatsappFinish}
        </button>
      </div>
    </div>
  );
}
