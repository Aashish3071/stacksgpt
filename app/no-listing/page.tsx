import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { siteUrl } from "../site";

export const metadata: Metadata = {
  title: "No Google listing yet? | StacksGPT",
  description:
    "How to put your business on Google Maps with a free Business Profile, what to do if you work from home or visit customers, and when to come back.",
  alternates: { canonical: siteUrl("/no-listing") },
};

export default function NoListing() {
  return (
    <DocPage title="No Google listing yet?">
      <p>
        StacksGPT builds your website from your business’s listing on Google Maps. If your business is not on Google Maps yet, you can
        add it with a free Google Business Profile. It also helps people find you in Google Search and Maps.
      </p>

      <h2>1. Check that you are not already listed</h2>
      <p>
        Search for your business name and town on <a href="https://www.google.com/maps">Google Maps</a>. Customers or Google sometimes
        add a business before its owner does. If you find it, open it and choose <b>Own this business?</b> or <b>Claim this business</b>{" "}
        to manage it.
      </p>

      <h2>2. Create your Business Profile</h2>
      <ol>
        <li>
          Go to <a href="https://www.google.com/business/">google.com/business</a> and sign in with a Google account you will keep using
          for the business.
        </li>
        <li>Enter your business name and choose the category that fits best, such as “Dentist” or “Interior designer”.</li>
        <li>Add the address where customers visit you, or the areas you serve if you go to them.</li>
        <li>Add your phone number and opening hours, so they can appear on your website too.</li>
      </ol>
      <p>
        Google’s own guide has the details: <a href="https://support.google.com/business/answer/2911778">Add or claim your Business Profile</a>.
      </p>

      <h2>3. Verify it</h2>
      <p>
        Google asks you to prove that the business is yours, for example by phone, email or a short video. Until it is verified, your
        listing may not show on Google Maps. Verification can take a few days. See{" "}
        <a href="https://support.google.com/business/answer/7107242">how verification works</a>.
      </p>

      <h2>4. Make it worth showing</h2>
      <ul>
        <li>Add a few clear photos of the outside, the inside and your work.</li>
        <li>Write a short description of what you do.</li>
        <li>Ask happy customers to leave a review.</li>
      </ul>
      <p>Everything you add on Google appears on your StacksGPT website automatically, and stays up to date when you change it there.</p>

      <h2>Working from home or visiting customers?</h2>
      <p>
        You can still have a profile. Choose that you serve customers at their location, list the areas you cover, and hide your home
        address.
      </p>

      <h2>When your listing is live</h2>
      <p>
        Find your business on Google Maps, choose <b>Share</b>, copy the link and paste it into StacksGPT. You can also type your
        business name and town.
      </p>
      <p>
        <Link href="/studio/new">Build my website</Link>
      </p>
    </DocPage>
  );
}
