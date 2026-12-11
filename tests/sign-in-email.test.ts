import { describe, expect, it } from "vitest";

import { signInEmail } from "@/lib/email";

describe("signInEmail", () => {
  it("puts the link in both versions, in the owner's language", () => {
    const url = "https://app.stacksgpt.com/api/auth/magic-link/verify?token=abc&callbackURL=%2Fstudio";
    const de = signInEmail(url, "de");
    expect(de.subject).toBe("Ihr Anmeldelink für StacksGPT");
    expect(de.text).toContain(url);
    expect(de.html).toContain(url.replace(/&/g, "&amp;"));
    expect(de.html).toContain('lang="de" dir="ltr"');
  });

  it("runs right to left in Arabic", () => {
    const ar = signInEmail("https://app.stacksgpt.com/x", "ar");
    expect(ar.html).toContain('lang="ar" dir="rtl"');
    expect(ar.html).toContain("text-align:right");
  });

  it("escapes the link in HTML", () => {
    const { html } = signInEmail('https://x.test/?a="><script>', "en");
    expect(html).not.toContain("<script>");
  });
});
