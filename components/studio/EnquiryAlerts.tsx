"use client";

import { useState } from "react";
import { setEnquiryEmailsAction } from "@/app/studio/actions";
import { useI18n } from "./I18n";

/** The switch for emailing the owner each new enquiry. */
export function EnquiryAlerts({ siteId, on, email }: { siteId: string; on: boolean; email: string }) {
  const { t: all } = useI18n();
  const t = all.enquiries;
  const [value, setValue] = useState(on);
  const [saved, setSaved] = useState(false);
  return (
    <label className="enq-alerts">
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={async (e) => {
          const next = e.target.checked;
          setValue(next);
          setSaved(false);
          const ok = await setEnquiryEmailsAction(siteId, next).catch(() => false);
          if (ok) setSaved(true);
          else setValue(!next);
        }}
      />
      <span>
        <b>{t.emailToggle}</b>
        <small>
          {t.emailHint.replace("{email}", email)}
          {saved ? ` · ${t.saved}` : ""}
        </small>
      </span>
    </label>
  );
}
