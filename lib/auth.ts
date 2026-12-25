import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous, magicLink } from "better-auth/plugins";
import { headers } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/lib/db";
import { claimGuestSites, clientIp, guestBlocked, removeOldGuests, type GuestBlock } from "@/lib/guests";
import { sendResetEmail, sendSignInEmail, sendVerifyEmail } from "@/lib/email";
import { devSignInEnabled, emailSignInEnabled, env, googleSignInEnabled } from "@/lib/env";
import { getLocale } from "@/lib/i18n/server";
import { captureStudio } from "@/lib/posthog-server";
import { eq } from "drizzle-orm";

/**
 * Locally, localhost serves the builder and 127.0.0.1 the homepage, so
 * sign-in has to accept both. Production trusts only the app's own address.
 */
function localOrigins(): string[] {
  if (env.isProduction) return [];
  const url = new URL(env.appUrl);
  if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return [];
  const port = url.port ? `:${url.port}` : "";
  return [`${url.protocol}//localhost${port}`, `${url.protocol}//127.0.0.1${port}`];
}

function createAuth() {
  return betterAuth({
    appName: "StacksGPT",
    baseURL: env.appUrl,
    // Guests are started only on the server (ownerOrNewGuest), after the
    // per-address and daily guest limits. Calling the plugin's endpoint
    // straight from a script would skip those limits, so it is closed.
    disabledPaths: ["/sign-in/anonymous"],
    trustedOrigins: localOrigins(),
    secret: env.authSecret ?? (env.isProduction ? undefined : "dev-only-secret-change-me-0123456789"),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
        rateLimit: schema.rateLimit,
      },
    }),
    // Request limits are kept in the database so every server shares them.
    // The sensitive ones that send email are limited per address per hour.
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/magic-link": { window: 3600, max: 6 },
        "/sign-up/email": { window: 3600, max: 10 },
        "/request-password-reset": { window: 3600, max: 5 },
        "/send-verification-email": { window: 3600, max: 6 },
      },
    },
    // Product analytics (PostHog): every new account and every sign-in, from
    // the server, so they count even when the browser blocks analytics.
    databaseHooks: {
      user: {
        create: {
          after: async (user, ctx) => {
            if (user.isAnonymous) return;
            await captureStudio("user_signed_up", { id: user.id }, { method: authMethod(ctx?.path) });
          },
        },
      },
      session: {
        create: {
          after: async (session, ctx) => {
            const [row] = await getDb()
              .select({ isAnonymous: schema.user.isAnonymous })
              .from(schema.user)
              .where(eq(schema.user.id, session.userId))
              .limit(1)
              .catch(() => []);
            if (!row || row.isAnonymous) return;
            await captureStudio("user_signed_in", { id: session.userId }, { method: authMethod(ctx?.path) });
          },
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    socialProviders: googleSignInEnabled
      ? {
          google: {
            clientId: env.googleClientId!,
            clientSecret: env.googleClientSecret!,
            prompt: "select_account",
          },
        }
      : {},
    // Email and password: sign-up sends a confirmation link first, so every
    // account has a real address; confirming signs the owner in.
    emailAndPassword: {
      enabled: devSignInEnabled || emailSignInEnabled,
      requireEmailVerification: !devSignInEnabled,
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => sendResetEmail(user.email, url, await getLocale().catch(() => "en" as const)),
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60,
      sendVerificationEmail: async ({ user, url }) => sendVerifyEmail(user.email, url, await getLocale().catch(() => "en" as const)),
    },
    plugins: [
      ...(emailSignInEnabled
        ? [
            // A one-time link by email: signs in existing owners and creates new ones.
            magicLink({
              expiresIn: 60 * 15,
              sendMagicLink: async ({ email, url }) => sendSignInEmail(email, url, await getLocale().catch(() => "en" as const)),
            }),
          ]
        : []),
      // Visitors build a site before signing up, as a guest (lib/guests.ts).
      // Signing up or in from a guest session moves the guest's site to the
      // account; the plugin then deletes the empty guest.
      anonymous({
        generateName: () => "Guest",
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await claimGuestSites(anonymousUser.user.id, newUser.user.id);
          await captureStudio("guest_site_saved", { id: newUser.user.id }, {});
        },
      }),
      nextCookies(),
    ],
  });
}

