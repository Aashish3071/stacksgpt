import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { SignInPanel } from "@/components/studio/SignInPanel";
import { Icon } from "@/components/ui/Icon";
import { sessionUserOrNull, safeNext } from "@/lib/auth";
import { claimToken } from "@/lib/guests";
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

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; deleted?: string; link?: string; reset?: string; mode?: string }> }) {
  const params = await searchParams;
  const wanted = safeNext(params.next);
  const session = await sessionUserOrNull();
  if (session && !session.isAnonymous) redirect(wanted);
  const { t } = await getMessages();
  // A guest who built a site before signing up: signing up saves it. Their
  // return address carries a claim token, so the site still moves to the
  // new account when the email is confirmed in another browser.
  const guest = Boolean(session?.isAnonymous);
  const next = guest ? `/studio/claim?g=${encodeURIComponent(claimToken(session!.id))}&next=${encodeURIComponent(wanted)}` : wanted;
  const pasted = guest ? null : pastedListing(wanted);

  return (
    <>
      <StudioHeader />
      {params.deleted === "1" && (
        <p className="st-wrap st-notice" role="status">
          {t.signIn.deleted}
        </p>
      )}
      <main className="st-auth">
        <section className="st-auth-brand" aria-labelledby="st-auth-title">
          <div className="st-auth-pins" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i}>
                <Icon name="pin" size={22} />
              </span>
            ))}
          </div>
          <div className="st-auth-brand-in">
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
            <h1 id="st-auth-title">{guest ? t.signIn.saveTitle : pasted ? t.signIn.continueTitle : t.signIn.title}</h1>
            <p className="st-auth-lead">{guest ? t.signIn.saveLead : pasted ? t.signIn.continueLead : t.signIn.lead}</p>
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
            {/* A Google listing turning into a website: its details fly across and the site builds itself. */}
            <div className="st-scene" aria-hidden>
              <div className="st-scene-listing">
                <div className="st-scene-map">
                  <span className="st-scene-pin">
                    <Icon name="pin" size={18} />
                  </span>
                </div>
                <i className="st-scene-line" />
                <span className="st-scene-stars">★★★★★</span>
                <i className="st-scene-line is-short" />
              </div>
              <div className="st-scene-chips">
                <span className="st-chip">★ 4.9</span>
                <span className="st-chip">
                  <Icon name="clock" size={13} />
                </span>
                <span className="st-chip">
                  <Icon name="call" size={13} />
                </span>
                <span className="st-chip">
                  <Icon name="pin" size={13} />
                </span>
              </div>
              <div className="st-auth-mock">
                <div className="st-auth-mock-bar">
                  <i />
                  <i />
                  <i />
                </div>
                <div className="st-auth-mock-hero">
                  <b />
                  <b />
                  <span />
                </div>
                <div className="st-auth-mock-row">
                  <em />
                  <em />
                  <em />
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="st-auth-side">
          <SignInPanel
            google={googleSignInEnabled}
            email={emailSignInEnabled}
            dev={devSignInEnabled}
            next={next}
            linkError={params.link === "expired"}
            resetDone={params.reset === "done"}
            initialMode={params.mode === "login" ? "login" : guest || params.mode === "signup" || wanted.startsWith("/studio/new") || wanted.startsWith("/studio/upgrade") ? "signup" : "login"}
            t={t.signIn}
          />
        </section>
      </main>
    </>
  );
}
