"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { APIError } from "better-auth/api";
import { deleteAccount, hasPassword, hasRenewingSubscription, renameUser } from "@/lib/account";
import { getAuth, requireUser } from "@/lib/auth";

export type AccountState = { ok: boolean; message: string } | null;

export async function renameAction(_prev: AccountState, form: FormData): Promise<AccountState> {
  const user = await requireUser();
  const name = String(form.get("name") ?? "").replace(/\s+/g, " ").trim();
  if (!name) return { ok: false, message: "Please enter your name." };
  if (name.length > 80) return { ok: false, message: "Please keep your name under 80 characters." };
  await renameUser(user.id, name);
  revalidatePath("/studio", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteAccountAction(_prev: AccountState, form: FormData): Promise<AccountState> {
  const user = await requireUser();
  // The word to type is translated ("LÖSCHEN", "SUPPRIMER"…); English always works too.
  const typed = String(form.get("confirm") ?? "").trim().toUpperCase();
  const word = String(form.get("word") ?? "").trim().toUpperCase();
  if (!typed || (typed !== "DELETE" && typed !== word)) {
    return { ok: false, message: "Type DELETE to confirm." };
  }
  if (await hasRenewingSubscription(user.id)) {
    return { ok: false, message: "A website on your account has a paid plan that will renew. Cancel it on that website's Plan page first, so you are not charged again, then delete your account." };
  }
  // Sign out first so the browser's session cookie is cleared, then delete.
  await getAuth().api.signOut({ headers: await headers() });
  await deleteAccount(user.id);
  redirect("/studio/sign-in?deleted=1");
}

/** Sets a first password, or changes it when the current one is given. */
export async function passwordAction(_prev: AccountState, form: FormData): Promise<AccountState> {
  const user = await requireUser();
  const next = String(form.get("newPassword") ?? "");
  const current = String(form.get("currentPassword") ?? "");
  if (next.length < 8) return { ok: false, message: "Please use at least 8 characters." };
  if (next.length > 128) return { ok: false, message: "Please use at most 128 characters." };
  const auth = getAuth();
  const h = await headers();
  try {
    if (await hasPassword(user.id)) {
      // Keeps this session and signs out everywhere else.
      await auth.api.changePassword({ body: { currentPassword: current, newPassword: next, revokeOtherSessions: true }, headers: h });
    } else {
      await auth.api.setPassword({ body: { newPassword: next }, headers: h });
    }
  } catch (error) {
    if (error instanceof APIError && /password/i.test(String(error.body?.code ?? error.message))) {
      return { ok: false, message: "Your current password is not right." };
    }
    throw error;
  }
  revalidatePath("/studio/account");
  return { ok: true, message: "Your password is saved." };
}
