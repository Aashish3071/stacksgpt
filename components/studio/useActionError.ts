"use client";

import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { useCallback } from "react";
import { useI18n } from "./I18n";

/**
 * The message to show when a server action never answers: the connection
 * dropped, the server failed, or a new version went live since the page was
 * opened. Uncaught inside a transition, such an error replaces the whole page
 * with "Something went wrong" and loses what was typed. Redirects (to the
 * editor, or to sign in) are passed on to Next.js.
 */
export function useActionError(): (error: unknown) => string {
  const { t } = useI18n();
  return useCallback(
    (error) => {
      unstable_rethrow(error);
      return unstable_isUnrecognizedActionError(error) ? t.chat.updatedReload : t.siteMenu.failed;
    },
    [t],
  );
}

/** For forms with one fixed error text: a failed action counts as "not saved". */
export function failedAction(error: unknown): { ok: false } {
  unstable_rethrow(error);
  return { ok: false };
}
