import type { Metadata } from "next";
import { DocPage } from "@/components/marketing/Shell";
import { REPORT_REASONS } from "@/lib/sites/reports";
import { CONTACT_EMAIL, siteUrl } from "../site";
import { ReportForm } from "./ReportForm";

export const metadata: Metadata = {
  title: "Report a website | StacksGPT",
  description:
    "Tell us about a website made with StacksGPT that uses your business without permission, is wrong or misleading, or contains harmful content.",
  alternates: { canonical: siteUrl("/report") },
};

type Props = { searchParams: Promise<{ site?: string }> };

export default async function Report({ searchParams }: Props) {
  const { site } = await searchParams;
  const slug = typeof site === "string" && /^[a-z0-9-]{1,63}$/.test(site) ? site : "";
  return (
    <DocPage title="Report a website">
      <p>
        Websites made with StacksGPT are built by business owners from their Google Maps listing. If one uses your business without
        permission, is misleading or contains harmful content, tell us here. We review every report.
      </p>
      <p className="doc-note">
        If the opening hours, address, photos or reviews are wrong, they come from Google. The business owner can correct them in
        their Google Business Profile, and anyone can <a href="https://support.google.com/maps/answer/3094088">suggest an edit on Google Maps</a>.
      </p>
      <ReportForm slug={slug} reasons={Object.entries(REPORT_REASONS)} />
      <p>
        You can also write to us at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </DocPage>
  );
}
