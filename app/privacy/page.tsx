import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { LegalContact } from "@/components/marketing/LegalContact";
import { CONTACT_EMAIL, LEGAL_NAME, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Privacy Policy | StacksGPT",
  description:
    "What StacksGPT collects, including payments and advertising tags on our own pages, why we need it, who we share it with and how to see or delete your data.",
  alternates: { canonical: siteUrl("/privacy") },
};

export default function Privacy() {
  return (
    <DocPage title="Privacy Policy" updated="25 December 2026">
      <p>
        StacksGPT helps local businesses build a website from their Google Maps listing. This policy explains what we collect, why,
        who we share it with and the choices you have. It applies to stacksgpt.com, the builder at app.stacksgpt.com and the websites
        owners publish with us. StacksGPT is run by {LEGAL_NAME}, which is responsible for your data. Our contact details are at the
        end of this policy.
      </p>

      <h2>What we collect from website owners</h2>
      <ul>
        <li>
          <b>Your account.</b> When you sign in with Google we receive your name, email address and profile picture. When you sign in
          with a link sent to your email, we keep your email address. We keep a record of your signed-in sessions, including the IP
          address and browser they came from, to keep your account secure.
        </li>
        <li>
          <b>Your websites.</b> The Google place ID of your business, the type of business you chose, the words, pictures and settings
          of your website, its web address and when you published it. When you publish, we also save your business’s basic facts
          (name, address, phone number, website and opening hours) as you confirmed them, so your website keeps working if Google
          cannot be reached.
        </li>
        <li>
          <b>Proof that you run the business.</b> Before you publish, we send a code by text message, phone call or email to confirm
          that the listing is yours, and keep a record that it was confirmed.
        </li>
        <li>
          <b>Your directory listing.</b> If your website is listed in the StacksGPT business directory, the name, city, area and
          summary you save there are public.
        </li>
        <li>
          <b>Your chat with the AI editor.</b> The messages you send and the replies, earlier versions of your website so you can undo
          a change, and photos you upload. Documents you share in the chat are deleted once the AI editor has used them.
        </li>
      </ul>
      <p>
        We do not store your Google listing’s reviews, ratings or photos. They are fetched from Google each time your website is
        shown.
      </p>

      <h2>What we collect from visitors to published websites</h2>
      <p>
        Published websites do not use advertising or tracking cookies. To show owners simple statistics, we count page views and taps
        on the call and directions buttons per day. These counts are not linked to you, and we do not store your IP address with them.
      </p>
      <p>
        If you send a business an enquiry or book an appointment through its website, we keep your name, the email address or phone
        number you give, your message or booking details and a scrambled (hashed) form of your IP address, which we use only to stop
        the forms being abused. We count how many enquiries and bookings each website receives, without your details. We keep them for the business that runs the website, which decides how to use them and can delete
        them. Our hosting provider keeps short-lived technical logs, including IP addresses, to run and protect the service.
      </p>

      <h2>Analytics and advertising on StacksGPT’s own pages</h2>
      <p>
        This section is about stacksgpt.com and the builder at app.stacksgpt.com, not the websites owners publish.
      </p>
      <ul>
        <li>
          <b>Advertising and measurement tags.</b> We use Google Tag Manager to load advertising tags from Google (Google Ads) and Meta
          (Facebook and Instagram). These tags may set cookies or similar identifiers, and send Google and Meta your IP address,
          browser and device details, the pages you visit and actions you take, such as searching for your business, signing up,
          publishing a website or buying a plan or credit pack (with the plan, billing period and payment provider, never card
          details). We use this to measure how well our ads work and to show our ads to people who may be interested, which can
          include people who have visited our pages. Google and Meta use this data under their own policies:{" "}
          <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>{" "}
          and the <a href="https://www.facebook.com/privacy/policy/">Meta Privacy Policy</a>.
        </li>
        <li>
          <b>Product analytics.</b> We use PostHog to understand how people use StacksGPT and to find problems. On these pages
          PostHog records the pages you visit, what you click or tap, and steps you take, such as searching for your business, signing up, building, editing,
          publishing or deleting a website, connecting a domain, starting a checkout or paying. When you are signed in, this is
          linked to your account, including your name and email address. PostHog may set cookies or store an identifier in your
          browser for this. PostHog may also make session recordings: a replay of how you moved through these pages. Anything you
          type into a form, including passwords and email addresses, is hidden in these recordings. We also send PostHog error
          reports from your browser and our servers.
        </li>
      </ul>
      <p>
        If you visit from the European Union, the European Economic Area, the United Kingdom or Switzerland, these tags and PostHog stay off until you accept them in the cookie notice, and you can decline. You can change your choice at any time with Cookie settings at the bottom of our pages; declining removes their cookies. Published websites do not load PostHog, Google Tag Manager or these advertising tags. You can block or delete cookies in your
        browser settings, and manage the ads you see in your Google and Meta account settings.
      </p>

      <h2>Reports</h2>
      <p>
        If you report a website, we keep what you write, the optional email address you give us and a scrambled (hashed) form of your
        IP address, which we use only to stop the form being abused.
      </p>

      <h2>If you buy a paid plan or credit pack</h2>
      <p>
        We keep which plan your website is on, until when it is paid, how many pack credits it has, and the payment references our
        payment providers give us (for rupee payments: the order or subscription, amount and whether it was paid; for Paddle: the order and customer
        references). We use them to turn paid features on and off, to send renewal reminders and to answer questions about your
        payments.
      </p>

      <h2>If you buy a domain name from us</h2>
      <p>
        We ask for your name, phone number and address and pass them, with your email address, to our hosting provider Vercel and the
        domain registry, which need them to register the domain in your name. We delete our copy of these contact details once the
        domain is registered or your payment is refunded, and within a week if you do not finish paying.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To build, show and publish your website, and to let you edit it.</li>
        <li>To manage your paid plan, payments, renewal reminders and refunds.</li>
        <li>To write and edit website text and pictures with an AI model, when you ask for it.</li>
        <li>
          To email you about your account and websites, such as sign-in links, enquiry alerts, booking confirmations, weekly
          summaries and plan reminders.
        </li>
        <li>To understand how owners use StacksGPT, improve it and fix errors, and to measure our own advertising, as described above.</li>
        <li>To keep the service secure, prevent abuse and fix problems.</li>
        <li>To answer you when you contact us.</li>
      </ul>
      <p>
        We do not sell your personal data. We do not use your websites, chats, enquiries or bookings for advertising.
      </p>

      <h2>Who we share it with</h2>
      <p>We use these kinds of service providers, who process data for us:</p>
      <ul>
        <li>
          <b>Google</b>, for sign-in, for business details from Google Maps and for advertising measurement. Google’s use of data is
          covered by the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.
        </li>
        <li>
          <b>Meta</b>, for advertising measurement on our own pages, as described above.
        </li>
        <li>
          <b>Our AI provider</b>, which receives the details from your Google listing, your chat messages and what you upload to the
          chat, so it can write and edit your website.
        </li>
        <li>
          <b>Razorpay</b> (Razorpay Software Private Limited), which processes payments in Indian rupees. Razorpay collects your
          payment details, such as your UPI ID, card or bank, and may collect your phone number and email address, to take the
          payment and prevent fraud. We do not see or store your full card or bank details. Razorpay’s use of data is covered by
          the <a href="https://razorpay.com/privacy/">Razorpay Privacy Policy</a>.
        </li>
        <li>
          <b>Paddle</b> (Paddle.com Market Limited and its group), our reseller and Merchant of Record for payments in other
          currencies. When you buy through Paddle, Paddle collects your name, email address, billing country and payment details to
          take the payment, work out tax, send receipts, handle refunds and prevent fraud. We do not see or store your full card
          details. Paddle’s use of data is covered by the <a href="https://www.paddle.com/legal/privacy">Paddle Privacy Notice</a>.
        </li>
        <li>
          <b>PostHog</b>, for product analytics and error reports on our own pages and servers, as described above.
        </li>
        <li>
          <b>Email and text message providers</b>, which send our emails and the codes that confirm you run a business.
        </li>
        <li>
          <b>Hosting, database, file storage and error-monitoring providers</b>, which run the service and tell us when
          something breaks.
        </li>
      </ul>
      <p>
        These providers may process data outside your country. Where the law requires it, we rely on safeguards such as standard
        contractual clauses. We may also disclose data when the law requires us to.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account, websites and chat history until you delete them. When you delete a website, we delete its pages, files,
        enquiries, bookings and any pack credits it has left. When you delete your account, we delete your websites, chat history and
        sign-in records, and your published websites go offline. Razorpay and Paddle keep their own records of your payments, as
        the law requires them to. Reports are kept until we have dealt with them and for as long as we need a record of the decision.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        Depending on where you live (for example under the GDPR in the European Union and the UK, India’s Digital Personal Data
        Protection Act, or privacy laws in other countries and US states), you may have the right to see, correct, export or delete
        your personal data, and to object to or restrict how we use it. You can delete a website at any time in the builder, and
        delete your whole account in <Link href="/studio/account">Account settings</Link>. For anything else, write to us at{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You can also complain to your local data protection authority.
      </p>

      <h2>Children</h2>
      <p>StacksGPT is for businesses and is not meant for anyone under 16.</p>

      <h2>Changes</h2>
      <p>If we make important changes to this policy, we will tell signed-in owners before they take effect.</p>

      <h2>Contact</h2>
      <p>Questions about privacy:</p>
      <LegalContact />
    </DocPage>
  );
}
