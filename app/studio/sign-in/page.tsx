import { redirect } from "next/navigation";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { SignInPanel } from "@/components/studio/SignInPanel";
import { getCurrentUser } from "@/lib/auth";
import { devSignInEnabled, googleSignInEnabled } from "@/lib/env";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/studio");

  return (
    <>
      <StudioHeader />
      <main className="st-wrap st-signin">
        <div className="st-signin-copy">
          <p className="st-eyebrow">Welcome</p>
          <h1>Sign in to build your website</h1>
          <p className="st-lead">
            Use the Google account you manage your business listing with. It helps us confirm the listing is yours
            when you are ready to publish.
          </p>
          <ul className="st-ticks">
            <li>Your draft is saved as you go</li>
            <li>Nothing is published until you say so</li>
            <li>We never post anything to your Google listing</li>
          </ul>
        </div>
        <SignInPanel google={googleSignInEnabled} dev={devSignInEnabled} />
      </main>
    </>
  );
}
