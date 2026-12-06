import { StudioHeader } from "@/components/studio/StudioHeader";
import { NewSiteFlow } from "@/components/studio/NewSiteFlow";
import { requireUser } from "@/lib/auth";
import { placesDemoMode } from "@/lib/env";

export const metadata = { title: "Create a website" };
export const dynamic = "force-dynamic";

export default async function NewSitePage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const q = (await searchParams).q;
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.slice(0, 2000) ?? "";
  const user = await requireUser(initialQuery ? `/studio/new?q=${encodeURIComponent(initialQuery)}` : "/studio/new");
  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-narrow">
        <NewSiteFlow demo={placesDemoMode} initialQuery={initialQuery} />
      </main>
    </>
  );
}
