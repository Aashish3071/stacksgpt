import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { BusinessFrame } from "@/components/studio/BusinessFrame";
import { VerifyListing } from "@/components/studio/VerifyListing";
import { requireUser } from "@/lib/auth";
import { env, listingVerificationRequired } from "@/lib/env";
import { getBuilder } from "@/lib/i18n/builder/server";
import { claimOptions, verifyByAccountEmail } from "@/lib/ownership/server";
import { getPlace } from "@/lib/places/client";
import { getOwnedSite } from "@/lib/sites/store";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.verify.metaTitle };
}
export const dynamic = "force-dynamic";

/** Proving the owner runs the business on the listing, before the site can be published. */
export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The owner check is off: nothing to confirm, so an old link goes to the website.
  if (!listingVerificationRequired) redirect(`/studio/sites/${id}`);
  const user = await requireUser(`/studio/sites/${id}/verify`);
  const site = await getOwnedSite(user.id, id);
  if (!site) notFound();
  const t = (await getBuilder()).b.verify;
  const place = await getPlace(site.placeId).catch(() => null);
  if (!place) notFound();

  // A confirmed sign-in email on the business's own domain is proof enough.
  await verifyByAccountEmail(user, place);
  const options = await claimOptions(user.id, place);
  const support = env.emailFrom.match(/<([^>]+)>/)?.[1] ?? "support@stacksgpt.com";

  return (
    <>
      <StudioHeader user={user} />
      <BusinessFrame site={site} userId={user.id}>
      <main className="st-page st-acct">
        <h1>{t.title.replace("{name}", place.name)}</h1>
        <p className="st-lead st-dom-lead">{t.lead}</p>
        <VerifyListing siteId={id} businessName={place.name} options={options} support={support} />
      </main>
      </BusinessFrame>
    </>
  );
}
