"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";
import Link from "./StudioLink";

export type UnlockedFeature = { label: string; href?: string };

/**
 * After a plan is bought: what this website can do now, with a link to each
 * part that has its own page. Shown once for a plan of a website, so paying
 * for another month of the same plan does not bring it back.
 */
export function PlanUnlocked({ siteId, planId, planName, features }: { siteId: string; planId: string; planName: string; features: UnlockedFeature[] }) {
  const { t: all } = useI18n();
  const t = all.plan;
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const key = `sg_unlocked_${siteId}_${planId}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      // Private browsing: show it, it is only asked for right after paying.
    }
    setOpen(true);
  }, [siteId, planId]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;
  const close = () => setOpen(false);
  return createPortal(
    <div className="ob-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="ob-live" role="dialog" aria-modal="true" aria-labelledby="ob-plan-title">
        <button type="button" className="ob-close st-icon-btn" onClick={close} aria-label={all.onboarding.close} ref={closeRef}>
          <Icon name="close" size={18} />
        </button>
        <span className="ob-live-badge" aria-hidden>
          <Icon name="check" size={26} />
        </span>
        <h2 id="ob-plan-title">{t.unlockedTitle.replace("{plan}", planName)}</h2>
        <p className="ob-live-lead">{t.unlockedLead}</p>
        <ul className="ob-unlocked">
          {features.map((f) => (
            <li key={f.label}>
              <Icon name="check" size={16} />
              {f.href ? (
                <Link href={f.href}>
                  {f.label}
                  <Icon name="chevronRight" size={14} />
                </Link>
              ) : (
                <span>{f.label}</span>
              )}
            </li>
          ))}
        </ul>
        <div className="ob-live-actions">
          <Link className="st-btn" href={`/studio/sites/${siteId}`}>
            {t.unlockedOpen}
          </Link>
          <button type="button" className="st-btn st-btn-ghost" onClick={close}>
            {all.onboarding.close}
          </button>
        </div>
      </div>
    </div>,
    document.querySelector(".st") ?? document.body,
  );
}
