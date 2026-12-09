import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { CONTACT_EMAIL, LEGAL_NAME, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Terms of Service | StacksGPT",
  description:
    "The rules for using StacksGPT to build and publish a website for your business: your responsibilities, Google Maps content and what we may remove.",
  alternates: { canonical: siteUrl("/terms") },
};

export default function Terms() {
  return (
    <DocPage title="Terms of Service" updated="9 December 2026">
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
        <li>Keep your Google sign-in secure. You are responsible for what happens in your account.</li>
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
        Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders.
        Paddle provides all customer service inquiries and handles returns. When you buy a paid plan, you buy it from Paddle, and{" "}
        <a href="https://www.paddle.com/legal/checkout-buyer-terms-2022">Paddle’s buyer terms</a> apply to the payment.
      </p>
      <ul>
        <li>
          Paid plans are subscriptions, billed monthly or yearly in advance at the price shown on our{" "}
          <Link href="/pricing">pricing page</Link> when you buy. Prices in the EU and UK include VAT; elsewhere Paddle adds any sales
          tax due at checkout.
        </li>
        <li>
          Your plan renews automatically at the end of each period until you cancel. You can cancel at any time and keep the plan until
          the end of the period you have paid for.
        </li>
        <li>
          If we change the price of your plan, we will tell you before it applies, and you can cancel before you are charged the new
          price.
        </li>
        <li>
          Refunds follow our <Link href="/refund-policy">Refund Policy</Link>, which includes a 30-day money-back guarantee.
        </li>
        <li>If a payment fails and is not fixed, your website moves to the Free plan.</li>
      </ul>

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
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
    </DocPage>
  );
}
