import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { NewSiteFlow } from "@/components/studio/NewSiteFlow";
import { requireUser } from "@/lib/auth";
import { placesDemoMode } from "@/lib/env";
import { getMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.newSite.metaTitle };
}

export default async function NewSitePage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const q = (await searchParams).q;
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.slice(0, 2000) ?? "";
  const user = await requireUser(initialQuery ? `/studio/new?q=${encodeURIComponent(initialQuery)}` : "/studio/new");
  const { locale, t } = await getMessages();
  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-narrow">
        <NewSiteFlow
          demo={placesDemoMode}
          initialQuery={initialQuery}
          locale={locale}
          t={t.newSite}
          categories={t.categories}
          groups={t.categoryGroups}
        />
      </main>
    </>
  );
}
