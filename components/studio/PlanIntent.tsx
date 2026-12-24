"use client";

import Link from "@/components/studio/StudioLink";
import { useEffect, useState } from "react";
import { checkoutPath, decodeIntent, encodeIntent, INTENT_KEY, type PlanIntent } from "@/lib/billing/intent";
import { useI18n } from "./I18n";

const PLAN_NAMES = { starter: "Starter", pro: "Pro" } as const;

/** Remembers the chosen plan while a new owner builds their first website, then moves on. */
export function RememberIntent({ intent, then }: { intent: PlanIntent; then: string }) {
  useEffect(() => {
    try {
      localStorage.setItem(INTENT_KEY, encodeIntent(intent));
    } catch {
      // Private mode: the owner can still upgrade from the plan page later.
    }
    window.location.replace(then);
  }, [intent, then]);
  return null;
}

/**
 * In the editor, once the first website is built: offers the checkout for
 * the plan the owner chose on the pricing page before they had a website.
 */
export function PlanIntentNudge({ siteId, ready }: { siteId: string; ready: boolean }) {
  const { t: all } = useI18n();
  const t = all.upgrade;
  const [intent, setIntent] = useState<PlanIntent | null>(null);

  useEffect(() => {
    try {
      setIntent(decodeIntent(localStorage.getItem(INTENT_KEY)));
    } catch {
      setIntent(null);
    }
  }, []);

  if (!intent || !ready) return null;
  const forget = () => {
    try {
      localStorage.removeItem(INTENT_KEY);
    } catch {}
    setIntent(null);
  };
  const name = PLAN_NAMES[intent.plan];

  return (
    <div className="st-intent" role="status">
      <p>
        <b>{t.readyTitle}</b>
        <span>{t.readyText.replace("{plan}", name)}</span>
      </p>
      <div className="st-intent-actions">
        <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={forget}>
          {t.later}
        </button>
        <Link className="st-btn st-btn-sm" href={checkoutPath(siteId, intent)} onClick={forget}>
          {t.readyButton}
        </Link>
      </div>
    </div>
  );
}
