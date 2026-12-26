"use client";

import { useState } from "react";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import { fullNumber } from "@/lib/sites/whatsapp";
import type { Place } from "@/lib/places/types";
import { useI18n } from "./I18n";

/**
 * Shown above the chat while the plan includes the WhatsApp button but the
 * site has no number for it. The business's own number is filled in, so one
 * tap adds the button; the owner sees the number first, because not every
 * business phone is on WhatsApp.
 */
export function WhatsAppPrompt({ place, suggested, onAdd, onClose }: { place: Place; suggested?: string; onAdd: (number: string) => void; onClose: () => void }) {
  const { t: all } = useI18n();
  const t = all.manual;
  const [value, setValue] = useState(suggested ?? "");
  const number = fullNumber(value, place);
  return (
    <form
      className="ed-wa"
      onSubmit={(e) => {
        e.preventDefault();
        if (number) onAdd(number);
      }}
    >
      <div className="ed-wa-head">
        <WhatsAppIcon size={18} />
        <label htmlFor="ed-wa-number">{t.whatsappPrompt}</label>
        <button type="button" className="st-icon-btn" onClick={onClose} aria-label={all.comment.close}>
          <Icon name="close" size={14} />
        </button>
      </div>
      <div className="ed-wa-row">
        <input id="ed-wa-number" type="tel" inputMode="tel" maxLength={20} placeholder="+91 98765 43210" value={value} onChange={(e) => setValue(e.target.value.replace(/[^+\d\s()-]/g, ""))} />
        <button type="submit" className="st-btn st-btn-sm" disabled={!number}>
          {t.whatsappPromptAdd}
        </button>
      </div>
      <p className="ed-hint">{t.whatsappPromptHint}</p>
    </form>
  );
}
