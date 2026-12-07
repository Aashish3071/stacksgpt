import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { SignInPanel } from "@/components/studio/SignInPanel";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { devSignInEnabled, googleSignInEnabled } from "@/lib/env";
import { getMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.signIn.metaTitle };
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; deleted?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCurrentUser()) redirect(next);
  const { t } = await getMessages();

  return (
    <>
      <StudioHeader />
      {params.deleted === "1" && (
        <p className="st-wrap st-notice" role="status">
          {t.signIn.deleted}
        </p>
      )}
      <main className="st-wrap st-signin">
        <div className="st-signin-copy">
          <h1>{t.signIn.title}</h1>
          <p className="st-lead">{t.signIn.lead}</p>
          <ul className="st-ticks">
            {t.signIn.ticks.map((line) => (
              <li key={line}>
                <Icon name="check" />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <SignInPanel google={googleSignInEnabled} dev={devSignInEnabled} next={next} t={t.signIn} />
      </main>
    </>
  );
}
