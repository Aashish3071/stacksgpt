import Link from "next/link";
import { DeleteAccountForm, RenameForm } from "@/components/studio/AccountForms";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { listSites } from "@/lib/sites/store";

export const metadata = { title: "Account settings" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/studio/account");
  const sites = await listSites(user.id);
  const liveCount = sites.filter((s) => s.published).length;

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>Account settings</h1>

        <section className="st-card st-acct-card">
          <h2>Profile</h2>
          <RenameForm name={user.name} />
          <div className="st-field">
            <span>Email</span>
            <p className="st-acct-value">{user.email}</p>
            <span className="st-hint">This is the Google account you sign in with.</span>
          </div>
        </section>

        <section className="st-card st-acct-card">
          <h2>Your data</h2>
          <p>
            Download a copy of everything we keep about you: your profile, your websites, their history and your chats with the AI
            editor. Read the <a href="/privacy">Privacy Policy</a> for what we collect and why.
          </p>
          <a className="st-btn st-btn-ghost" href="/api/account/export" download>
            <Icon name="download" size={16} />
            Download my data
          </a>
        </section>

        <section className="st-card st-acct-card st-acct-danger">
          <h2>Delete account</h2>
          <DeleteAccountForm liveCount={liveCount} siteCount={sites.length} />
        </section>

        <p className="st-back">
          <Link href="/studio">
            <Icon name="arrowLeft" size={16} />
            Back to your websites
          </Link>
        </p>
      </main>
    </>
  );
}
