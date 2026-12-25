"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import { withoutCheckout, type Interval, type PaidPlan } from "@/lib/billing/intent";
import { useI18n } from "./I18n";
import { PlanChooser, type PlanOffer } from "./PlanChooser";

export type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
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

export type RupeeOffer = PlanOffer & { renew: boolean };

/**
 * The plan choice for owners in India, who pay in rupees through Razorpay.
 * Each payment buys one month or one year (no automatic renewal): the
 * server makes the order, checkout.js takes the payment, and the server
 * checks Razorpay's signature before the plan changes.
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
}) {
  const { t: all } = useI18n();
  const t = all.plan;
  const router = useRouter();
  const [interval, setInterval] = useState<Interval>(initialInterval);
  const [picked, setPicked] = useState<PaidPlan>(initialPlan);
  const [paid, setPaid] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function verify(response: RazorpayResponse, plan: PaidPlan) {
    setBusy(plan);
    setNote({ ok: true, text: t.rupeeVerifying });
    try {
      const res = await fetch("/api/razorpay/verify-payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(response),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) {
        setNote({ ok: false, text: json?.error ?? t.checkoutFailed });
        return;
      }
      track("purchase", { plan, interval, gateway: "razorpay" });
      setNote({ ok: true, text: t.rupeePaid });
      setPaid(true);
      // The page then shows the new plan first, with a thank-you, instead of the plan choice.
      router.replace(`${window.location.pathname}?paid=1`);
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
        fetch("/api/razorpay/create-order", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ siteId, plan, interval }),
        }),
      ]);
      const order = (await res.json().catch(() => null)) as { order_id?: string; amount?: number; currency?: string; key_id?: string; error?: string } | null;
      if (!res.ok || !order?.order_id || !order.key_id) {
        setNote({ ok: false, text: order?.error ?? t.checkoutFailed });
        setBusy(null);
        return;
      }
      const offer = offers.find((o) => o.plan === plan);
      track("begin_checkout", { plan, interval, gateway: "razorpay" });
      const rzp = new Razorpay({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        name: "StacksGPT",
        description: `${offer?.name ?? plan} · ${interval === "monthly" ? t.monthly : t.yearly}`,
        prefill: { name, email },
        notes: { siteId },
        theme: { color: "#4c32b0" },
        handler: (response: RazorpayResponse) => void verify(response, plan),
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

  // From the pricing page: open once, then drop checkout=1 so a reload does not reopen it.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !autoOpen) return;
    opened.current = true;
    window.history.replaceState(null, "", withoutCheckout());
    if (offers.some((o) => o.plan === autoOpen)) void choose(autoOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After an upgrade the plan picked may no longer be on offer.
  const offer = offers.find((o) => o.plan === picked) ?? offers[0];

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
          actionLabel={(offer.renew ? t.rupeeRenew : t.payWith).replace("{plan}", offer.name)}
          onContinue={() => void choose(offer.plan)}
        />
      )}
      {note && (
        <p className={note.ok ? "st-plan-ok" : "pub-error"} role={note.ok ? "status" : "alert"}>
          {note.text}
        </p>
      )}
      <p className="st-plan-mor">{t.rupeeNote}</p>
    </div>
  );
}
