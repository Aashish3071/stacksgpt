import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb, schema } from "@/lib/db";
import { devSignInEnabled, env, googleSignInEnabled } from "@/lib/env";

function createAuth() {
  return betterAuth({
    appName: "StacksGPT",
    baseURL: env.appUrl,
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
    emailAndPassword: { enabled: devSignInEnabled, autoSignIn: true },
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { __sgAuth?: Auth };

/** Created on first use so builds do not need a database. */
export function getAuth(): Auth {
  if (!globalForAuth.__sgAuth) globalForAuth.__sgAuth = createAuth();
  return globalForAuth.__sgAuth;
}

export type CurrentUser = { id: string; name: string; email: string; image?: string | null };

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
