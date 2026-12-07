import Link from "next/link";
import { LogoMark } from "@/components/marketing/Illustrations";
import { LanguageMenu } from "@/components/marketing/Shell";
import type { CurrentUser } from "@/lib/auth";
import { getMessages } from "@/lib/i18n/server";
import { landingPath } from "@/lib/i18n/locales";
import { siteUrl } from "@/app/site";
import { SignOutButton } from "./SignOutButton";

export async function StudioHeader({ user }: { user?: CurrentUser | null }) {
  const { locale, t } = await getMessages();
  return (
    <header className="st-header">
      <div className="st-wrap st-header-in">
        <div className="st-brand">
          {/* The logo goes to the landing page on stacksgpt.com; the tag to the owner's websites. */}
          <a href={siteUrl(landingPath(locale))} className="st-brand-home" aria-label={t.common.home}>
            <LogoMark size={24} />
            <span>StacksGPT</span>
          </a>
          <Link href="/studio" className="st-brand-tag">
            {t.studio.brandTag}
          </Link>
        </div>
        <div className="st-header-end">
          <LanguageMenu locale={locale} landing={false} />
          {user && (
            <div className="st-user">
              <Link href="/studio/account" className="st-user-link" title={t.studio.accountSettings}>
                <span className="st-user-name">{user.name || user.email}</span>
                <span className="st-avatar" aria-hidden>
                  {(user.name || user.email).charAt(0).toUpperCase()}
                </span>
              </Link>
              <SignOutButton label={t.studio.signOut} />
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
