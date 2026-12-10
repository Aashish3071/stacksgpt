import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { OwnDetailsEditor } from "@/components/studio/OwnDetailsEditor";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { getMessages } from "@/lib/i18n/server";
import { getOwnBusinessFor } from "@/lib/places/own";
import { isOwnPlaceId } from "@/lib/places/own-shared";
import { getOwnedSite } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.newSite.detailsTitle };
}
export const dynamic = "force-dynamic";

/** Details of a business with no Google listing (name, address, phone, hours…). */
export default async function OwnDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/details`);
  const site = await getOwnedSite(user.id, id);
  if (!site || !isOwnPlaceId(site.placeId)) notFound();
  const row = await getOwnBusinessFor(user.id, site.placeId);
  if (!row) notFound();
  const { locale, t } = await getMessages();
  const hours = Array.isArray(row.hours) ? (row.hours as unknown[]).filter((l): l is string => typeof l === "string") : [];
  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>{t.newSite.detailsTitle}</h1>
        <p className="st-lead st-dom-lead">{t.newSite.detailsLead}</p>
        <section className="st-card st-flow-card">
          <OwnDetailsEditor siteId={site.id} t={t.newSite} locale={locale} initial={{ ...row, hours }} />
        </section>
        <p className="st-back">
          <Link href={`/studio/sites/${id}`}>
            <Icon name="arrowLeft" size={16} />
            {t.newSite.back}
          </Link>
        </p>
      </main>
    </>
  );
}
