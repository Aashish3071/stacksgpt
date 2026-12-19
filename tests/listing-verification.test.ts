import { afterEach, describe, expect, it, vi } from "vitest";

/** The owner check is off unless REQUIRE_LISTING_VERIFICATION=1, in production too. */
describe("listingVerificationRequired", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const load = async () => (await import("@/lib/env")).listingVerificationRequired;

  it("is off by default, in production too", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("REQUIRE_LISTING_VERIFICATION", "");
    expect(await load()).toBe(false);
  });

  it("is on when REQUIRE_LISTING_VERIFICATION=1", async () => {
    vi.stubEnv("REQUIRE_LISTING_VERIFICATION", "1");
    expect(await load()).toBe(true);
  });
});
