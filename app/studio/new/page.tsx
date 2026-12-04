import { StudioHeader } from "@/components/studio/StudioHeader";
import { NewSiteFlow } from "@/components/studio/NewSiteFlow";
import { requireUser } from "@/lib/auth";
import { placesDemoMode } from "@/lib/env";

export const metadata = { title: "Create a website" };
export const dynamic = "force-dynamic";

export default async function NewSitePage() {
  const user = await requireUser();
  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-narrow">
        <NewSiteFlow demo={placesDemoMode} />
      </main>
    </>
  );
}
