import Link from "next/link";
import { DeleteAccountForm, PasswordForm, RenameForm } from "@/components/studio/AccountForms";
import { StudioHeader } from "@/components/studio/StudioHeader";
import { Icon } from "@/components/ui/Icon";
import { requireUser } from "@/lib/auth";
import { listSites } from "@/lib/sites/store";
import { hasPassword } from "@/lib/account";
import { emailSignInEnabled } from "@/lib/env";
import type { Metadata } from "next";
import { getBuilder } from "@/lib/i18n/builder/server";

export async function generateMetadata(): Promise<Metadata> {
  const { b } = await getBuilder();
  return { title: b.account.metaTitle };
}
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/studio/account");
  const [sites, passwordSet] = await Promise.all([listSites(user.id), hasPassword(user.id)]);
  const liveCount = sites.filter((s) => s.published).length;
  const t = (await getBuilder()).b.account;

  return (
    <>
      <StudioHeader user={user} />
      <main className="st-wrap st-page st-acct">
        <h1>{t.title}</h1>

        <section className="st-card st-acct-card">
          <h2>{t.profile}</h2>
          <RenameForm name={user.name} />
          <div className="st-field">
            <span>{t.email}</span>
            <p className="st-acct-value">{user.email}</p>
            <span className="st-hint">{t.emailHint}</span>
          </div>
        </section>

        {emailSignInEnabled && (
          <section className="st-card st-acct-card">
            <h2>{t.passwordTitle}</h2>
            <PasswordForm hasPassword={passwordSet} />
          </section>
        )}

        <section className="st-card st-acct-card">
          <h2>{t.dataTitle}</h2>
          <p>
            {t.dataTextBefore} <a href="/privacy">{t.dataPrivacy}</a> {t.dataTextAfter}
          </p>
          <a className="st-btn st-btn-ghost" href="/api/account/export" download>
            <Icon name="download" size={16} />
            {t.download}
          </a>
        </section>

        <section className="st-card st-acct-card st-acct-danger">
          <h2>{t.deleteTitle}</h2>
          <DeleteAccountForm liveCount={liveCount} siteCount={sites.length} />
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
