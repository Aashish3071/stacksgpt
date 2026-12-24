import type { Metadata } from "next";
import Link from "@/components/studio/StudioLink";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { ResetPasswordForm } from "@/components/studio/ResetPasswordForm";
import { Icon } from "@/components/ui/Icon";
import { getMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.resetPassword.metaTitle, robots: { index: false } };
}

/** Opened from the "choose a password" email. */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  const { t } = await getMessages();
  const r = t.resetPassword;
  const valid = typeof token === "string" && /^[A-Za-z0-9_-]{8,200}$/.test(token) && !error;

  return (
    <>
      <StudioHeader />
      <main className="st-wrap st-page st-narrow">
        <section className="st-card st-flow-card st-reset">
          <h1>{r.title}</h1>
          {valid ? (
            <>
              <p className="st-lead">{r.lead}</p>
              <ResetPasswordForm token={token} t={r} />
            </>
          ) : (
            <p className="st-error" role="alert">
              {r.expired}
            </p>
          )}
          <p className="st-back">
            <Link href="/studio/sign-in">
              <Icon name="arrowLeft" size={16} />
              {r.backToSignIn}
            </Link>
          </p>
        </section>
      </main>
    </>
  );
}
