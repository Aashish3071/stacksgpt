import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { SignInPanel } from "@/components/studio/SignInPanel";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { devSignInEnabled, emailSignInEnabled, googleSignInEnabled } from "@/lib/env";
import { getMessages } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.signIn.metaTitle };
}

/** What the visitor pasted on the landing page, when they are on their way to build a site. */
function pastedListing(next: string): string | null {
  const url = new URL(next, "https://app.invalid");
  if (url.pathname !== "/studio/new") return null;
  const q = url.searchParams.get("q")?.trim();
  if (!q) return null;
  // Show a link without its scheme and long tracking parts.
  const shown = q.replace(/^https?:\/\//i, "").replace(/\?.*$/, "");
  return shown.length > 60 ? `${shown.slice(0, 57)}…` : shown;
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; deleted?: string; link?: string; reset?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getCurrentUser()) redirect(next);
  const { t } = await getMessages();
  const pasted = pastedListing(next);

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
          {pasted && (
            <ol className="st-journey" aria-label={t.signIn.journeyLabel}>
              {t.signIn.journey.map((step, i) => (
                <li key={step} className={i === 0 ? "is-done" : i === 1 ? "is-current" : ""} aria-current={i === 1 ? "step" : undefined}>
                  <span className="st-journey-dot" aria-hidden>
                    {i === 0 ? <Icon name="check" size={13} /> : i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          )}
          <h1>{pasted ? t.signIn.continueTitle : t.signIn.title}</h1>
          <p className="st-lead">{pasted ? t.signIn.continueLead : t.signIn.lead}</p>
          {pasted && (
            <p className="st-pasted">
              <Icon name="pin" size={16} />
              <span className="st-visually-hidden">{t.signIn.pastedLabel}: </span>
              <span className="st-pasted-text">{pasted}</span>
            </p>
          )}
          <ul className="st-ticks">
            {t.signIn.ticks.map((line) => (
              <li key={line}>
                <Icon name="check" />
                {line}
              </li>
            ))}
          </ul>
        </div>
        <SignInPanel
          google={googleSignInEnabled}
          email={emailSignInEnabled}
          dev={devSignInEnabled}
          next={next}
          linkError={params.link === "expired"}
          resetDone={params.reset === "done"}
          t={t.signIn}
        />
      </main>
    </>
  );
}
