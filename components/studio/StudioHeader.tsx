import Link from "next/link";
import { LogoMark } from "@/components/marketing/Illustrations";
import type { CurrentUser } from "@/lib/auth";
import { SignOutButton } from "./SignOutButton";

export function StudioHeader({ user }: { user?: CurrentUser | null }) {
  return (
    <header className="st-header">
      <div className="st-wrap st-header-in">
        <Link href="/studio" className="st-brand">
          <LogoMark size={24} />
          <span>StacksGPT</span>
          <span className="st-brand-tag">Websites</span>
        </Link>
        {user && (
          <div className="st-user">
            <Link href="/studio/account" className="st-user-link" title="Account settings">
              <span className="st-user-name">{user.name || user.email}</span>
              <span className="st-avatar" aria-hidden>
                {(user.name || user.email).charAt(0).toUpperCase()}
              </span>
            </Link>
            <SignOutButton />
          </div>
        )}
      </div>
    </header>
  );
}
