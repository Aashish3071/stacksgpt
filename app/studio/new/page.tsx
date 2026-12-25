import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { NewSiteFlow } from "@/components/studio/NewSiteFlow";
import { sessionUserOrNull } from "@/lib/auth";
import { placesDemoMode } from "@/lib/env";
import { ownCountries } from "@/lib/places/own-shared";
import { getMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.newSite.metaTitle };
}

export default async function NewSitePage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; describe?: string }> }) {
  const query = await searchParams;
  const q = query.q;
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.slice(0, 2000) ?? "";
  // Visitors can build a site before signing up: the first lookup makes them a guest (lib/guests.ts).
  const session = await sessionUserOrNull();
  const user = session && !session.isAnonymous ? session : null;
  const { locale, t } = await getMessages();
  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-narrow">
        <NewSiteFlow
          demo={placesDemoMode}
          guest={!user}
          initialQuery={initialQuery}
          startDescribing={query.describe === "1" && !initialQuery}
          locale={locale}
          countries={ownCountries(locale)}
          t={t.newSite}
          categories={t.categories}
          groups={t.categoryGroups}
        />
      </main>
    </>
  );
}
