import Link from "@/components/studio/StudioLink";
import Image from "next/image";
import { LanguageMenu } from "@/components/marketing/Shell";
import type { CurrentUser } from "@/lib/auth";
import { getMessages } from "@/lib/i18n/server";
import { landingPath } from "@/lib/i18n/locales";
import { siteUrl } from "@/app/site";
import { UserMenu } from "./UserMenu";

export async function StudioHeader({ user }: { user?: CurrentUser | null }) {
  const { locale, t } = await getMessages();
  return (
    <header className="st-header">
      <div className="st-wrap st-header-in">
        <div className="st-brand">
          {/* The logo goes to the landing page on stacksgpt.com; the tag to the owner's websites. */}
          <a href={siteUrl(landingPath(locale))} className="st-brand-home" aria-label={t.common.home}>
            <Image src="/images/stacksgpt-angular-white.png" width={600} height={166} className="st-brand-lockup" alt="" priority />
          </a>
          <Link href="/studio" className="st-brand-tag">
            {t.studio.brandTag}
          </Link>
        </div>
        <div className="st-header-end">
          <LanguageMenu locale={locale} landing={false} />
          {user && <UserMenu id={user.isAnonymous ? undefined : user.id} name={user.name} email={user.email} t={t.studio} />}
        </div>
      </div>
    </header>
  );
}
