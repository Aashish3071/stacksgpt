import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteView } from "@/components/site/SiteView";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { getOwnedSite } from "@/lib/sites/store";

export const metadata = { title: "Preview" };
export const dynamic = "force-dynamic";

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) notFound();

  return (
    <>
      <div className="st-preview-bar">
        <span>
          <b>Preview</b> · only you can see this page
        </span>
        <Link href={`/studio/sites/${site.id}`}>
          <Icon name="arrowLeft" size={16} />
          Back to editor
        </Link>
      </div>
      <SiteView place={place} content={site.content} category={site.category} />
    </>
  );
}
