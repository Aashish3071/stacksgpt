import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => { throw new Error("no db in tests"); } }));

describe("spend alerts", async () => {
  const { alertLevel } = await import("@/lib/spend-alert");
  it("warns at the alert share and flags the cap", () => {
    expect(alertLevel(79, 100, 80)).toBeNull();
    expect(alertLevel(80, 100, 80)).toBe("warn");
    expect(alertLevel(100, 100, 80)).toBe("cap");
    expect(alertLevel(5, 0, 80)).toBeNull();
  });
});
