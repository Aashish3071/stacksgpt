import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/lib/db";
import { sendResetEmail, sendSignInEmail, sendVerifyEmail } from "@/lib/email";
import { devSignInEnabled, emailSignInEnabled, env, googleSignInEnabled } from "@/lib/env";
import { getLocale } from "@/lib/i18n/server";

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
    trustedOrigins: localOrigins(),
    secret: env.authSecret ?? (env.isProduction ? undefined : "dev-only-secret-change-me-0123456789"),
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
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
      nextCookies(),
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __sgAuth?: Auth };

/** Created on first use so builds do not need a database. */
export function getAuth(): Auth {
  if (!globalForAuth.__sgAuth) globalForAuth.__sgAuth = createAuth();
  return globalForAuth.__sgAuth;
}

export type CurrentUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null };

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const result = await getAuth().api.getSession({ headers: await headers() });
  return result?.user ?? null;
}

/** Only studio paths are allowed as a place to return to after sign-in. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && /^\/studio(\/|\?|$)/.test(next) ? next : "/studio";
}

/**
 * For pages and actions that need a signed-in owner. `next` is where to send
 * them after signing in.
 */
export async function requireUser(next?: string): Promise<CurrentUser> {
  const current = await getCurrentUser();
  if (!current) redirect(next ? `/studio/sign-in?next=${encodeURIComponent(safeNext(next))}` : "/studio/sign-in");
  return current;
}
