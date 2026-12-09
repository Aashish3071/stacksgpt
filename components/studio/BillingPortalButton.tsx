"use client";

import { useState } from "react";
import { billingPortalAction } from "@/app/studio/sites/[id]/plan/actions";
import { useI18n } from "./I18n";

/** Opens Paddle's portal for this site's subscription: invoices, card, cancelling. */
export function BillingPortalButton({ siteId }: { siteId: string }) {
  const { t: all } = useI18n();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button"
        className="st-btn st-btn-sm st-btn-ghost"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const result = await billingPortalAction(siteId).catch(() => ({ ok: false as const }));
          if (result.ok && result.url) window.location.href = result.url;
          else {
            setBusy(false);
            setFailed(true);
          }
        }}
      >
        {busy ? all.plan.changing : all.plan.manage}
      </button>
      {failed && (
        <span className="pub-error" role="alert">
          {all.plan.checkoutFailed}
        </span>
      )}
    </>
  );
}
