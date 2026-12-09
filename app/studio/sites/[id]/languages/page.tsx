import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SecondLanguage } from "@/components/studio/SecondLanguage";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { checkoutPath } from "@/lib/billing/intent";
import { getBuilder } from "@/lib/i18n/builder/server";
import { siteLanguage } from "@/lib/sites/languages";
import { getOwnedSite } from "@/lib/sites/store";
import { pagesToTranslate } from "@/lib/sites/translate";
import { secondLanguageStatusAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.languages.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function LanguagesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/languages`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const { b } = await getBuilder();
  const t = b.languages;
  const status = (await secondLanguageStatusAction(id)) ?? { running: false, done: 0, total: 0 };

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>
        {site.plan.languages < 2 ? (
          <div className="st-card st-dom-card">
            <p>{t.needsPro}</p>
            <p>
              <Link className="st-btn" href={checkoutPath(id, { plan: "pro", interval: "monthly" })}>{b.plan.upgradeTo.replace("{plan}", "Pro")}</Link>
            </p>
          </div>
        ) : !pagesToTranslate(site.content).length ? (
          <p className="st-card st-dom-card">{t.noSite}</p>
        ) : (
          <SecondLanguage siteId={id} main={siteLanguage(site.content)} initial={site.content.second?.language ?? null} status={status} />
        )}
        <p className="st-back">
          <Link href={`/studio/sites/${id}`}>
            <Icon name="arrowLeft" size={16} />
            {t.back}
          </Link>
        </p>
      </main>
    </>
  );
}
