import type { Metadata } from "next";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/source-serif-4/opsz.css";
import "@/components/site/site.css";
import "./studio.css";
import { I18nProvider } from "@/components/studio/I18n";
import { getBuilder } from "@/lib/i18n/builder/server";

export const metadata: Metadata = {
  title: { default: "StacksGPT", template: "%s · StacksGPT" },
  robots: { index: false, follow: false },
};

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const { locale, b, base } = await getBuilder();
  return (
    <div className="st">
      <I18nProvider
        locale={locale}
        t={b}
        base={{ errors: base.errors, categories: base.categories, categoryGroups: base.categoryGroups }}
      >
        {children}
      </I18nProvider>
    </div>
  );
}
