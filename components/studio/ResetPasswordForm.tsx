"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import type { Messages } from "@/lib/i18n/messages/en";

export function ResetPasswordForm({ token, t }: { token: string; t: Messages["resetPassword"] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password") ?? "");
    const again = String(form.get("again") ?? "");
    if (password.length < 8) return setError(t.tooShort);
    if (password !== again) return setError(t.mismatch);
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) {
      setError(error.code === "INVALID_TOKEN" ? t.expired : t.failed);
      setBusy(false);
      return;
    }
    router.push("/studio/sign-in?reset=done");
  }

  return (
    <form className="st-email" onSubmit={save}>
      <label className="st-field">
        <span>{t.newLabel}</span>
        <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" autoFocus />
        <span className="st-hint">{t.hint}</span>
      </label>
      <label className="st-field">
        <span>{t.confirmLabel}</span>
        <input name="again" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
      </label>
      <button className="st-btn" disabled={busy}>
        {busy ? t.saving : t.button}
      </button>
      {error && (
        <p className="st-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
