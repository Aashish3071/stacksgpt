"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { track } from "@/lib/track";
import type { Interval, PaidPlan } from "@/lib/billing/intent";
import { useI18n } from "./I18n";
import { PlanChooser, type PlanOffer } from "./PlanChooser";
import { useAutoCheckout } from "./useAutoCheckout";

export type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type SubscriptionResponse = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
export type RazorpayFailure = { error?: { description?: string; reason?: string } };
type RazorpayInstance = { open: () => void; on: (event: "payment.failed", cb: (r: RazorpayFailure) => void) => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

let loading: Promise<RazorpayCtor> | null = null;

/** Loads checkout.js once. */
export function loadRazorpay(): Promise<RazorpayCtor> {
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("checkout.js missing")));
    script.onerror = () => {
      loading = null;
      reject(new Error("checkout.js failed to load"));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export type RupeeOffer = PlanOffer & {
  renew: boolean;
  /** Plans that renew by themselves: the day of the first payment, when paid time is left; null when it is taken at once. */
  startsOn?: string | null;
};

/**
 * The plan choice for owners in India, who pay in rupees through Razorpay.
 * With `autopay` the server starts a subscription that renews by itself;
 * without it, an order for one month or one year. Either way checkout.js
 * takes the approval or payment, and the server checks Razorpay's signature
 * before the plan changes.
 */
export function RazorpayCheckout({
  siteId,
  name,
  email,
  offers,
  initialPlan,
  domainSoon,
  initialInterval = "monthly",
  autoOpen = null,
  autopay = false,
  current = null,
}: {
  siteId: string;
  name: string;
  email: string;
  offers: RupeeOffer[];
  /** The plan picked when the page opens. */
  initialPlan: PaidPlan;
  domainSoon: boolean;
  initialInterval?: Interval;
  /** A plan already chosen on the pricing page: its payment opens straight away. */
  autoOpen?: PaidPlan | null;
  autopay?: boolean;
  /** What the website's subscription already renews. */
  current?: { plan: PaidPlan; interval: Interval } | null;
}) {
  const { t: all } = useI18n();
  const t = all.plan;
  const router = useRouter();
  const [interval, setInterval] = useState<Interval>(initialInterval);
  const [picked, setPicked] = useState<PaidPlan>(initialPlan);
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function verify(response: RazorpayResponse | SubscriptionResponse, plan: PaidPlan, later: boolean) {
    setBusy(plan);
    setNote({ ok: true, text: t.rupeeVerifying });
    try {
      const res = await fetch(autopay ? "/api/razorpay/verify-subscription" : "/api/razorpay/verify-payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(response),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) {
        setNote({ ok: false, text: json?.error ?? t.checkoutFailed });
        return;
      }
      // A first payment that comes later is not a purchase yet.
      if (!later) track("purchase", { plan, interval, gateway: "razorpay" });
      setNote({ ok: true, text: autopay ? t.autoDone : t.rupeePaid });
      setPaid(true);
      // The page then shows the new plan first, with a thank-you, instead of the plan choice.
      router.replace(`${window.location.pathname}?paid=${autopay ? "auto" : "1"}`);
      router.refresh();
    } catch {
      setNote({ ok: false, text: t.rupeePending });
    } finally {
      setBusy(null);
    }
  }

  async function choose(plan: PaidPlan) {
    setBusy(plan);
    setNote(null);
    try {
      const [Razorpay, res] = await Promise.all([
        loadRazorpay(),
        fetch(autopay ? "/api/razorpay/create-subscription" : "/api/razorpay/create-order", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ siteId, plan, interval }),
        }),
      ]);
      const order = (await res.json().catch(() => null)) as { order_id?: string; subscription_id?: string; starts_at?: string | null; amount?: number; currency?: string; key_id?: string; error?: string } | null;
      if (!res.ok || !(order?.order_id || order?.subscription_id) || !order.key_id) {
        setNote({ ok: false, text: order?.error ?? t.checkoutFailed });
        setBusy(null);
        return;
      }
      const offer = offers.find((o) => o.plan === plan);
      track("begin_checkout", { plan, interval, gateway: "razorpay" });
      const rzp = new Razorpay({
        key: order.key_id,
        ...(order.subscription_id ? { subscription_id: order.subscription_id } : { order_id: order.order_id, amount: order.amount, currency: order.currency }),
        name: "StacksGPT",
        description: `${offer?.name ?? plan} · ${interval === "monthly" ? t.monthly : t.yearly}`,
        prefill: { name, email },
        notes: { siteId },
        theme: { color: "#4c32b0" },
        handler: (response: RazorpayResponse | SubscriptionResponse) => void verify(response, plan, Boolean(order.starts_at)),
        modal: {
          ondismiss: () => {
            setBusy(null);
            setNote((n) => n ?? { ok: false, text: t.rupeeCancelled });
          },
        },
      });
      rzp.on("payment.failed", (r) => {
        // Razorpay keeps its window open so the owner can try another way to pay.
        setNote({ ok: false, text: t.rupeeFailed.replace("{reason}", r.error?.description ?? t.checkoutFailed) });
      });
      rzp.open();
    } catch {
      setNote({ ok: false, text: t.checkoutFailed });
      setBusy(null);
    }
  }

  // From the pricing page.
  useAutoCheckout(autoOpen && offers.some((o) => o.plan === autoOpen) ? () => void choose(autoOpen) : null);

  // After an upgrade the plan picked may no longer be on offer.
  const offer = offers.find((o) => o.plan === picked) ?? offers[0];

  const isCurrent = Boolean(current && offer && current.plan === offer.plan && current.interval === interval);
  const terms = offer?.startsOn
    ? (interval === "monthly" ? t.autoLaterMonthly : t.autoLaterYearly).replace("{date}", offer.startsOn)
    : interval === "monthly" ? t.autoTodayMonthly : t.autoTodayYearly;

  return (
    <div className="st-plan-checkout">
      {/* Once paid, the plans go away, so a second tap cannot pay again. */}
      {!paid && offer && (
        <PlanChooser
          offers={offers}
          plan={offer.plan}
          interval={interval}
          onPlan={setPicked}
          onInterval={setInterval}
          domainSoon={domainSoon}
          busy={busy !== null}
          isCurrent={isCurrent}
          actionLabel={(current ? t.switchTo : offer.renew ? t.rupeeRenew : t.payWith).replace("{plan}", offer.name)}
          onContinue={() => void choose(offer.plan)}
        />
      )}
      {autopay && !paid && offer && !isCurrent && <p>{terms.replaceAll("{price}", offer[interval])}</p>}
      {note && (
        <p className={note.ok ? "st-plan-ok" : "pub-error"} role={note.ok ? "status" : "alert"}>
          {note.text}
        </p>
      )}
      <p className="st-plan-mor">{autopay ? t.autoNote : t.rupeeNote}</p>
    </div>
  );
}
