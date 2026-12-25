"use client";

import { useState, useTransition } from "react";
import Link from "@/components/studio/StudioLink";
import { checkCodeAction, sendCodeAction } from "@/app/studio/sites/[id]/verify/actions";
import { Icon } from "@/components/ui/Icon";
import type { Channel, ClaimOptions } from "@/lib/ownership/server";
import { useI18n } from "./I18n";
import { useActionError } from "./useActionError";

/**
 * Proving the owner runs the business: choose the listing's phone (text or
 * call) or an address at its website's domain, then type the code.
 */
export function VerifyListing({
  siteId,
  businessName,
  options,
  support,
}: {
  siteId: string;
  businessName: string;
  options: ClaimOptions;
  support: string;
}) {
  const { t: all, msg } = useI18n();
  const t = all.verify;
  const [verified, setVerified] = useState(options.verified);
  const [sent, setSent] = useState<{ channel: Channel; email: string | null } | null>(
    options.pending ? { channel: options.pending.channel, email: options.pending.target } : null,
  );
  const [email, setEmail] = useState(options.domain ? `info@${options.domain}` : "");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const actionError = useActionError();
  const failed = (e: unknown) => ({ ok: false as const, message: actionError(e) });
  const fill = (text: string) =>
    text
      .replace(/\{name\}/g, businessName)
      .replace(/\{phone\}/g, options.phone ?? "")
      .replace(/\{domain\}/g, options.domain ?? "")
      .replace(/\{email\}/g, sent?.email ?? support);

  function send(channel: Channel) {
    setError(null);
    start(async () => {
      const result = await sendCodeAction(siteId, channel, channel === "email" ? email : undefined).catch(failed);
      if (!result.ok) {
        setError(msg(result.message));
        return;
      }
      setCode("");
      setSent({ channel, email: channel === "email" ? email.trim().toLowerCase() : null });
    });
  }

  function confirm() {
    if (!sent) return;
    setError(null);
    start(async () => {
      const result = await checkCodeAction(siteId, code).catch(failed);
      if (result.ok) {
        setVerified(true);
        return;
      }
      setError(msg(result.message));
    });
  }

  if (verified) {
    return (
      <div className="st-card st-dom-card">
        <p className="st-dom-name">
          <Icon name="check" size={18} /> {t.doneTitle}
        </p>
        <p>{fill(t.doneText)}</p>
        <p>
          <Link className="st-btn" href={`/studio/sites/${siteId}?publish=1`}>
            {t.backToPublish}
          </Link>
        </p>
      </div>
    );
  }

  const errorLine = error && (
    <p className="st-error" role="alert">
      {error}
    </p>
  );
  const helpLine = <p className="st-hint">{t.help.replace("{email}", support)}</p>;

  if (sent) {
    const sentText = sent.channel === "sms" ? t.sentSms : sent.channel === "call" ? t.sentCall : t.sentEmail;
    return (
      <form
        className="st-card st-dom-card"
        onSubmit={(e) => {
          e.preventDefault();
          confirm();
        }}
      >
        <p className="st-dom-name">{t.codeTitle}</p>
        <p>{fill(sentText)}</p>
        <label className="st-field">
          <span>{t.codeLabel}</span>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ""))}
            required
            autoFocus
          />
        </label>
        {errorLine}
        <div className="st-dom-actions">
          <button className="st-btn" disabled={pending || code.replace(/\D/g, "").length < 4}>
            {pending ? t.checking : t.confirm}
          </button>
          <button type="button" className="st-btn st-btn-ghost" disabled={pending} onClick={() => send(sent.channel)}>
            {t.resend}
          </button>
          <button
            type="button"
            className="st-btn st-btn-ghost"
            disabled={pending}
            onClick={() => {
              setSent(null);
              setError(null);
            }}
          >
            {t.other}
          </button>
        </div>
        {helpLine}
      </form>
    );
  }

  if (!options.phone && !options.domain) {
    return (
      <div className="st-card st-dom-card">
        <p className="st-dom-name">{t.noneTitle}</p>
        <p>{t.noneText.replace("{email}", support)}</p>
        <p>
          <a className="st-btn" href={`mailto:${support}?subject=${encodeURIComponent(`Verify ${businessName}`)}`}>
            {support}
          </a>
        </p>
      </div>
    );
  }

  return (
    <>
      {options.phone && (
        <div className="st-card st-dom-card">
          <p className="st-dom-name">{t.phoneTitle}</p>
          <p>{fill(t.phoneText)}</p>
          <div className="st-dom-actions">
            <button type="button" className="st-btn" disabled={pending} onClick={() => send("sms")}>
              {pending ? t.sending : t.sms}
            </button>
            <button type="button" className="st-btn st-btn-ghost" disabled={pending} onClick={() => send("call")}>
              {t.call}
            </button>
          </div>
        </div>
      )}
      {options.domain && (
        <form
          className="st-card st-dom-card"
          onSubmit={(e) => {
            e.preventDefault();
            send("email");
          }}
        >
          <p className="st-dom-name">{t.emailTitle}</p>
          <p>{fill(t.emailText)}</p>
          <label className="st-field">
            <span>{t.emailLabel}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </label>
          <div className="st-dom-actions">
            <button className="st-btn" disabled={pending}>
              {pending ? t.sending : t.emailSend}
            </button>
          </div>
        </form>
      )}
      {errorLine}
      {helpLine}
    </>
  );
}
