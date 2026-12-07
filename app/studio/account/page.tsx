import Link from "next/link";
import { DeleteAccountForm, RenameForm, SignInMethods } from "@/components/studio/AccountForms";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { signInMethods } from "@/lib/account";
import { emailSignInEnabled } from "@/lib/env";
import { listSites } from "@/lib/sites/store";
import type { Metadata } from "next";
import { getBuilder } from "@/lib/i18n/builder/server";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.account.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/studio/account");
  const [sites, methods] = await Promise.all([listSites(user.id), signInMethods(user.id)]);
  const liveCount = sites.filter((s) => s.published).length;
  const t = (await getBuilder()).b.account;
  const display = user.name || user.email.split("@")[0];

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>{t.title}</h1>

        <section className="st-card st-acct-card">
          <div className="st-acct-head">
            <span className="st-acct-avatar" aria-hidden>
              {display.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="st-acct-name">{display}</p>
              <p className="st-acct-email">{user.email}</p>
            </div>
          </div>
          <RenameForm name={user.name} />
        </section>

        <section className="st-card st-acct-card">
          <h2>{t.signInTitle}</h2>
          <SignInMethods google={methods.google} email={emailSignInEnabled} password={methods.password} />
        </section>

        <section className="st-acct-foot">
          <DeleteAccountForm liveCount={liveCount} siteCount={sites.length} />
          {/* Owners in Europe have the right to a copy of their data (GDPR art. 20). */}
          <a className="st-acct-data" href="/api/account/export" download>
            <Icon name="download" size={15} />
            {t.dataLink}
          </a>
        </section>

        <p className="st-back">
          <Link href="/studio">
            <Icon name="arrowLeft" size={16} />
            {t.back}
          </Link>
        </p>
      </main>
    </>
  );
}
