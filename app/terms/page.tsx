import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { CONTACT_EMAIL, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Terms of Service | StacksGPT",
  description:
    "The rules for using StacksGPT to build and publish a website for your business: your responsibilities, Google Maps content and what we may remove.",
  alternates: { canonical: siteUrl("/terms") },
};

export default function Terms() {
  return (
    <DocPage title="Terms of Service" updated="7 December 2026">
      <p>
        These terms apply when you use StacksGPT to build or publish a website. By signing in, you agree to them. If you use StacksGPT
        for a business, you agree to them for that business too.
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

      <h2>Your content</h2>
      <p>
        You keep the rights to the words and details you add. You let us store, show and publish them so we can run your website. You
        can delete them at any time.
      </p>

      <h2>Removing websites</h2>
      <p>
        We may take a website offline, or close an account, if it breaks these terms, if we receive a credible report about it, or if
        the law requires it. Where we can, we will tell you why. Anyone can <Link href="/report">report a website</Link>.
      </p>

      <h2>The service</h2>
      <p>
        We work to keep StacksGPT available and accurate, but we provide it as it is, without guarantees that it will always be
        available or free of errors. We may change or stop features. If we introduce paid plans, we will tell you before you are
        charged. To the extent the law allows, we are not liable for indirect losses, such as lost business, arising from your use of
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
