import type { Metadata } from "next";
import Link from "next/link";
import { subscriptionsOpen } from "@/lib/billing/config";
import { DocPage } from "@/components/marketing/Shell";
import { LegalContact } from "@/components/marketing/LegalContact";
import { CONTACT_EMAIL, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Refund Policy | StacksGPT",
  description:
    "How refunds work for StacksGPT paid plans and credit packs: a 30-day money-back guarantee, how to stop a plan, and how to ask for a refund.",
  alternates: { canonical: siteUrl("/refund-policy") },
};

export default function RefundPolicy() {
  return (
    <DocPage title="Refund Policy" updated="26 December 2026">
      <p>
        We want you to be happy with your website. If a paid plan is not right for you, you can stop at any time and, within the
        periods below, get your money back. This policy applies to the Starter and Pro plans, paid monthly or yearly, and to AI credit
        packs and domain names bought through us. The Free plan costs nothing, so there is nothing to refund.
      </p>

      <h2>Who handles your payment</h2>
      <ul>
        <li>
          <b>In Indian rupees.</b> You buy from us, and <a href="https://razorpay.com">Razorpay</a> processes the payment. We issue
          refunds through Razorpay.
        </li>
        <li>
          <b>In any other currency.</b> Our order process is conducted by our online reseller{" "}
          <a href="https://www.paddle.com">Paddle.com</a>. Paddle.com is the Merchant of Record for these orders. Paddle takes the
          payment, sends your receipt, handles sales tax and VAT, and issues refunds. Your purchase is also covered by{" "}
          <a href="https://www.paddle.com/legal/checkout-buyer-terms-2022">Paddle’s buyer terms</a> and{" "}
          <a href="https://www.paddle.com/legal/refund-policy">Paddle’s refund policy</a>.
        </li>
      </ul>

      <h2>30-day money-back guarantee on plans</h2>
      <p>These rules are the same whichever way you paid.</p>
      <ul>
        <li>
          <b>Your first payment.</b> If you ask within 30 days of your first payment for a paid plan, we will refund it in full. You do
          not need to give a reason.
        </li>
        <li>
          <b>Later yearly payments.</b> If you pay for another year (a renewal) and ask within 30 days of that payment, we will refund it
          in full.
        </li>
        <li>
          <b>Later monthly payments.</b> If you pay for another month and ask within 14 days of that payment, we will refund that month
          in full.
        </li>
        <li>
          <b>Charged by mistake.</b> If you were charged twice, charged after you cancelled, or charged the wrong amount, we will refund
          the mistake whenever you tell us.
        </li>
      </ul>
      <p>
        Refunds are for the amount you actually paid, including any discount such as the founding offer, and including tax. When we
        refund a plan payment, the time it paid for ends and your website moves to the Free plan.{subscriptionsOpen && " If it was a subscription, we also cancel it, so you are not charged again."}
      </p>

      <h2>AI credit packs</h2>
      <ul>
        <li>
          If you ask within 30 days of buying a credit pack and have not used any of its credits, we will refund it in full.
        </li>
        <li>Once you have started using a pack’s credits, we do not refund it, except where it was charged by mistake.</li>
        <li>
          Pack credits are deleted with the website they belong to, so if you want a refund, ask before you delete the website.
        </li>
      </ul>

      <h2>Domain names</h2>
      <p>These rules are for domain names you buy through StacksGPT. The 30-day guarantee on plans does not cover them.</p>
      <ul>
        <li>
          <b>If we cannot register or renew it,</b> we refund that payment in full, without you having to ask.
        </li>
        <li>
          <b>Once it is registered or renewed,</b> we cannot refund it, because we do not get the money back ourselves. The exception is a
          payment charged by mistake.
        </li>
        <li>
          <b>If you leave us,</b> the domain stays yours, also after a plan refund. You can move it to another provider with the transfer
          code on your Domain page, once the registry’s first 60 days are over, or keep it with us and pay only its renewal.
        </li>
      </ul>

      <h2>How to ask for a refund</h2>
      <p>
        <b>If you paid in Indian rupees:</b> write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the email
        address of your StacksGPT account, and say which website and payment it is about. The payment ID from your Razorpay receipt
        helps, if you have it. We reply within two working days.
      </p>
      <p>
        <b>If you paid through Paddle:</b> go to <a href="https://paddle.net">paddle.net</a> and look up your order with the email
        address you paid with, or use the link in the receipt email from Paddle. From there you can ask for a refund and manage or
        cancel your subscription. Or write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the email address you
        paid with and, if you have it, the order number from your receipt. We reply within two working days and ask Paddle to issue
        the refund.
      </p>
      <p>
        The money goes back to the card, UPI account or bank account you paid with. It usually shows within 5 to 10 working days,
        depending on your bank.
      </p>

      <h2>Stopping a plan</h2>
      <ul>
        <li>
          <b>Paid in Indian rupees:</b>{" "}
          {subscriptionsOpen ? (
            <>
              cancel at any time on your website’s plan page or under Manage subscription in your account, or write to us. You are not
              charged again, and you keep the paid plan until the end of the time you paid for, plus 3 days’ grace. Cancelling does not
              refund a payment by itself: ask us for the refund as described above. A plan you bought with a single payment, before
              automatic renewal was available, does not renew, so there is nothing to cancel.
            </>
          ) : (
            <>
              there is nothing to cancel, because each payment covers one month or one year and does not renew by itself. If you do not
              pay again, the plan ends at the end of the time you paid for, plus 3 days’ grace.
            </>
          )}
        </li>
        <li>
          <b>Paid through Paddle:</b> you can cancel at any time, through <a href="https://paddle.net">paddle.net</a> or by writing to
          us. When you cancel without asking for a refund, you keep the paid plan until the end of the period you have paid for, and
          you are not charged again.
        </li>
      </ul>
      <p>
        Once a plan ends, or after a plan refund, your website moves to the Free plan: it stays live at its StacksGPT address with the
        “Made with StacksGPT” badge, and a connected domain stops pointing to it. Your website and its content are not deleted.
      </p>

      <h2>When we may decline</h2>
      <p>
        We may decline a refund if we see clear signs of fraud or abuse of this policy, such as repeated purchases and refunds to use
        paid features for free. Paddle may also decline refunds under its own policy where it suspects fraud.
      </p>

      <h2>Your legal rights</h2>
      <p>
        This policy adds to your rights under consumer law and does not take them away. If you are a consumer in the European Union or
        the UK, you have a legal right to cancel within 14 days of buying, as explained in Paddle’s buyer terms; our 30-day guarantee
        covers at least the same period.
      </p>

      <h2>Contact</h2>
      <LegalContact />
      <p>
        See also our <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </DocPage>
  );
}
