import Link from "@/components/studio/StudioLink";
import { notFound } from "next/navigation";
import { CustomPage } from "@/components/site/CustomPage";
import { SiteView } from "@/components/site/SiteView";
import { Icon } from "@/components/ui/Icon";
import { requireOwner } from "@/lib/auth";
import { getPlace } from "@/lib/places/client";
import { siteLanguage } from "@/lib/sites/languages";
import { isPageKey } from "@/lib/sites/pages";
import { getOwnedSite } from "@/lib/sites/store";
import type { Metadata } from "next";
import { getBuilder } from "@/lib/i18n/builder/server";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.editor.previewPageTitle };
}
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }>; searchParams?: Promise<{ page?: string }> };

export default async function PreviewPage({ params, searchParams }: Props) {
  const { id } = await params;
  const wanted = (await searchParams)?.page;
  const page = isPageKey(wanted) ? wanted : "home";
  const user = await requireOwner();
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const place = await getPlace(site.placeId, siteLanguage(site.content)).catch(() => null);
  if (!place) notFound();
  const t = (await getBuilder()).b.editor;

  return (
    <>
      <div className="st-preview-bar">
        <span>
          <b>{t.previewPageTitle}</b> · {t.previewBar}
        </span>
        <Link href={`/studio/sites/${site.id}`}>
          <Icon name="arrowLeft" size={16} />
          {t.backToEditor}
        </Link>
      </div>
      {site.content.code ? <CustomPage place={place} content={site.content} page={page} whatsappButton={site.plan.whatsappButton} link={(p) => (p === "home" ? "?" : `?page=${p}`)} /> : <SiteView place={place} content={site.content} category={site.category} />}
    </>
  );
}
