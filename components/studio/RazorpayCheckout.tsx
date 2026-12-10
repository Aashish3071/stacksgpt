"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Plan = "starter" | "pro";
type Interval = "monthly" | "yearly";
type Quote = { amount: number; currency: string };
type Payment = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
type Checkout = { open(): void; on(event: "payment.failed", handler: () => void): void };
declare global {
  interface Window { Razorpay?: new (options: Record<string, unknown>) => Checkout }
}
let script: Promise<void> | null = null;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!script) script = new Promise<void>((resolve, reject) => {
    const element = document.createElement("script");
    element.src = "https://checkout.razorpay.com/v1/checkout.js";
    element.onload = () => window.Razorpay ? resolve() : reject(new Error("Checkout unavailable."));
    element.onerror = () => { script = null; reject(new Error("Could not load payment checkout.")); };
    document.head.appendChild(element);
  });
  return script;
}

export function RazorpayCheckout({ siteId, email, existing }: {
  siteId: string; email: string; existing: { plan: string; interval: string; status: string; until: string | null } | null;
}) {
  const router = useRouter();
  const [plan, setPlan] = useState<Plan>(existing?.plan === "pro" ? "pro" : "starter");
  const [interval, setInterval] = useState<Interval>(existing?.interval === "yearly" ? "yearly" : "monthly");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const ongoing = existing && !["cancelled", "completed", "expired"].includes(existing.status);

  async function request(action: string, extra: Record<string, unknown> = {}) {
    const response = await fetch("/api/razorpay", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, siteId, plan, interval, ...extra }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Payment request failed.");
    return result;
  }

  useEffect(() => {
    let active = true;
    setQuote(null);
    setNote("");
    request("quote").then((result) => { if (active) setQuote(result); })
      .catch((error) => { if (active) setNote(error.message); });
    return () => { active = false; };
    // Each quote belongs to exactly the selection displayed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, interval, siteId]);

  async function pay() {
    if (!quote) return;
    setBusy(true);
    setNote("");
    try {
      await loadCheckout();
      const subscription = await request("create");
      if (subscription.amount !== quote.amount || subscription.currency !== quote.currency) throw new Error("The price changed. Please reload before paying.");
      const modal = new window.Razorpay!({
        key: subscription.key_id, subscription_id: subscription.subscription_id, name: "StacksGPT",
        description: plan + " · " + interval, prefill: { email },
        handler: async (payment: Payment) => {
          try {
            await request("verify", payment);
            setNote("Payment received. Your plan updates when the subscription payment is confirmed.");
            router.refresh();
          } catch (error) { setNote((error as Error).message); }
          finally { setBusy(false); }
        },
        modal: { ondismiss: () => { setBusy(false); setNote("Checkout closed. Use Refresh payment status if you completed a payment."); } },
        theme: { color: "#5740b3" },
      });
      modal.on("payment.failed", () => { setBusy(false); setNote("Payment failed. You can try again."); });
      modal.open();
    } catch (error) {
      setBusy(false);
      setNote((error as Error).message);
    }
  }

  async function manage(action: "refresh" | "cancel") {
    if (action === "cancel" && !window.confirm("Stop future Razorpay renewals? Access continues until the paid period ends.")) return;
    setBusy(true);
    try {
      await request(action);
      setNote(action === "cancel" ? "Future renewals stopped. Your paid access continues until its end date." : "Payment status refreshed.");
      router.refresh();
    } catch (error) { setNote((error as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <section className="st-card st-acct-card">
      <h2>Razorpay billing</h2>
      {existing && <p>Subscription {existing.status}{existing.until ? " · Paid through " + new Date(existing.until).toLocaleDateString() : ""}</p>}
      {(!ongoing || existing?.status === "created") && <>
        <p><label>Plan <select value={plan} disabled={busy} onChange={(e) => setPlan(e.target.value as Plan)}>
          <option value="starter">Starter</option><option value="pro">Pro</option>
        </select></label></p>
        <p><label>Billing period <select value={interval} disabled={busy} onChange={(e) => setInterval(e.target.value as Interval)}>
          <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
        </select></label></p>
        {quote && <p>{new Intl.NumberFormat(undefined, { style: "currency", currency: quote.currency }).format(quote.amount / 100)} per {interval === "monthly" ? "month" : "year"}. Renews automatically. Review taxes and charges in checkout.</p>}
        <button className="st-btn" type="button" disabled={busy || !quote} onClick={() => void pay()}>Pay with Razorpay</button>
      </>}
      {ongoing && <button className="st-btn st-btn-ghost" type="button" disabled={busy} onClick={() => void manage("cancel")}>Stop renewals</button>}
      {existing && <button className="st-btn st-btn-ghost" type="button" disabled={busy} onClick={() => void manage("refresh")}>Refresh payment status</button>}
      {note && <p role="status">{note}</p>}
    </section>
  );
}
