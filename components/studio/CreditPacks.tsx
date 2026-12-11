"use client";

import { useState } from "react";
import { track } from "@/lib/track";
import { useI18n } from "./I18n";
import { loadRazorpay, type RazorpayFailure, type RazorpayResponse } from "./RazorpayCheckout";

/**
 * Buy buttons for AI credit packs (lib/plans.ts CREDIT_PACKS), on the
 * credits-used-up card. Packs are priced in rupees and paid through
 * Razorpay as one-off payments: the server makes the order from the price
 * list, checkout.js takes the payment, and the server checks Razorpay's
 * signature before the credits are added. `onPaid` reloads the credit count.
 */
export function CreditPacks({
  siteId,
  packs,
  on,
  onPaid,
}: {
  siteId: string;
  packs: { credits: number; price: string }[];
  on: boolean;
  onPaid: () => void;
}) {
  const { t: all } = useI18n();
  const t = all.chat;
  const [busy, setBusy] = useState<number | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function verify(response: RazorpayResponse, credits: number) {
    setNote({ ok: true, text: t.packPaying });
    try {
      const res = await fetch("/api/razorpay/verify-payment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(response),
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !json?.ok) {
        setNote({ ok: false, text: json?.error ?? t.packError });
        return;
      }
      track("credits_purchase", { credits, gateway: "razorpay" });
      setNote({ ok: true, text: t.packPaid.replace("{credits}", String(credits)) });
      onPaid();
    } catch {
      setNote({ ok: false, text: t.packError });
    } finally {
      setBusy(null);
    }
  }

  async function buy(credits: number, price: string) {
    setBusy(credits);
    setNote(null);
    try {
      const [Razorpay, res] = await Promise.all([
        loadRazorpay(),
        fetch("/api/razorpay/create-order", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ siteId, pack: credits }),
        }),
      ]);
      const order = (await res.json().catch(() => null)) as { order_id?: string; amount?: number; currency?: string; key_id?: string; error?: string } | null;
      if (!res.ok || !order?.order_id || !order.key_id) {
        setNote({ ok: false, text: order?.error ?? t.packError });
        setBusy(null);
        return;
      }
      const rzp = new Razorpay({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        name: "StacksGPT",
        description: t.pack.replace("{credits}", String(credits)).replace("{price}", price),
        notes: { siteId },
        theme: { color: "#4c32b0" },
        handler: (response: RazorpayResponse) => void verify(response, credits),
        modal: {
          ondismiss: () => {
            setBusy(null);
            setNote((n) => n ?? { ok: false, text: t.packCancelled });
          },
        },
      });
      rzp.on("payment.failed", (r: RazorpayFailure) => {
        // Razorpay keeps its window open so the owner can try another way to pay.
        setNote({ ok: false, text: t.packFailed.replace("{reason}", r.error?.description ?? t.packError) });
      });
      rzp.open();
    } catch {
      setNote({ ok: false, text: t.packError });
      setBusy(null);
    }
  }

  if (!packs.length) return null;
  return (
    <>
      {packs.map((p) =>
        on ? (
          <button key={p.credits} type="button" className="st-btn st-btn-sm st-btn-ghost chat-pack-buy" disabled={busy !== null} onClick={() => void buy(p.credits, p.price)}>
            {t.pack.replace("{credits}", String(p.credits)).replace("{price}", p.price)}
          </button>
        ) : (
          <span key={p.credits} className="chat-pack">
            {t.pack.replace("{credits}", String(p.credits)).replace("{price}", p.price)}
            <small>{t.packSoon}</small>
          </span>
        ),
      )}
      {note && (
        <p className={`chat-pack-note${note.ok ? "" : " is-error"}`} role={note.ok ? "status" : "alert"}>
          {note.text}
        </p>
      )}
    </>
  );
}
