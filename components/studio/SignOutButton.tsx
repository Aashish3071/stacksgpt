"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({ label = "Sign out" }: { label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="st-icon-btn"
      disabled={busy}
      title={label}
      aria-label={label}
      onClick={async () => {
        setBusy(true);
        await authClient.signOut();
        router.push("/studio/sign-in");
        router.refresh();
      }}
    >
      <Icon name="logout" />
    </button>
  );
}
