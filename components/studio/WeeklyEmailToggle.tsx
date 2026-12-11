"use client";

import { useState } from "react";
import { setWeeklyEmailAction } from "@/app/studio/actions";
import { useI18n } from "./I18n";

/** The switch for the Monday summary email. */
export function WeeklyEmailToggle({ siteId, on }: { siteId: string; on: boolean }) {
  const { t: all } = useI18n();
  const t = all.enquiries as unknown as Record<string, string>;
  const [value, setValue] = useState(on);
  return (
    <label className="enq-alerts">
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={async (e) => {
          const next = e.target.checked;
          setValue(next);
          if (!(await setWeeklyEmailAction(siteId, next).catch(() => false))) setValue(!next);
        }}
      />
      <span>
        <b>{t.weeklyToggle}</b>
        <small>{t.weeklyHint}</small>
      </span>
    </label>
  );
}
