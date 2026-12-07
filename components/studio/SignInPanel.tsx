"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { en, type Messages } from "@/lib/i18n/messages/en";

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function SignInPanel({
  google,
  dev,
  next = "/studio",
  t = en.signIn,
}: {
  google: boolean;
  dev: boolean;
  next?: string;
  t?: Messages["signIn"];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function withGoogle() {
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    if (error) {
      setError(t.googleFailed);
      setBusy(false);
    }
  }

  async function withDev(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const name = String(form.get("name") ?? "").trim() || email.split("@")[0];
    const password = "dev-password-1234";
    setBusy(true);
    setError(null);
    const signIn = await authClient.signIn.email({ email, password });
    const error = signIn.error ? (await authClient.signUp.email({ email, password, name })).error : null;
    if (error) {
      setError(error.message ?? "Could not sign in.");
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <div className="st-card st-signin-card">
      <h2>{t.cardTitle}</h2>
      {google ? (
        <button type="button" className="st-google" onClick={withGoogle} disabled={busy}>
          <GoogleG />
          {t.google}
        </button>
      ) : (
        <p className="st-note">
          Google sign-in is not set up on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it.
        </p>
      )}

      {dev && (
        <form className="st-dev" onSubmit={withDev}>
          <p className="st-dev-title">Local development sign-in</p>
          <label className="st-field">
            <span>Email</span>
            <input name="email" type="email" required defaultValue="owner@example.com" autoComplete="email" />
          </label>
          <label className="st-field">
            <span>Name</span>
            <input name="name" type="text" defaultValue="Test Owner" autoComplete="name" />
          </label>
          <button className="st-btn st-btn-dark" disabled={busy}>
            Sign in for testing
          </button>
          <p className="st-hint">Shown only when DEV_SIGN_IN=1, never in production.</p>
        </form>
      )}

      {error && (
        <p className="st-error" role="alert">
          {error}
        </p>
      )}

      <p className="st-hint st-legal">
        {t.legalBefore} <a href="/terms">{t.legalTerms}</a> {t.legalAnd} <a href="/privacy">{t.legalPrivacy}</a>
        {t.legalAfter}
      </p>
    </div>
  );
}
