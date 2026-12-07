import Link from "next/link";
import { notFound } from "next/navigation";
import { DomainManager } from "@/components/studio/DomainManager";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { domainsEnabled } from "@/lib/domains/vercel";
import { env } from "@/lib/env";
import { siteAddressLabel } from "@/lib/sites/address";
import { getOwnedSite } from "@/lib/sites/store";
import { checkDomainAction } from "./actions";

export const metadata = { title: "Your own domain" };
export const dynamic = "force-dynamic";

export default async function DomainPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/studio/sites/${id}/domain`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();

  const available = domainsEnabled() || !env.isProduction;
  const initial = available && site.customDomain ? await checkDomainAction(id) : null;

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>Use your own domain</h1>
        <p className="st-lead st-dom-lead">
          Show your website at an address like www.yourbusiness.com instead of{" "}
          {site.slug ? siteAddressLabel(site.slug) : "your StacksGPT address"}.
        </p>
        {!site.published && (
          <p className="st-note">Your website is not published yet. You can connect a domain now; it will show your website once you publish.</p>
        )}
        {!domainsEnabled() && !env.isProduction && (
          <p className="st-note">Development mode: domains are not sent to Vercel, and every domain counts as working straight away.</p>
        )}
        {available ? (
          <DomainManager siteId={id} initial={initial?.ok ? initial.view : null} published={Boolean(site.published)} />
        ) : (
          <p className="st-card st-dom-card">Own domains are not available yet. Please check back soon.</p>
        )}
        <p className="st-back">
          <Link href={`/studio/sites/${id}`}>
            <Icon name="arrowLeft" size={16} />
            Back to the editor
          </Link>
        </p>
      </main>
    </>
  );
}
