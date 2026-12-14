import { describe, expect, it } from "vitest";
import { claimToken, clientIp, ipNetwork, readClaimToken } from "@/lib/guests";
import { en } from "@/lib/i18n/messages/en";
import { builderEn } from "@/lib/i18n/builder/en";

describe("guest claim tokens", () => {
  it("round-trips the guest id", () => {
    expect(readClaimToken(claimToken("abc123"))).toBe("abc123");
  });

  it("rejects a token for another guest or a forged one", () => {
    const token = claimToken("abc123");
    expect(readClaimToken(token.replace("abc123", "xyz789"))).toBeNull();
    expect(readClaimToken("abc123.nope")).toBeNull();
    expect(readClaimToken("")).toBeNull();
    expect(readClaimToken(undefined)).toBeNull();
    expect(readClaimToken("x".repeat(500))).toBeNull();
  });
});

describe("clientIp", () => {
  it("takes the first forwarded address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers())).toBeNull();
  });
});

describe("guest messages", () => {
  it("server texts match the translated error keys", async () => {
    const src = await import("node:fs").then((fs) => fs.readFileSync("app/studio/actions.ts", "utf8"));
    for (const text of [en.errors.guestLimit, en.errors.guestBusy, en.errors.guestOneSite, builderEn.errors.guestChat]) {
      expect(src).toContain(JSON.stringify(text));
    }
  });
});

describe("ipNetwork", () => {
  it("keeps an IPv4 address and groups IPv6 by /64", () => {
    expect(ipNetwork("203.0.113.9")).toBe("203.0.113.9");
    expect(ipNetwork("::ffff:203.0.113.9")).toBe("203.0.113.9");
    const a = ipNetwork("2001:db8:1:2:aaaa:bbbb:cccc:dddd");
    expect(a).toBe("2001:0db8:0001:0002::/64");
    expect(ipNetwork("2001:DB8:1:2::1")).toBe(a);
    expect(ipNetwork("2001:db8:1:3::1")).not.toBe(a);
  });
  it("is null for nothing or nonsense", () => {
    expect(ipNetwork(null)).toBeNull();
    expect(ipNetwork("")).toBeNull();
    expect(ipNetwork("not an ip:::")).toBeNull();
  });
});
