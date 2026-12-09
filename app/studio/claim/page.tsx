import { redirect } from "next/navigation";
import { requireUser, safeNext } from "@/lib/auth";
import { claimGuestSites, deleteGuest, readClaimToken } from "@/lib/guests";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ g?: string; next?: string }> };

/**
 * Where a guest lands after signing up or in (see the sign-in page): moves
 * the site they built as a guest to their account, then carries on to
 * `next`. Usually the sign-in itself has already moved it (lib/auth.ts);
 * this covers an email confirmed in another browser, without the guest cookie.
 */
export default async function ClaimPage({ searchParams }: Props) {
  const { g, next } = await searchParams;
  const to = safeNext(next);
  const user = await requireUser(`/studio/claim?g=${encodeURIComponent(g ?? "")}&next=${encodeURIComponent(to)}`);
  const guestId = readClaimToken(g);
  if (guestId && guestId !== user.id) {
    try {
      await claimGuestSites(guestId, user.id);
      await deleteGuest(guestId);
    } catch (error) {
      console.error("Claiming a guest site failed:", error);
    }
  }
  redirect(to);
}
