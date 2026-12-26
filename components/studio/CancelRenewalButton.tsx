"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cancelRenewalAction } from "@/app/studio/sites/[id]/plan/actions";
import { useI18n } from "./I18n";

/** Cancels a plan that renews through Razorpay, after asking once more in place. */
export function CancelRenewalButton({ siteId, planName, until }: { siteId: string; planName: string; until: string }) {
  const { t: all } = useI18n();
  const t = all.plan;
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function cancel() {
    setBusy(true);
    setFailed(false);
    const result = await cancelRenewalAction(siteId).catch(() => ({ ok: false as const }));
    setBusy(false);
    // The page then says until when the plan is paid, and this button is gone.
    if (result.ok) router.refresh();
    else setFailed(true);
  }

  if (!asking) {
    return (
      <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={() => setAsking(true)}>
        {t.cancelPlan}
      </button>
    );
  }
  return (
    <div className="st-cancel-plan" role="group" aria-label={t.cancelPlan}>
      <p>{t.cancelAsk.replace("{plan}", planName).replace("{date}", until)}</p>
      <button type="button" className="st-btn st-btn-sm st-btn-ghost st-btn-danger-ghost" disabled={busy} onClick={() => void cancel()}>
        {busy ? t.changing : t.cancelYes}
      </button>
      <button type="button" className="st-btn st-btn-sm st-btn-ghost" disabled={busy} onClick={() => setAsking(false)}>
        {t.cancelNo}
      </button>
      {failed && <p className="pub-error" role="alert">{t.checkoutFailed}</p>}
    </div>
  );
}
