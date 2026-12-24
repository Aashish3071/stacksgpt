import type { Metadata } from "next";
import { HelpForm } from "@/components/studio/HelpForm";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { CONTACT_EMAIL } from "@/app/site";
import { requireUser } from "@/lib/auth";
import { getBuilder } from "@/lib/i18n/builder/server";
import { businessFacts } from "@/lib/places/facts";
import { listSites } from "@/lib/sites/store";
import { bestPlan } from "./topics";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.help.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ site?: string }> }) {
  const { site: picked } = await searchParams;
  const user = await requireUser("/studio/help");
  const sites = await listSites(user.id);
  const names = await Promise.all(sites.map((s) => businessFacts(s).then((p) => p?.name ?? null)));
  const { b } = await getBuilder();
  const t = b.help;
  const plan = bestPlan(sites.map((s) => s.plan));

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct st-help">
        <h1>{t.title}</h1>
        <p className="st-lead st-dom-lead">{t.lead.replace("{email}", user.email)}</p>
        <p className={`st-help-tier ${plan.prioritySupport ? "is-priority" : ""}`}>{plan.prioritySupport ? t.priority : t.normal}</p>
        <HelpForm
          sites={sites.map((s, i) => ({ id: s.id, name: names[i] ?? s.slug ?? s.id }))}
          initialSite={sites.some((s) => s.id === picked) ? picked! : ""}
          contactEmail={CONTACT_EMAIL}
        />
      </main>
    </>
  );
}
