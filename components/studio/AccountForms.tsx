"use client";

import { useActionState, useState } from "react";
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
  const { t, msg, count } = useI18n();
  const word = t.account.deleteWord;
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
      <button className="st-btn st-btn-danger" disabled={pending || typed.trim().toUpperCase() !== word.toUpperCase()}>
        {pending ? t.account.deleting : t.account.deleteButton}
      </button>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(passwordAction, null);
  const { t, msg } = useI18n();
  const a = t.account;
  // After a first password is saved, the form asks for it next time.
  const isSet = hasPassword || Boolean(state?.ok);
  return (
    <form action={action} className="st-acct-password" key={isSet ? "set" : "new"}>
      <p>{isSet ? a.passwordLeadSet : a.passwordLeadNone}</p>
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
      <button className="st-btn" disabled={pending}>
        {pending ? a.saving : isSet ? a.changePassword : a.setPassword}
      </button>
      {state && (
        <p className={state.ok ? "st-hint" : "st-error"} role="status">
          {msg(state.message)}
        </p>
      )}
    </form>
  );
}
