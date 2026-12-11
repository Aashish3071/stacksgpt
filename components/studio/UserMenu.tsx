"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import posthog from "posthog-js";
import { authClient } from "@/lib/auth-client";

type Labels = { menu: string; yourWebsites: string; editProfile: string; accountSettings: string; signOut: string; help: string; subscription: string };

/** The signed-in owner's menu in the Studio header: websites, profile and account, sign out. */
export function UserMenu({ id, guest = false, name, email, t }: { id: string; guest?: boolean; name: string; email: string; t: Labels }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const display = name || email.split("@")[0];

  // Tell PostHog who the owner is, by account id. This header renders on every signed-in
  // page, so it covers a fresh sign-in (Google and email-link redirects too) and a refresh.
  // Guests stay anonymous: signing up then merges their activity into the new account.
  useEffect(() => {
    if (guest || !id || !posthog.__loaded) return;
    if (posthog.get_distinct_id() === id) return;
    posthog.identify(id, { email, ...(name ? { name } : {}) });
  }, [id, guest, email, name]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    setBusy(true);
    await authClient.signOut();
    // Start the next visitor on this browser as a fresh anonymous user.
    if (posthog.__loaded) posthog.reset();
    router.push("/studio/sign-in");
    router.refresh();
  }

  return (
    <div className="st-user-menu" ref={ref}>
      <button type="button" className="st-user-btn" aria-haspopup="menu" aria-expanded={open} aria-label={t.menu} onClick={() => setOpen((o) => !o)}>
        <span className="st-avatar" aria-hidden>
          {display.charAt(0).toUpperCase()}
        </span>
        <span className="st-user-name">{display}</span>
        <Icon name="chevronDown" size={15} />
      </button>
      {open && (
        <div className="st-menu" role="menu">
          <div className="st-menu-head">
            <p className="st-menu-name">{display}</p>
            <p className="st-menu-email">{email}</p>
          </div>
          <Link href="/studio" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="layout" size={16} />
            {t.yourWebsites}
          </Link>
          <Link href="/studio/account" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="sliders" size={16} />
            {t.editProfile}
          </Link>
          <Link href="/studio/billing" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="file" size={16} />
            {t.subscription}
          </Link>
          <Link href="/studio/help" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="mail" size={16} />
            {t.help}
          </Link>
          <button type="button" role="menuitem" onClick={() => void signOut()} disabled={busy}>
            <Icon name="logout" size={16} />
            {t.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
