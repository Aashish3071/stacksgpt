"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { authClient } from "@/lib/auth-client";
import { en, type Messages } from "@/lib/i18n/messages/en";

export function GoogleG() {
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
  email: emailEnabled = false,
  dev,
  next = "/studio",
  linkError = false,
  resetDone = false,
  t = en.signIn,
}: {
  google: boolean;
  /** Offer sign-in by an emailed one-time link. */
  email?: boolean;
  dev: boolean;
  next?: string;
  /** The owner came back from an expired or used email link. */
  linkError?: boolean;
  /** The owner has just chosen a password. */
  resetDone?: boolean;
  t?: Messages["signIn"];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(linkError ? t.linkExpired : null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [sentKind, setSentKind] = useState<"link" | "reset">("link");
  const [resent, setResent] = useState(false);
  const [mode, setMode] = useState<"link" | "password">(resetDone ? "password" : "link");
  const [address, setAddress] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);

  async function withPassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.email({ email: address.trim(), password });
    if (error) {
      setError(t.passwordWrong);
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  async function requestReset(target: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email: target, redirectTo: "/studio/reset-password" });
    setBusy(false);
    if (error) {
      setError(t.emailFailed);
      return false;
    }
    return true;
  }

  async function forgot() {
    if (!emailRef.current?.reportValidity()) return;
    const target = address.trim();
    if (await requestReset(target)) {
      setSentKind("reset");
      setSentTo(target);
    }
  }

  async function sendLink(address: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    const { error } = await authClient.signIn.magicLink({
      email: address,
      callbackURL: next,
      newUserCallbackURL: next,
      errorCallbackURL: `/studio/sign-in?link=expired&next=${encodeURIComponent(next)}`,
    });
    setBusy(false);
    if (error) {
      setError(t.emailFailed);
      return false;
    }
    return true;
  }

  async function withEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const address = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (mode === "password") return;
    if (!address) return;
    if (await sendLink(address)) {
      setSentKind("link");
      setSentTo(address);
    }
  }

  async function resend() {
    if (!sentTo) return;
    setResent(false);
    if (await (sentKind === "reset" ? requestReset(sentTo) : sendLink(sentTo))) setResent(true);
  }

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

  if (sentTo) {
    return (
      <div className="st-card st-signin-card st-sent" role="status">
        <span className="st-sent-icon" aria-hidden>
          <Icon name="mail" size={22} />
        </span>
        <h2>{t.sentTitle}</h2>
        <p className="st-sent-text">
          {(sentKind === "reset" ? t.resetSentText : t.sentText).split("{email}")[0]}
          <b>{sentTo}</b>
          {(sentKind === "reset" ? t.resetSentText : t.sentText).split("{email}")[1]}
        </p>
        {sentKind === "link" && <p className="st-hint">{t.sentHint}</p>}
        <div className="st-sent-actions">
          <button type="button" className="st-btn st-btn-ghost" onClick={() => void resend()} disabled={busy}>
            {busy ? t.emailSending : resent ? t.resent : t.resend}
          </button>
          <button
            type="button"
            className="st-link-btn"
            onClick={() => {
              setSentTo(null);
              setResent(false);
              setError(null);
            }}
          >
            {t.useAnother}
          </button>
        </div>
        {error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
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

      {emailEnabled && (
        <>
          {google && (
            <p className="st-or" aria-hidden>
              <span>{t.or}</span>
            </p>
          )}
          {resetDone && (
            <p className="st-success" role="status">
              <Icon name="check" size={15} />
              {t.resetDone}
            </p>
          )}
          <form className="st-email" onSubmit={mode === "password" ? withPassword : withEmail}>
            <label className="st-field">
              <span>{t.emailLabel}</span>
              <input
                ref={emailRef}
                name="email"
                type="email"
                required
                autoComplete={mode === "password" ? "username" : "email"}
                inputMode="email"
                placeholder={t.emailPlaceholder}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>
            {mode === "password" && (
              <label className="st-field">
                <span>{t.passwordLabel}</span>
                <input name="password" type="password" required autoComplete="current-password" maxLength={128} autoFocus={!resetDone} />
              </label>
            )}
            <button className="st-btn" disabled={busy}>
              {mode === "password" ? (
                busy ? t.signingIn : t.passwordButton
              ) : (
                <>
                  <Icon name="mail" size={16} />
                  {busy ? t.emailSending : t.emailButton}
                </>
              )}
            </button>
            <div className="st-email-alt">
              <button
                type="button"
                className="st-link-btn"
                onClick={() => {
                  setMode(mode === "password" ? "link" : "password");
                  setError(null);
                }}
              >
                {mode === "password" ? t.useLink : t.usePassword}
              </button>
              {mode === "password" && (
                <button type="button" className="st-link-btn" onClick={() => void forgot()} disabled={busy}>
                  {t.forgot}
                </button>
              )}
            </div>
          </form>
        </>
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
