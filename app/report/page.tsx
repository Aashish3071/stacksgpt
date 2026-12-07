import type { Metadata } from "next";
import { DocPage } from "@/components/marketing/Shell";
import { I18nProvider } from "@/components/studio/I18n";
import { getBuilder } from "@/lib/i18n/builder/server";
import { REPORT_REASONS } from "@/lib/sites/reports";
import { CONTACT_EMAIL, siteUrl } from "../site";
import { ReportForm } from "./ReportForm";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return {
    title: `${b.report.metaTitle} | StacksGPT`,
    description: b.report.description,
    alternates: { canonical: siteUrl("/report") },
  };
}

type Props = { searchParams: Promise<{ site?: string }> };

export default async function Report({ searchParams }: Props) {
  const { site } = await searchParams;
  const slug = typeof site === "string" && /^[a-z0-9-]{1,63}$/.test(site) ? site : "";
  const { locale, b, base } = await getBuilder();
  const t = b.report;
  return (
    <DocPage title={t.title} locale={locale}>
      <p>{t.intro}</p>
      <p className="doc-note">
        {t.googleNoteBefore} <a href="https://support.google.com/maps/answer/3094088">{t.googleNoteLink}</a>
        {t.googleNoteAfter}
      </p>
      <I18nProvider locale={locale} t={b} base={{ errors: base.errors, categories: base.categories, categoryGroups: base.categoryGroups }}>
        <ReportForm slug={slug} reasons={Object.keys(REPORT_REASONS)} />
      </I18nProvider>
      <p>
        {t.writeToUs} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </DocPage>
  );
}
