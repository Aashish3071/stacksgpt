"use client";

import { useActionState } from "react";
import { suspendByAddressAction, type AdminState } from "./actions";

export function SuspendForm() {
  const [state, action, pending] = useActionState<AdminState, FormData>(suspendByAddressAction, null);
  return (
    <form action={action} className="adm-form">
      <label className="st-field">
        <span>Website address</span>
        <input name="address" required maxLength={300} autoComplete="off" placeholder="smile-park.stacksgpt.com or www.smilepark.com" />
      </label>
      <label className="st-field">
        <span>Why (only you see this)</span>
        <input name="reason" maxLength={500} autoComplete="off" />
      </label>
      <button className="st-btn st-btn-danger" disabled={pending}>
        {pending ? "Taking offline…" : "Take offline"}
      </button>
      {state && (
        <p className={state.ok ? "st-hint" : "st-error"} role={state.ok ? "status" : "alert"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
