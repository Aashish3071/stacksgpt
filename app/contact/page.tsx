import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/marketing/Shell";
import { getLocale } from "@/lib/i18n/server";
import { CONTACT_EMAIL, siteUrl } from "../site";

export const metadata: Metadata = {
  title: "Contact StacksGPT Support",
  description: "Contact the StacksGPT team for help with building, editing, or publishing your website.",
  alternates: { canonical: siteUrl("/contact") },
};

export default async function ContactPage() {
  const locale = await getLocale();
  return (
    <DocPage title="Contact StacksGPT" locale={locale}>
      <p>Need help with building, editing, or publishing a website? Email our support team and include the website address or account email related to your question.</p>
      <p><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
      <h2>Report a website</h2>
      <p>If you need to report a website published through StacksGPT, <Link href="/report">use the website report form</Link>.</p>
    </DocPage>
  );
}
