"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { deleteAccount, renameUser } from "@/lib/account";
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
  // Sign out first so the browser's session cookie is cleared, then delete.
  await getAuth().api.signOut({ headers: await headers() });
  await deleteAccount(user.id);
  redirect("/studio/sign-in?deleted=1");
}
