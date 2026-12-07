"use client";

import { useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { GoogleG } from "./SignInPanel";
import { deleteAccountAction, passwordAction, renameAction, type AccountState } from "@/app/studio/account/actions";
import { useI18n } from "./I18n";

export function RenameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(renameAction, null);
  const { t, msg } = useI18n();
  return (
    <form action={action} className="st-acct-row">
      <label className="st-field st-acct-grow">
        <span>{t.account.yourName}</span>
        <input name="name" type="text" defaultValue={name} maxLength={80} required autoComplete="name" />
      </label>
      <button className="st-btn" disabled={pending}>
        {pending ? t.account.saving : t.account.save}
      </button>
      {state && (
        <p className={state.ok ? "st-hint" : "st-error"} role="status">
          {msg(state.message)}
        </p>
      )}
    </form>
  );
}

export function DeleteAccountForm({ liveCount, siteCount }: { liveCount: number; siteCount: number }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(deleteAccountAction, null);
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const { t, msg, count } = useI18n();
  const word = t.account.deleteWord;
  if (!open) {
    return (
      <div className="st-acct-danger-row">
        <div>
          <p className="st-acct-danger-title">{t.account.deleteTitle}</p>
          <p className="st-hint">{t.account.dangerLead}</p>
        </div>
        <button type="button" className="st-btn st-btn-ghost st-btn-sm st-btn-danger-ghost" onClick={() => setOpen(true)}>
          {t.account.deleteTitle}
        </button>
      </div>
    );
  }
  return (
    <form action={action} className="st-acct-delete">
      <p>
        {count(siteCount, t.account.deleteIntro)}
        {liveCount > 0 && (
          <>
            {" "}
            <b>{count(liveCount, t.account.deleteLive)}</b>
          </>
        )}{" "}
        {t.account.deleteFinal}
      </p>
      <label className="st-field">
        <span>{t.account.deleteConfirm.replace("{word}", word)}</span>
        <input name="confirm" type="text" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      {state && !state.ok && (
        <p className="st-error" role="alert">
          {msg(state.message)}
        </p>
      )}
      <input type="hidden" name="word" value={word} />
      <div className="st-acct-actions">
        <button className="st-btn st-btn-danger" disabled={pending || typed.trim().toUpperCase() !== word.toUpperCase()}>
          {pending ? t.account.deleting : t.account.deleteButton}
        </button>
        <button type="button" className="st-link-btn" onClick={() => setOpen(false)}>
          {t.account.cancel}
        </button>
      </div>
    </form>
  );
}

/** Sign-in methods: Google, the email link and the password, which can be set or changed here. */
export function SignInMethods({ google, email, password }: { google: boolean; email: boolean; password: boolean }) {
  const { t } = useI18n();
  const a = t.account;
  const [open, setOpen] = useState(false);
  const [isSet, setIsSet] = useState(password);
  return (
    <ul className="st-methods">
      {google && (
        <li>
          <span className="st-method-icon" aria-hidden>
            <GoogleG />
          </span>
          <span className="st-method-name">{a.google}</span>
          <span className="st-badge is-live">{a.googleOn}</span>
        </li>
      )}
      {email && (
        <li>
          <span className="st-method-icon" aria-hidden>
            <Icon name="mail" size={18} />
          </span>
          <span className="st-method-name">
            {a.emailLink}
            <small>{a.emailLinkOn}</small>
          </span>
        </li>
      )}
      {email && (
        <li className="st-method-password">
          <span className="st-method-icon" aria-hidden>
            <Icon name="lock" size={18} />
          </span>
          <span className="st-method-name">
            {a.password}
            <small>{isSet ? a.passwordLeadSet : a.passwordLeadNone}</small>
          </span>
          {!open && (
            <span className="st-method-end">
              <span className={`st-badge ${isSet ? "is-live" : ""}`}>{isSet ? a.passwordOn : a.passwordOff}</span>
              <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={() => setOpen(true)}>
                {isSet ? a.changePassword : a.setPassword}
              </button>
            </span>
          )}
          {open && (
            <PasswordForm
              hasPassword={isSet}
              onCancel={() => setOpen(false)}
              onSaved={() => {
                setIsSet(true);
                setOpen(false);
              }}
            />
          )}
        </li>
      )}
    </ul>
  );
}

export function PasswordForm({ hasPassword, onCancel, onSaved }: { hasPassword: boolean; onCancel?: () => void; onSaved?: () => void }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(passwordAction, null);
  const { t, msg } = useI18n();
  const a = t.account;
  const isSet = hasPassword;
  useEffect(() => {
    if (state?.ok) onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to a new result only
  }, [state]);
  return (
    <form action={action} className="st-acct-password">
      {isSet && (
        <label className="st-field">
          <span>{a.currentPassword}</span>
          <input name="currentPassword" type="password" required autoComplete="current-password" maxLength={128} />
        </label>
      )}
      <label className="st-field">
        <span>{a.newPassword}</span>
        <input name="newPassword" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
        <span className="st-hint">{a.passwordHint}</span>
      </label>
      <div className="st-acct-actions">
        <button className="st-btn st-btn-sm" disabled={pending}>
          {pending ? a.saving : isSet ? a.changePassword : a.setPassword}
        </button>
        {onCancel && (
          <button type="button" className="st-link-btn" onClick={onCancel}>
            {a.cancel}
          </button>
        )}
      </div>
      {state && !state.ok && (
        <p className={state.ok ? "st-hint" : "st-error"} role="status">
          {msg(state.message)}
        </p>
      )}
    </form>
  );
}
