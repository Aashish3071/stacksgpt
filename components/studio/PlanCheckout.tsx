"use client";

import { track, trackOnce } from "@/lib/track";
import { useEffect, useRef, useState } from "react";
import { billingPortalAction, changePlanAction } from "@/app/studio/sites/[id]/plan/actions";
import { useI18n } from "./I18n";

type PaidPlan = "starter" | "pro";
type Interval = "monthly" | "yearly";

type PaddleGlobal = {
  Environment: { set: (env: string) => void };
  Initialize: (opts: { token: string; pwCustomer?: { id: string } }) => void;
  Checkout: { open: (opts: Record<string, unknown>) => void };
};

declare global {
  interface Window {
    Paddle?: PaddleGlobal;
  }
}

let loading: Promise<PaddleGlobal> | null = null;

/** Loads Paddle.js once and initialises it. */
function loadPaddle(environment: string, token: string, customerId: string | null): Promise<PaddleGlobal> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const ready = () => {
      const P = window.Paddle;
      if (!P) return reject(new Error("Paddle.js missing"));
      if (environment === "sandbox") P.Environment.set("sandbox");
      // pwCustomer (the Paddle customer id, ctm_…) lets Paddle Retain recognise the owner.
      P.Initialize({ token, ...(customerId ? { pwCustomer: { id: customerId } } : {}) });
      resolve(P);
    };
    if (window.Paddle) return ready();
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.async = true;
    script.onload = ready;
    script.onerror = () => {
      loading = null;
      reject(new Error("Paddle.js failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export type Offer = { plan: PaidPlan; name: string; monthly: string; yearly: string };

/**
 * Upgrade buttons on the plan page. A site without a subscription opens
 * Paddle's checkout overlay; one with a subscription switches it in place.
 * Either way the plan itself changes when Paddle's webhook arrives.
 */
export function PlanCheckout({
  siteId,
  userId,
  email,
  offers,
  prices,
  subscribed,
  hasPortal,
  environment,
  clientToken,
  discountIds,
  customerId,
  initialInterval = "monthly",
  autoOpen = null,
}: {
  siteId: string;
  userId: string;
  email: string;
  offers: Offer[];
  prices: Record<PaidPlan, Record<Interval, string>>;
  subscribed: boolean;
  hasPortal: boolean;
  environment: string;
  clientToken: string;
  /** Founding-offer discount per billing interval, when the offer is open. */
  discountIds: Record<Interval, string | null>;
  /** The site's Paddle customer id (ctm_…), once it has paid. */
  customerId: string | null;
  /** The billing period chosen on the pricing page. */
  initialInterval?: Interval;
  /** A plan chosen on the pricing page: its checkout opens straight away. */
  autoOpen?: PaidPlan | null;
}) {
  const { t: all, locale } = useI18n();
  const t = all.plan;
  const [interval, setInterval] = useState<Interval>(initialInterval);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function choose(plan: PaidPlan) {
    setBusy(plan);
    setNote(null);
    try {
      if (subscribed) {
        const result = await changePlanAction(siteId, plan, interval);
        setNote(result.ok ? { ok: true, text: t.changed } : { ok: false, text: t.checkoutFailed });
        return;
      }
      const P = await loadPaddle(environment, clientToken, customerId);
      track("begin_checkout", { plan, interval });
      P.Checkout.open({
        items: [{ priceId: prices[plan][interval], quantity: 1 }],
        customer: { email },
        customData: { siteId, userId },
        ...(discountIds[interval] ? { discountId: discountIds[interval] } : {}),
        settings: {
          displayMode: "overlay",
          theme: "light",
          locale,
          successUrl: `${window.location.origin}/studio/sites/${siteId}/plan?paid=1`,
        },
      });
    } catch {
      setNote({ ok: false, text: t.checkoutFailed });
    } finally {
      setBusy(null);
    }
  }

  // Back from a paid checkout (successUrl adds ?paid=1): one purchase event per site.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("paid") === "1") trackOnce("purchase", siteId);
  }, [siteId]);

  // Opens once, then drops the query so a reload or Back does not reopen it.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !autoOpen) return;
    opened.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    // A subscribed site switches plans in place, which charges at once: that stays a tap.
    if (!subscribed && offers.some((o) => o.plan === autoOpen)) void choose(autoOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function portal() {
    setBusy("portal");
    const result = await billingPortalAction(siteId).catch(() => ({ ok: false as const }));
    setBusy(null);
    if (result.ok && result.url) window.location.href = result.url;
    else setNote({ ok: false, text: t.checkoutFailed });
  }

  return (
    <div className="st-plan-checkout">
      {offers.length > 0 && (
        <>
          <div className="st-plan-interval" role="radiogroup" aria-label={t.billing}>
            {(["monthly", "yearly"] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={interval === k} className={interval === k ? "is-on" : ""} onClick={() => setInterval(k)}>
                {k === "monthly" ? t.monthly : t.yearly}
              </button>
            ))}
          </div>
          <div className="st-plan-offers">
            {offers.map((o) => (
              <button key={o.plan} type="button" className="st-plan-offer" disabled={busy !== null} onClick={() => void choose(o.plan)}>
                <b>{(subscribed ? t.switchTo : t.upgradeTo).replace("{plan}", o.name)}</b>
                <span>{busy === o.plan ? t.changing : interval === "monthly" ? t.perMonth.replace("{price}", o.monthly) : t.perYear.replace("{price}", o.yearly)}</span>
              </button>
            ))}
          </div>
          {discountIds[interval] && !subscribed && <p className="st-plan-founding">{t.founding}</p>}
        </>
      )}
      {hasPortal && (
        <p>
          <button type="button" className="st-btn st-btn-ghost" disabled={busy !== null} onClick={() => void portal()}>
            {t.manage}
          </button>
        </p>
      )}
      {note && (
        <p className={note.ok ? "st-plan-ok" : "pub-error"} role={note.ok ? "status" : "alert"}>
          {note.text}
        </p>
      )}
      <p className="st-plan-mor">{t.paddleNote}</p>
    </div>
  );
}
