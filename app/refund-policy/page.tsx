import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { CONTACT_EMAIL, LEGAL_NAME, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Refund Policy | StacksGPT",
  description:
    "How refunds work for StacksGPT paid plans: a 30-day money-back guarantee, how to cancel, and how to ask for a refund through Paddle, our reseller.",
  alternates: { canonical: siteUrl("/refund-policy") },
};

export default function RefundPolicy() {
  return (
    <DocPage title="Refund Policy" updated="9 December 2026">
      <p>
        We want you to be happy with your website. If a paid plan is not right for you, you can cancel at any time and, within the
        periods below, get your money back. This policy applies to the Starter and Pro plans, paid monthly or yearly. The Free plan
        costs nothing, so there is nothing to refund.
      </p>

      <h2>Who handles your payment</h2>
      <p>
        Our order process is conducted by our online reseller <a href="https://www.paddle.com">Paddle.com</a>. Paddle.com is the
        Merchant of Record for all our orders. Paddle takes the payment, sends your receipt, handles sales tax and VAT, and issues
        refunds. Your purchase is also covered by{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms-2022">Paddle’s buyer terms</a> and{" "}
        <a href="https://www.paddle.com/legal/refund-policy">Paddle’s refund policy</a>.
      </p>

      <h2>30-day money-back guarantee</h2>
      <ul>
        <li>
          <b>Your first payment.</b> If you ask within 30 days of your first payment for a paid plan, we will refund it in full. You do
          not need to give a reason.
        </li>
        <li>
          <b>Yearly renewals.</b> If your plan renews for another year and you ask within 30 days of the renewal, we will refund that
          renewal in full.
        </li>
        <li>
          <b>Monthly renewals.</b> If your plan renews for another month and you ask within 14 days of the renewal, we will refund that
          month in full.
        </li>
        <li>
          <b>Charged by mistake.</b> If you were charged twice, charged after you cancelled, or charged the wrong amount, we will refund
          the mistake whenever you tell us.
        </li>
      </ul>
      <p>
        Refunds are for the amount you actually paid, including any discount such as the founding offer, and including tax.
      </p>

      <h2>How to ask for a refund</h2>
      <ol>
        <li>
          Go to <a href="https://paddle.net">paddle.net</a> and look up your order with the email address you paid with, or use the link
          in the receipt email from Paddle. From there you can ask for a refund and manage or cancel your subscription.
        </li>
        <li>
          Or write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the email address you paid with and, if you have
          it, the order number from your receipt. We reply within two working days and ask Paddle to issue the refund.
        </li>
      </ol>
      <p>
        Paddle returns the money to the card or account you paid with. It usually shows within 5 to 10 working days, depending on your
        bank.
      </p>

      <h2>Cancelling</h2>
      <p>
        You can cancel a paid plan at any time, through <a href="https://paddle.net">paddle.net</a> or by writing to us. When you
        cancel without asking for a refund, you keep the paid plan until the end of the period you have paid for, and you are not
        charged again. After a refund, or once a cancelled plan ends, your website moves to the Free plan: it stays live at its
        StacksGPT address with the “Made with StacksGPT” badge, and a connected domain stops pointing to it. Your website and its
        content are not deleted.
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
      <p>
        {LEGAL_NAME}, <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. See also our <Link href="/terms">Terms of Service</Link>{" "}
        and <Link href="/privacy">Privacy Policy</Link>.
      </p>
    </DocPage>
  );
}
