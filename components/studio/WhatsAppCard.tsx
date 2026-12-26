"use client";

import { useState, type ReactNode } from "react";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { SiteContent } from "@/lib/sites/content";
import { fullNumber } from "@/lib/sites/whatsapp";
import type { Place } from "@/lib/places/types";
import { useI18n } from "./I18n";

type Contact = SiteContent["contact"];

/**
 * The site's WhatsApp button, in the editor. Before it is on: one tap adds it
 * with the business's own number, which the owner sees first because not
 * every business phone is on WhatsApp. Once it is on: a switch for each of the
 * site's two round buttons, and the number behind each.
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
      <div className="ed-wa-head">
        <strong>{t.whatsappCard}</strong>
        {close}
      </div>
      <Switch
        icon={<WhatsAppIcon size={16} />}
        color="#25d366"
        label="WhatsApp"
        on
        onToggle={() => {
          onChange({ whatsapp: "", hideCall: undefined });
          onClose();
        }}
      />
      <div className="ed-wa-row">
        <label className="ed-wa-sr" htmlFor="ed-wa-number">
          {t.whatsapp}
        </label>
        {input}
      </div>
      <Switch icon={<Icon name="call" size={16} />} color="#1f6feb" label={t.whatsappCall} on={!contact.hideCall} onToggle={() => onChange({ hideCall: contact.hideCall ? undefined : true })} />
      <div className="ed-wa-row">
        <label className="ed-wa-sr" htmlFor="ed-call-number">
          {t.phone}
        </label>
        <CallNumberInput id="ed-call-number" place={place} phone={contact.phone} onChange={(phone) => onChange({ phone })} />
      </div>
      <button type="button" className="st-btn st-btn-sm" onClick={onClose}>
        {t.whatsappFinish}
      </button>
    </div>
  );
}

/**
 * The number customers call: on the call button and everywhere the website
 * shows it. Starts as the one on the business listing; emptying it, or typing
 * that one again, goes back to the listing's. Only a complete number is used.
 */
export function CallNumberInput({ id, place, phone, onChange }: { id: string; place: Place; phone: string; onChange: (phone: string) => void }) {
  const listing = place.phone || place.internationalPhone || "";
  const [value, setValue] = useState(phone || listing);
  const bad = Boolean(value.trim()) && !fullNumber(value, place);
  return (
    <input
      id={id}
      type="tel"
      inputMode="tel"
      maxLength={20}
      placeholder={listing || "+91 98765 43210"}
      value={value}
      aria-invalid={bad || undefined}
      onChange={(e) => {
        const next = e.target.value.replace(/[^+\d\s()-]/g, "");
        setValue(next);
        const full = fullNumber(next, place);
        if (!next.trim() || (full && full === fullNumber(listing, place))) onChange("");
        else if (full) onChange(next.trim());
      }}
    />
  );
}

/** One of the site's round buttons, drawn as visitors see it, on or off. */
function Switch({ icon, color, label, on, onToggle }: { icon: ReactNode; color: string; label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="ed-wa-switch" onClick={onToggle}>
      <span className="ed-wa-dot" style={{ background: color }} aria-hidden>
        {icon}
      </span>
      {label}
      <span className="ed-wa-track" aria-hidden />
    </button>
  );
}