/** How someone signed up or in, from the auth endpoint that did it. */
function authMethod(path: string | undefined): string {
  if (!path) return "unknown";
  if (path.startsWith("/callback")) return "google";
  if (path.includes("magic-link")) return "email_link";
  if (path.includes("verify-email")) return "email_confirmed";
  if (path.includes("/email")) return "password";
  return path.replace(/^\//, "").slice(0, 40);
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __sgAuth?: Auth };

/** Created on first use so builds do not need a database. */
export function getAuth(): Auth {
  if (!globalForAuth.__sgAuth) globalForAuth.__sgAuth = createAuth();
  return globalForAuth.__sgAuth;
}

export type CurrentUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; isAnonymous?: boolean | null };

const SESSION_PAUSES_MS = [100, 400];
/** No new try once this much time has passed, so a slow database is not waited for three times over. */
const SESSION_RETRY_WINDOW_MS = 5_000;

/**
 * Whoever this browser is signed in as, guests included. Looked up once per
 * page render. A failed look-up (a dropped connection, a query the database
 * cancelled) is tried again; it throws only if the database stays unreachable,
 * so callers can tell "not signed in" from "could not check".
 */
export const getSessionUser = cache(async (): Promise<CurrentUser | null> => {
  const requestHeaders = await headers();
  const started = Date.now();
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await getAuth().api.getSession({ headers: requestHeaders });
      return result?.user ?? null;
    } catch (error) {
      if (attempt >= SESSION_PAUSES_MS.length || Date.now() - started > SESSION_RETRY_WINDOW_MS) throw error;
      await new Promise((resolve) => setTimeout(resolve, SESSION_PAUSES_MS[attempt]));
    }
  }
});

/**
 * The session for places that can go on without one: null when the look-up
 * failed as well. Never use it to decide that someone needs a new guest account.
 */
export async function sessionUserOrNull(): Promise<CurrentUser | null> {
  return getSessionUser().catch((error) => {
    console.error("Session look-up failed after retries:", error);
    return null;
  });
}

/** The signed-in owner; null for visitors and guests (who have not signed up yet). */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const user = await getSessionUser();
  return user && !user.isAnonymous ? user : null;
}

/** Only studio paths are allowed as a place to return to after sign-in. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/studio(\/|\?|$)/.test(next) ? next : "/studio";
}

function signInPath(next?: string): string {
  return next ? `/studio/sign-in?next=${encodeURIComponent(safeNext(next))}` : "/studio/sign-in";
}

/**
 * For pages and actions that need a signed-in owner. `next` is where to send
 * them after signing in. Guests are sent to sign up first. If the session
 * could not be checked they go to sign-in too, which sends anyone who is still
 * signed in straight back.
 */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const current = await sessionUserOrNull();
  if (!current || current.isAnonymous) redirect(signInPath(next));
  return current;
}

/**
 * For the few pages and actions a guest may use too: building, previewing
 * and a few AI edits of their one site.
 */
export async function requireOwner(next?: string): Promise<CurrentUser> {
  const current = await sessionUserOrNull();
  if (!current) redirect(signInPath(next));
  return current;
}

/**
 * The owner, or a new guest account for a visitor starting a site. A guest
 * is not started when this address or the whole service has started too
 * many today; the visitor is asked to sign up instead.
 */
export async function ownerOrNewGuest(): Promise<{ user: CurrentUser } | { blocked: GuestBlock }> {
  const current = await getSessionUser();
  if (current) return { user: current };
  const h = await headers();
  const blocked = await guestBlocked(clientIp(h));
  if (blocked) return { blocked };
  // Clearing out old guests here means no scheduled job is needed.
  await removeOldGuests().catch((error) => console.error("Removing old guests failed:", error));
  const result = await getAuth().api.signInAnonymous({ headers: h });
  if (!result?.user) return { blocked: "busy" };
  return { user: { ...result.user, isAnonymous: true } };
}
