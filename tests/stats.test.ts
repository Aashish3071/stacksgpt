import { describe, expect, it } from "vitest";
import { isBot } from "@/lib/sites/stats";

describe("visit counting", () => {
  it("counts real browsers", () => {
    expect(isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1")).toBe(false);
  });

  it("skips crawlers, link previews and empty user agents", () => {
    for (const ua of [null, "", "Googlebot/2.1", "facebookexternalhit/1.1", "WhatsApp/2.23", "curl/8.0", "Mozilla/5.0 HeadlessChrome/130"]) {
      expect(isBot(ua)).toBe(true);
    }
  });
});
