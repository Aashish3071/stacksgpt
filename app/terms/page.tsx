import type { Metadata } from "next";
import Link from "next/link";
import { subscriptionsOpen } from "@/lib/billing/config";
import { DocPage } from "@/components/marketing/Shell";
import { LegalContact } from "@/components/marketing/LegalContact";
import { LEGAL_NAME, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Terms of Service | StacksGPT",
  description:
    "The rules for using StacksGPT to build and publish a business website: your responsibilities, payments and renewals, Google Maps content and removals.",
  alternates: { canonical: siteUrl("/terms") },
};

export default function Terms() {
  return (
    <DocPage title="Terms of Service" updated="25 December 2026">
      <p>
        These terms apply when you use StacksGPT to build or publish a website. StacksGPT is run by {LEGAL_NAME} (“we”, “us”), and
        these terms are an agreement between you and us. By signing in or continuing to use StacksGPT, you agree to them. If you use
        StacksGPT for a business, you agree to them for that business too.
      </p>

      <h2>Your business and your website</h2>
      <ul>
        <li>Only build a website for a business you own or are allowed to represent.</li>
        <li>
          You are responsible for what your website says. Check it before you publish, including text written by the AI editor, which
          can make mistakes.
        </li>
        <li>Keep your sign-in secure, whether you use a Google account or links sent to your email. You are responsible for what happens in your account.</li>
      </ul>

      <h2>What is not allowed</h2>
      <p>Do not use StacksGPT to:</p>
      <ul>
        <li>pretend to be another business or person, or publish a website for a business without permission;</li>
        <li>publish false, misleading, unlawful, hateful or harmful content, or anything that infringes someone else’s rights;</li>
        <li>send spam, collect other people’s data, or spread malware;</li>
        <li>overload, probe or get around the limits and security of the service.</li>
      </ul>

      <h2>Google Maps content</h2>
      <p>
        Your website shows details from your Google Maps listing, such as your address, opening hours, photos and reviews. This content
        belongs to Google and its contributors, is shown live from Google, and is subject to the{" "}
        <a href="https://maps.google.com/help/terms_maps/">Google Maps/Google Earth Additional Terms of Service</a> and the{" "}
        <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. To change it, update your Google Business Profile.
      </p>

      <h2>AI-written content</h2>
      <p>
        The AI editor writes and changes text and pictures based on your listing and your requests. It can make mistakes, so check
        what it writes before you publish. You are responsible for what you ask it to do and for what you publish. We may refuse
        requests, or remove content, that break these terms.
      </p>

      <h2>Your content</h2>
      <p>
        You keep the rights to the words and details you add. You let us store, show and publish them so we can run your website. You
        can delete them at any time.
      </p>

      <h2>Removing websites</h2>
      <p>
        We may take a website offline, or suspend or close an account, if it seriously or repeatedly breaks these terms, if a payment is
        not made, if it puts the security of the service or other people at risk, if we receive a credible report about it, or if the
        law requires it. Where we can, we will tell you why. Anyone can <Link href="/report">report a website</Link>.
      </p>

      <h2>Paid plans and payment</h2>
      <p>
        The Free plan costs nothing. The Starter and Pro plans are paid monthly or yearly in advance, at the price shown on our{" "}
        <Link href="/pricing">pricing page</Link> when you pay. How you pay, and whether your plan renews by itself, depends on where
        you are.
      </p>
      <p>
        Showing your website on your own domain is part of Pro and of Starter paid yearly. Plans do not include the domain name itself. If you want your own, you buy it from a domain provider or, where we offer it, through us. Either way it stays yours.
      </p>
      <h3>Domain names bought through StacksGPT</h3>
      <p>
        Where we offer it, you can also buy a domain name through us, paid separately from your plan. We register it in your name with
        the details you give and manage it for you through our hosting provider, Vercel. These details must be correct. You may have to
        confirm your email address within 15 days, or the domain can be paused.
      </p>
      <ul>
        <li>
          <b>The domain is yours,</b> whatever plan you are on and even if you stop using StacksGPT. Your Domain page gives you the
          transfer code to move it to another provider. Registries do not allow this in the first 60 days after a domain is registered.
        </li>
        <li>
          If you leave a paid plan, you can move the domain, or keep it with us and pay only its renewal. A domain shows your website
          only while you are on a plan that includes your own domain.
        </li>
        <li>Each payment covers the time shown when you pay. We show the first price and the later renewal price before you buy.</li>
        <li>
          A domain does not renew by itself. We email you before it ends, and renew it once you have paid. If you do not renew it or
          move it in time, it expires, stops working, and someone else may be able to register it.
        </li>
        <li>
          If we cannot register or renew it, we refund that payment in full. Once it is registered or renewed, it cannot be refunded;
          see our <Link href="/refund-policy">refund policy</Link>.
        </li>
      </ul>

      <h3>Paying in Indian rupees (Razorpay)</h3>
      <p>
        If you pay in Indian rupees, you buy the plan from us, and Razorpay processes the payment (UPI, cards or net banking).
      </p>
      <ul>
        {subscriptionsOpen ? (
          <>
            <li>
              Your plan is a subscription. You approve automatic payments once, by UPI Autopay, card or bank mandate, and Razorpay then
              takes the price shown at checkout at the start of every month or year until you cancel.
            </li>
            <li>
              You can cancel at any time on your website’s plan page or under Manage subscription. You are not charged again, and you
              keep the plan until the end of the time you have paid for.
            </li>
            <li>
              If a payment fails, Razorpay tries again and we email you. Your paid features keep working for 3 days after the paid time
              ends. If it is still not paid, your website moves to the Free plan. If Razorpay gives up on the payment, the subscription
              ends and you are not charged for the time you did not have.
            </li>
            <li>
              If you change plan, or go from monthly to yearly or back, the time you have already paid for is converted at the two plans’
              prices, and the first payment for the new plan is taken when that time is over. With less than two days left, it is taken
              at once and the time left is added on.
            </li>
            <li>
              When the first payment is later, Razorpay may take a small amount to check your account or card. It gives this back.
            </li>
            <li>
              If we change our prices, a subscription you already have keeps its price. We cannot charge you more unless you approve a new
              subscription.
            </li>
            <li>
              Plans bought with a single payment, before automatic renewal was available, do not renew by themselves. We email you before
              the paid time ends.
            </li>
          </>
        ) : (
          <>
            <li>
              Each payment covers one month or one year of the plan. It does not renew by itself, and we never charge you again
              automatically.
            </li>
            <li>
              We email you a reminder 7 days before your paid time ends and again the day before. To keep the plan, pay again from your
              website’s plan page. If you pay before the time ends, the new period is added on to the time you have left.
            </li>
            <li>
              If you do not pay again, your paid features keep working for 3 more days. After that your website moves to the Free plan.
            </li>
            <li>
              If you switch between Starter and Pro, the time you have already paid for is converted at the two plans’ prices, so you
              neither lose nor gain money’s worth.
            </li>
            <li>If we change our prices, the new price applies only to payments you make after the change.</li>
          </>
        )}
      </ul>

      <h3>Paying in other currencies (Paddle)</h3>
      <p>
        Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all these orders.
        Paddle provides all customer service inquiries and handles returns. When you buy a paid plan in any currency other than Indian
        rupees, you buy it from Paddle, and{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms-2022">Paddle’s buyer terms</a> apply to the payment.
      </p>
      <ul>
        <li>
          These plans are subscriptions. Prices in the EU and UK include VAT; elsewhere Paddle adds any sales tax due at checkout.
        </li>
        <li>
          Your plan renews automatically at the end of each period until you cancel. You can cancel at any time and keep the plan until
          the end of the period you have paid for.
        </li>
        <li>
          If we change the price of your plan, we will tell you before it applies, and you can cancel before you are charged the new
          price.
        </li>
        <li>If a payment fails and is not fixed, your website moves to the Free plan.</li>
      </ul>

      <h3>AI credit packs</h3>
      <p>
        If you pay in Indian rupees, you can also buy extra AI credits in packs when your plan’s credits for the period run out. Each
        pack is a one-off payment through Razorpay, at the price shown when you buy it.
      </p>
      <ul>
        <li>Pack credits belong to the website you bought them for, and are used only after that website’s plan credits for the period.</li>
        <li>They do not expire, but they cannot be moved to another website or exchanged for money.</li>
        <li>If you delete the website, any pack credits it has left are deleted with it.</li>
      </ul>

      <h3>Refunds</h3>
      <p>
        Refunds for plans and credit packs follow our <Link href="/refund-policy">Refund Policy</Link>, which includes a 30-day
        money-back guarantee on plans.
      </p>

      <h2>The service</h2>
      <p>
        We work to keep StacksGPT available and accurate, but we provide it as it is, without guarantees that it will always be
        available or free of errors. We own StacksGPT, its software and its design; these terms do not give you any rights to them
        beyond using the service. We may change or stop features. To the extent the law allows, we are not liable for indirect losses, such as lost business, arising from your use of
        the service. Nothing in these terms limits rights you have under consumer law that cannot be excluded.
      </p>

      <h2>Ending</h2>
      <p>
        You can stop using StacksGPT and delete your account at any time in <Link href="/studio/account">Account settings</Link>.
      </p>

      <h2>Changes</h2>
      <p>If we make important changes to these terms, we will tell signed-in owners before they take effect.</p>

      <h2>Contact</h2>
      <LegalContact />
    </DocPage>
  );
}
