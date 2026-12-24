"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moveDomainAction } from "@/app/studio/sites/[id]/domain/actions";
import { track } from "@/lib/track";
import { useI18n } from "./I18n";
import { loadRazorpay, type RazorpayFailure, type RazorpayResponse } from "./RazorpayCheckout";

export const rupees = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

/**
 * Pays for a domain name or its renewal through Razorpay. The server looks
 * the name and price up again before it opens the payment, and buys the name
 * once the payment is confirmed (lib/domains/orders.ts).
 */
function useDomainPayment(siteId: string, domain: string, shown: number, email: string) {
  const { t: all, msg } = useI18n();
  const t = all.domain;
  const router = useRouter();
  const [price, setPrice] = useState(shown);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function verify(response: RazorpayResponse, renew: boolean) {
    setNote({ ok: true, text: all.plan.rupeeVerifying });
    try {
      const res = await fetch("/api/razorpay/verify-payment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(response) });
      const json = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || !json?.ok) throw new Error("not confirmed");
      track("domain_purchase", { gateway: "razorpay", kind: renew ? "renewal" : "new" });
      setNote({ ok: true, text: (renew ? t.renewPaid : t.sellPaid).replace("{domain}", domain) });
    } catch {
      // The money was taken; Razorpay's webhook confirms it without the browser.
      setNote({ ok: true, text: t.sellPending.replace("{domain}", domain) });
    } finally {
      setDone(true);
      setBusy(false);
      router.refresh();
    }
  }

  async function pay(details: { contact: Record<string, string> } | { renew: true }) {
    const renew = "renew" in details;
    setBusy(true);
    setNote(null);
    try {
      const [Razorpay, res] = await Promise.all([
        loadRazorpay(),
        fetch("/api/razorpay/create-order", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteId, domain, price, ...details }) }),
      ]);
      const order = (await res.json().catch(() => null)) as { order_id?: string; amount?: number; currency?: string; key_id?: string; error?: string; price?: number } | null;
      if (!res.ok || !order?.order_id || !order.key_id) {
        if (order?.price) setPrice(order.price);
        setNote({ ok: false, text: order?.price ? t.sellNewPrice.replace("{price}", rupees(order.price)) : order?.error ? msg(order.error) : all.plan.checkoutFailed });
        setBusy(false);
        return;
      }
      const rzp = new Razorpay({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        name: "StacksGPT",
        description: domain,
        prefill: { email, ...("contact" in details ? { contact: details.contact.phone } : {}) },
        notes: { siteId },
        theme: { color: "#4c32b0" },
        handler: (response: RazorpayResponse) => void verify(response, renew),
        modal: {
          ondismiss: () => {
            setBusy(false);
            setNote((n) => n ?? { ok: false, text: all.plan.rupeeCancelled });
          },
        },
      });
      rzp.on("payment.failed", (r: RazorpayFailure) => setNote({ ok: false, text: all.plan.rupeeFailed.replace("{reason}", r.error?.description ?? all.plan.checkoutFailed) }));
      rzp.open();
    } catch {
      setNote({ ok: false, text: all.plan.checkoutFailed });
      setBusy(false);
    }
  }

  const message = note && (
    <p className={note.ok ? "dom-asked is-free" : "bk-err"} role={note.ok ? "status" : "alert"}>
      {note.text}
    </p>
  );
  return { price, busy, done, pay, message };
}

/** The registrant's details and the pay button. Names are registered to the customer. */
export function BuyDomain({ siteId, domain, price: shown, email }: { siteId: string; domain: string; price: number; email: string }) {
  const { t: all } = useI18n();
  const t = all.domain;
  const { price, busy, done, pay, message } = useDomainPayment(siteId, domain, shown, email);
  if (done) return message;

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, wide = false) => (
    <label className={`st-field${wide ? " is-wide" : ""}`}>
      <span>{label}</span>
      <input name={name} required maxLength={60} {...props} />
    </label>
  );
  return (
    <form
      className="dom-buy"
      onSubmit={(e) => {
        e.preventDefault();
        void pay({ contact: Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])) });
      }}
    >
      <b>{t.sellTitle.replace("{domain}", domain)}</b>
      <p>{t.sellLead}</p>
      <div className="dom-buy-fields">
        {field("firstName", t.sellFirst, { autoComplete: "given-name" })}
        {field("lastName", t.sellLast, { autoComplete: "family-name" })}
        {field("phone", t.sellPhone, { type: "tel", autoComplete: "tel", maxLength: 20 }, true)}
        {field("address1", t.sellAddress, { autoComplete: "street-address", maxLength: 120 }, true)}
        {field("city", t.sellCity, { autoComplete: "address-level2" })}
        {field("state", t.sellState, { autoComplete: "address-level1" })}
        {field("zip", t.sellPin, { inputMode: "numeric", autoComplete: "postal-code", maxLength: 6, pattern: "[1-9][0-9]{5}" })}
      </div>
      <p className="st-note">{t.sellTerms}</p>
      {message}
      <button type="submit" className="st-btn" disabled={busy}>
        {busy ? t.connecting : t.sellPay.replace("{price}", rupees(price))}
      </button>
    </form>
  );
}

/** "Renew for ₹…" on a name bought here. */
export function RenewDomain({ siteId, domain, price: shown, years, email }: { siteId: string; domain: string; price: number; years: number; email: string }) {
  const { t: all } = useI18n();
  const { price, busy, done, pay, message } = useDomainPayment(siteId, domain, shown, email);
  return (
    <>
      {!done && (
        <button type="button" className="st-btn st-btn-sm" disabled={busy} onClick={() => void pay({ renew: true })}>
          {(years > 1 ? all.domain.renewYears.replace("{n}", String(years)) : all.domain.renew).replace("{price}", rupees(price))}
        </button>
      )}
      {message}
    </>
  );
}

/** Shows the transfer code another provider needs to take the name over. */
export function MoveDomain({ domain }: { domain: string }) {
  const t = useI18n().t.domain;
  const [answer, setAnswer] = useState<{ code: string } | "wait" | "failed" | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="st-btn st-btn-ghost st-btn-sm" disabled={pending} onClick={() => start(async () => setAnswer((await moveDomainAction(domain).catch(() => null)) ?? "failed"))}>
        {pending ? t.checking : t.moveOut}
      </button>
      {answer && (
        <p className="st-note" role="status">
          {answer === "wait" ? t.moveWait : answer === "failed" ? t.moveFailed : <span>{t.moveCode} <code>{answer.code}</code></span>}
        </p>
      )}
    </>
  );
}
