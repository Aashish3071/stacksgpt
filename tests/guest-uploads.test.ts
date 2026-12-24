import { beforeEach, describe, expect, it, vi } from "vitest";
import { GUEST_MAX_UPLOAD_BYTES, MAX_UPLOAD_BYTES } from "@/lib/upload-types";

const state = vi.hoisted(() => ({
  user: null as { id: string; isAnonymous: boolean } | null,
  used: new Map<string, number>(),
  reserved: 0,
}));

vi.mock("@/lib/env", async (original) => ({ ...(await original<typeof import("@/lib/env")>()), uploadsEnabled: true }));
vi.mock("@/lib/auth", () => ({ getSessionUser: async () => state.user }));
vi.mock("@/lib/sites/store", () => ({ getOwnedSite: async (userId: string, id: string) => (id === `site-${userId}` ? { id } : null) }));
vi.mock("@/lib/usage", () => ({
  reserveServiceCall: async () => Boolean(++state.reserved),
  takeDailyQuota: async (key: string, limit: number) => {
    const used = state.used.get(key) ?? 0;
    if (used >= limit) return false;
    state.used.set(key, used + 1);
    return true;
  },
}));
// The real helpers sign with the store's keys; here they only show the rules asked for.
vi.mock("@vercel/blob/client", () => ({
  handleUpload: async ({ body, onBeforeGenerateToken }: { body: { payload: { pathname: string; clientPayload: string } }; onBeforeGenerateToken: (...args: unknown[]) => unknown }) =>
    onBeforeGenerateToken(body.payload.pathname, body.payload.clientPayload, false),
  handleUploadPresigned: vi.fn(),
}));

async function ask(siteId: string) {
  const { POST } = await import("@/app/api/upload/route");
  const pathname = `sites/${siteId}/${crypto.randomUUID()}-attachment.jpg`;
  const body = { type: "blob.generate-client-token", payload: { pathname, clientPayload: JSON.stringify({ siteId }) } };
  const res = await POST(new Request("https://app.test/api/upload", { method: "POST", body: JSON.stringify(body) }));
  return { status: res.status, rules: (await res.json()) as { maximumSizeInBytes?: number } };
}

describe("uploads by guests", () => {
  beforeEach(() => {
    state.user = { id: "g1", isAnonymous: true };
    state.used.clear();
    state.reserved = 0;
    vi.unstubAllEnvs();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("lets a guest upload to their own site, with the smaller size limit", async () => {
    const { status, rules } = await ask("site-g1");
    expect(status).toBe(200);
    expect(rules.maximumSizeInBytes).toBe(GUEST_MAX_UPLOAD_BYTES);
  });

  it("refuses another site and visitors without a session", async () => {
    expect((await ask("site-other")).status).toBe(400);
    state.user = null;
    expect((await ask("site-g1")).status).toBe(400);
    expect(state.reserved).toBe(0);
  });

  it("stops a guest after 5 files, without using the service's total", async () => {
    for (let i = 0; i < 5; i++) expect((await ask("site-g1")).status).toBe(200);
    expect((await ask("site-g1")).status).toBe(400);
    expect(state.reserved).toBe(5);
  });

  it("stops all guests at their shared total, but never owners", async () => {
    vi.stubEnv("STACKS_DAILY_GUEST_UPLOADS_LIMIT", "2");
    for (const id of ["g1", "g2"]) {
      state.user = { id, isAnonymous: true };
      expect((await ask(`site-${id}`)).status).toBe(200);
    }
    state.user = { id: "g3", isAnonymous: true };
    expect((await ask("site-g3")).status).toBe(400);
    state.user = { id: "owner", isAnonymous: false };
    const { status, rules } = await ask("site-owner");
    expect(status).toBe(200);
    expect(rules.maximumSizeInBytes).toBe(MAX_UPLOAD_BYTES);
  });
});
