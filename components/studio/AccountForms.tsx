"use client";

import { useActionState, useState } from "react";
import { deleteAccountAction, renameAction, type AccountState } from "@/app/studio/account/actions";

export function RenameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(renameAction, null);
  return (
    <form action={action} className="st-acct-row">
      <label className="st-field st-acct-grow">
        <span>Your name</span>
        <input name="name" type="text" defaultValue={name} maxLength={80} required autoComplete="name" />
      </label>
      <button className="st-btn" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      {state && (
        <p className={state.ok ? "st-hint" : "st-error"} role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}

export function DeleteAccountForm({ liveCount, siteCount }: { liveCount: number; siteCount: number }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(deleteAccountAction, null);
  const [typed, setTyped] = useState("");
  return (
    <form action={action} className="st-acct-delete">
      <p>
        This permanently deletes your account, your {siteCount === 1 ? "website" : `${siteCount} websites`} and your chat history.
        {liveCount > 0 && (
          <>
            {" "}
            <b>
              {liveCount === 1 ? "Your published website goes" : `Your ${liveCount} published websites go`} offline straight away, and
              {liveCount === 1 ? " its address" : " their addresses"} may be taken by someone else.
            </b>
          </>
        )}{" "}
        This cannot be undone. Your Google listing is not affected.
      </p>
      <label className="st-field">
        <span>Type DELETE to confirm</span>
        <input name="confirm" type="text" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </label>
      {state && !state.ok && (
        <p className="st-error" role="alert">
          {state.message}
        </p>
      )}
      <button className="st-btn st-btn-danger" disabled={pending || typed.trim().toUpperCase() !== "DELETE"}>
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
