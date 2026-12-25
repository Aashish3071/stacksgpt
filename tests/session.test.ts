import { beforeEach, describe, expect, it, vi } from "vitest";

/** What each session look-up does, in order; the last entry repeats. */
const state = vi.hoisted(() => ({ results: [] as unknown[], calls: 0, options: {} as Record<string, unknown> }));

vi.mock("react", async (load) => ({ ...(await load<typeof import("react")>()), cache: <T>(fn: T) => fn }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("better-auth/next-js", () => ({ nextCookies: () => ({ id: "next-cookies" }) }));
vi.mock("better-auth", () => ({
  betterAuth: () => ({
    api: {
      getSession: async () => {
        const result = state.results[Math.min(state.calls++, state.results.length - 1)];
        if (result instanceof Error) throw result;
        return result;
      },
      signInAnonymous: async () => {
        throw new Error("a new guest was started");
      },
    },
  }),
}));
vi.mock("postgres", () => ({
  default: (_url: string, options: Record<string, unknown>) => {
    state.options = options;
    return { options: { parsers: {}, serializers: {} } };
  },
}));

process.env.DATABASE_URL ??= "postgres://test@localhost:1/test";
const { getSessionUser, ownerOrNewGuest, requireOwner, requireUser, sessionUserOrNull } = await import("@/lib/auth");
const { getDb } = await import("@/lib/db");

const owner = { user: { id: "u1", name: "Owner", email: "o@example.com", emailVerified: true } };
const failed = new Error("Failed to get session");

beforeEach(() => {
  state.calls = 0;
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("session look-up", () => {
  it("tries again when the database cancels the query", async () => {
    state.results = [failed, owner];
    expect((await requireOwner("/studio/sites/s1")).id).toBe("u1");
    expect(state.calls).toBe(2);
  });

  it("does not try again for someone who is simply signed out", async () => {
    state.results = [null];
    expect(await getSessionUser()).toBeNull();
    expect(state.calls).toBe(1);
  });

  it("sends people to sign in, keeping their page, when it keeps failing", async () => {
    state.results = [failed];
    await expect(requireOwner("/studio/sites/s1")).rejects.toThrow("redirect:/studio/sign-in?next=%2Fstudio%2Fsites%2Fs1");
    expect(state.calls).toBe(3);
    await expect(requireUser("/studio/account")).rejects.toThrow("redirect:/studio/sign-in?next=%2Fstudio%2Faccount");
    expect(await sessionUserOrNull()).toBeNull();
  });

  it("never starts a guest account because the look-up failed", async () => {
    state.results = [failed];
    await expect(ownerOrNewGuest()).rejects.toThrow("Failed to get session");
  });
});

describe("database connection", () => {
  it("sends one query at a time per connection, as Supabase's pooler needs, and never waits forever", () => {
    getDb();
    expect(state.options).toMatchObject({ prepare: false, max_pipeline: 1, query_timeout: 30 });
  });
});
