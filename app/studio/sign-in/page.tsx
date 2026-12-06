import { redirect } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { SignInPanel } from "@/components/studio/SignInPanel";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { devSignInEnabled, googleSignInEnabled } from "@/lib/env";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <>
      <StudioHeader />
      <main className="st-wrap st-signin">
        <div className="st-signin-copy">
          <h1>Your website, made from your Google listing</h1>
          <p className="st-lead">
            Sign in with the Google account you use for your business listing. Your website is ready to edit in about
            a minute.
          </p>
          <ul className="st-ticks">
            {["Your changes are saved as you go", "Nothing goes online until you publish", "We never post to your Google listing"].map(
              (t) => (
                <li key={t}>
                  <Icon name="check" />
                  {t}
                </li>
              ),
            )}
          </ul>
        </div>
        <SignInPanel google={googleSignInEnabled} dev={devSignInEnabled} next={next} />
      </main>
    </>
  );
}
