import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { CONTACT_EMAIL, LEGAL_NAME, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Privacy Policy | StacksGPT",
  description:
    "What StacksGPT collects when you build a website from your Google listing, why we need it, who we share it with and how to see or delete your data.",
  alternates: { canonical: siteUrl("/privacy") },
};

export default function Privacy() {
  return (
    <DocPage title="Privacy Policy" updated="11 December 2026">
      <p>
        StacksGPT helps local businesses build a website from their Google Maps listing. This policy explains what we collect, why,
        who we share it with and the choices you have. It applies to stacksgpt.com, the builder at app.stacksgpt.com and the websites
        owners publish with us. StacksGPT is run by {LEGAL_NAME}, which is responsible for your data.
      </p>

      <h2>What we collect from website owners</h2>
      <ul>
        <li>
          <b>Your account.</b> When you sign in with Google we receive your name, email address and profile picture. We keep a record
          of your signed-in sessions, including the IP address and browser they came from, to keep your account secure.
        </li>
        <li>
          <b>Your websites.</b> The Google place ID of your business, the type of business you chose, the words and settings of your
          website, its web address and when you published it.
        </li>
        <li>
          <b>Your chat with the AI editor.</b> The messages you send and the replies, and earlier versions of your website so you can
          undo a change.
        </li>
      </ul>
      <p>
        We do not store your Google listing itself. Your business name, address, opening hours, photos, rating and reviews are fetched
        from Google each time your website is shown, and only the place ID is kept.
      </p>

      <h2>What we collect from visitors to published websites</h2>
      <p>
        Published websites do not use advertising or tracking cookies. To show owners simple statistics, we count page views and taps
        on the call and directions buttons per day. These counts are not linked to you, and we do not store your IP address with them.
        Our hosting provider keeps short-lived technical logs, including IP addresses, to run and protect the service.
      </p>

      <h2>StacksGPT website analytics</h2>
      <p>
        We use PostHog to count visits to our public marketing pages. We send the page address without its query string,
        and use no analytics cookies or session recordings for this measurement.
      </p>

      <h2>Reports</h2>
      <p>
        If you report a website, we keep what you write, the optional email address you give us and a scrambled (hashed) form of your
        IP address, which we use only to stop the form being abused.
      </p>

      <h2>If you buy a paid plan</h2>
      <p>
        We keep which plan your website is on, until when it is paid, and the order and customer references Paddle gives us, so we can
        turn paid features on and off and answer questions about your order.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To build, show and publish your website, and to let you edit it.</li>
        <li>To manage your paid plan, payments and refunds with Paddle.</li>
        <li>To write and edit website text with an AI model, when you ask for it.</li>
        <li>To keep the service secure, prevent abuse and fix problems.</li>
        <li>To answer you when you contact us.</li>
      </ul>
      <p>We do not sell your personal data and we do not use it for advertising.</p>

      <h2>Who we share it with</h2>
      <p>We use these kinds of service providers, who process data for us under contract:</p>
      <ul>
        <li>
          <b>Google</b>, for sign-in and for business details from Google Maps. Google’s use of data is covered by the{" "}
          <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.
        </li>
        <li>
          <b>Our AI provider</b>, which receives the details from your Google listing and your chat messages so it can write and edit
          website text.
        </li>
        <li>
          <b>Paddle</b> (Paddle.com Market Limited and its group), our reseller and Merchant of Record. When you buy a paid plan, Paddle
          collects your name, email address, billing country and payment details to take the payment, work out tax, send receipts,
          handle refunds and prevent fraud. We do not see or store your full card details. Paddle’s use of data is covered by the{" "}
          <a href="https://www.paddle.com/legal/privacy">Paddle Privacy Notice</a>.
        </li>
        <li>
          <b>Hosting, database and error-monitoring providers</b>, which run the service and tell us when something breaks.
        </li>
      </ul>
      <p>
        These providers may process data outside your country. Where the law requires it, we rely on safeguards such as standard
        contractual clauses. We may also disclose data when the law requires us to.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account, websites and chat history until you delete them. When you delete your account, we delete your websites,
        chat history and sign-in records, and your published websites go offline. Reports are kept until we have dealt with them and
        for as long as we need a record of the decision.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        Depending on where you live (for example under the GDPR in the European Union and the UK, or under privacy laws in other
        countries and US states), you may have the right to see, correct, export or delete your personal data, and to object to or
        restrict how we use it. You can delete a website at any time in the builder, and delete your whole account in{" "}
        <Link href="/studio/account">Account settings</Link>. For anything else, write to us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You can also complain to your local data protection authority.
      </p>

      <h2>Children</h2>
      <p>StacksGPT is for businesses and is not meant for anyone under 16.</p>

      <h2>Changes</h2>
      <p>If we make important changes to this policy, we will tell signed-in owners before they take effect.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </DocPage>
  );
}
