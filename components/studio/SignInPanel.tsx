"use client";

import { track } from "@/lib/track";
import Link from "@/components/studio/StudioLink";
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

type Mode = "signup" | "login" | "link";
type Sent = { kind: "link" | "reset" | "verify"; to: string };

/**
 * Sign up and log in: Google, or email and password. Signing up sends a
 * confirmation link first; logging in can also use a one-time email link.
 */
export function SignInPanel({
  google,
  email: emailEnabled = false,
  dev,
  next = "/studio",
  linkError = false,
  resetDone = false,
  initialMode = "login",
  t = en.signIn,
}: {
  google: boolean;
  /** Offer email and password, and the emailed one-time link. */
  email?: boolean;
  dev: boolean;
  next?: string;
  /** The owner came back from an expired or used email link. */
  linkError?: boolean;
  /** The owner has just chosen a password. */
  resetDone?: boolean;
  initialMode?: "signup" | "login";
  t?: Messages["signIn"];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(resetDone ? "login" : initialMode);
  const [error, setError] = useState<string | null>(linkError ? t.linkExpired : null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [resent, setResent] = useState(false);
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  function switchTo(m: Mode) {
    setMode(m);
    setError(null);
  }

  async function withGoogle() {
    setBusy(true);
    setError(null);
    track("sign_up", { method: "google" });
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: next });
    if (error) {
      setError(t.googleFailed);
      setBusy(false);
    }
  }

  async function signUp(target: string) {
    const { error } = await authClient.signUp.email({ email: target, password, name: "", callbackURL: next });
    if (!error) {
      track("sign_up", { method: "email" });
      return setSent({ kind: "verify", to: target });
    }
    if (error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      setMode("login");
      return setError(t.exists);
    }
    if (error.code === "PASSWORD_TOO_SHORT") return setError(t.tooShort);
    setError(t.emailFailed);
  }

  async function logIn(target: string) {
    const { error } = await authClient.signIn.email({ email: target, password, callbackURL: next });
    if (!error) {
      router.push(next);
      router.refresh();
      return;
    }
    if (error.code === "EMAIL_NOT_VERIFIED") return setError(t.notVerified);
    setError(t.passwordWrong);
  }

  async function sendLink(target: string): Promise<boolean> {
    const { error } = await authClient.signIn.magicLink({
      email: target,
      callbackURL: next,
      newUserCallbackURL: next,
      errorCallbackURL: `/studio/sign-in?link=expired&next=${encodeURIComponent(next)}`,
    });
    if (error) setError(t.emailFailed);
    return !error;
  }

  async function requestReset(target: string): Promise<boolean> {
    const { error } = await authClient.requestPasswordReset({ email: target, redirectTo: "/studio/reset-password" });
    if (error) setError(t.emailFailed);
    return !error;
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const target = address.trim();
    if (!target) return;
    if (mode !== "link" && password.length < 8 && mode === "signup") return setError(t.tooShort);
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") await signUp(target);
      else if (mode === "login") await logIn(target);
      else if (await sendLink(target)) setSent({ kind: "link", to: target });
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    if (!emailRef.current?.reportValidity()) return;
    const target = address.trim();
    setBusy(true);
    setError(null);
    if (await requestReset(target)) setSent({ kind: "reset", to: target });
    setBusy(false);
  }

  async function resend() {
    if (!sent) return;
    setResent(false);
    setBusy(true);
    let ok = false;
    if (sent.kind === "link") ok = await sendLink(sent.to);
    else if (sent.kind === "reset") ok = await requestReset(sent.to);
    else ok = !(await authClient.sendVerificationEmail({ email: sent.to, callbackURL: next })).error;
    setBusy(false);
    setResent(ok);
  }

  async function withDev(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const devEmail = String(form.get("email") ?? "").trim();
    const name = String(form.get("name") ?? "").trim() || devEmail.split("@")[0];
    const devPassword = "dev-password-1234";
    setBusy(true);
    setError(null);
    const signIn = await authClient.signIn.email({ email: devEmail, password: devPassword });
    const err = signIn.error ? (await authClient.signUp.email({ email: devEmail, password: devPassword, name })).error : null;
    if (err) {
      setError(err.message ?? "Could not sign in.");
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  if (sent) {
    const text = sent.kind === "verify" ? t.verifyText : sent.kind === "reset" ? t.resetSentText : t.sentText;
    const [before, after] = text.split("{email}");
    return (
      <div className="st-auth-card st-sent" role="status">
        <span className="st-sent-icon" aria-hidden>
          <Icon name="mail" size={24} />
        </span>
        <h2>{sent.kind === "verify" ? t.verifyTitle : t.sentTitle}</h2>
        <p className="st-sent-text">
          {before}
          <b>{sent.to}</b>
          {after}
        </p>
        <p className="st-hint">{t.spamHint}</p>
        <div className="st-sent-actions">
          <button type="button" className="st-btn st-btn-ghost" onClick={() => void resend()} disabled={busy}>
            {busy ? t.emailSending : resent ? t.resent : t.resend}
          </button>
          <button
            type="button"
            className="st-link-btn"
            onClick={() => {
              setSent(null);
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

  const isSignUp = mode === "signup";
  return (
    <div className="st-auth-card">
      {emailEnabled && (
        <div className="st-auth-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={isSignUp} onClick={() => switchTo("signup")}>
            {t.tabSignUp}
          </button>
          <button type="button" role="tab" aria-selected={!isSignUp} onClick={() => switchTo("login")}>
            {t.tabLogIn}
          </button>
        </div>
      )}

      <div className="st-auth-head">
        <h2>{isSignUp ? t.signUpTitle : t.logInTitle}</h2>
        <p>{isSignUp ? t.signUpLead : t.logInLead}</p>
      </div>

      {resetDone && (
        <p className="st-success" role="status">
          <Icon name="check" size={15} />
          {t.resetDone}
        </p>
      )}

      {google ? (
        <button type="button" className="st-google" onClick={withGoogle} disabled={busy}>
          <GoogleG />
          {t.google}
        </button>
      ) : (
        !emailEnabled && <p className="st-note">Google sign-in is not set up on this server yet.</p>
      )}

      {emailEnabled && (
        <>
          {google && (
            <p className="st-or" aria-hidden>
              <span>{t.or}</span>
            </p>
          )}
          <form className="st-email" onSubmit={submit}>
            <label className="st-field">
              <span>{t.emailLabel}</span>
              <input
                ref={emailRef}
                name="email"
                type="email"
                required
                autoComplete={isSignUp ? "email" : "username"}
                inputMode="email"
                placeholder={t.emailPlaceholder}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </label>
            {mode !== "link" && (
              <label className="st-field">
                <span className="st-label-row">
                  {t.passwordLabel}
                  {mode === "login" && (
                    <button type="button" className="st-link-btn" onClick={() => void forgot()} disabled={busy}>
                      {t.forgotShort}
                    </button>
                  )}
                </span>
                <span className="st-password">
                  <input
                    name="password"
                    type={reveal ? "text" : "password"}
                    required
                    minLength={isSignUp ? 8 : undefined}
                    maxLength={128}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    placeholder={isSignUp ? t.passwordPlaceholder : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="st-reveal" onClick={() => setReveal((r) => !r)} aria-pressed={reveal}>
                    {reveal ? t.hide : t.show}
                  </button>
                </span>
              </label>
            )}
            <button className="st-btn st-btn-lg st-auth-submit" disabled={busy}>
              {mode === "signup"
                ? busy
                  ? t.creating
                  : t.createAccount
                : mode === "login"
                  ? busy
                    ? t.signingIn
                    : t.logIn
                  : busy
                    ? t.emailSending
                    : t.emailButton}
            </button>
            {mode !== "signup" && (
              <button type="button" className="st-link-btn st-auth-alt" onClick={() => switchTo(mode === "link" ? "login" : "link")}>
                {mode === "link" ? t.usePassword : t.useLink}
              </button>
            )}
          </form>
        </>
      )}

      {error && (
        <p className="st-error" role="alert">
          {error}
        </p>
      )}

      {emailEnabled && (
        <p className="st-auth-switch">
          {isSignUp ? t.haveAccount : t.noAccount}{" "}
          <button type="button" className="st-link-btn" onClick={() => switchTo(isSignUp ? "login" : "signup")}>
            {isSignUp ? t.tabLogIn : t.tabSignUp}
          </button>
        </p>
      )}

      {dev && (
        <form className="st-dev" onSubmit={withDev}>
          <p className="st-dev-title">Local development sign-in</p>
          <label className="st-field">
            <span>Email</span>
            <input name="email" type="email" required defaultValue="owner@example.com" autoComplete="off" />
          </label>
          <label className="st-field">
            <span>Name</span>
            <input name="name" type="text" defaultValue="Test Owner" autoComplete="off" />
          </label>
          <button className="st-btn st-btn-dark" disabled={busy}>
            Sign in for testing
          </button>
        </form>
      )}

      <p className="st-hint st-legal">
        {t.legalBefore} <Link href="/terms">{t.legalTerms}</Link> {t.legalAnd} <Link href="/privacy">{t.legalPrivacy}</Link>
        {t.legalAfter}
      </p>
    </div>
  );
}
