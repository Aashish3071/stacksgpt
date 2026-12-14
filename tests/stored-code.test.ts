import { describe, expect, it } from "vitest";
import { kitReply } from "@/lib/ai/fake-kit";
import { cleanStoredCode, parseCodeReply } from "@/lib/sites/codegen";

describe("cleanStoredCode", () => {
  it("leaves code the AI made (already cleaned) exactly as it was", () => {
    const parsed = parseCodeReply(kitReply("build the home page"));
    expect(parsed).not.toBeNull();
    const code = { ...parsed!.code, pages: [{ id: "about" as const, html: parsed!.code.html }] };
    const content = { code, second: { language: "de" as const, pages: [{ id: "home" as const, html: code.html }] } };
    expect(cleanStoredCode(content)).toEqual(content);
  });

  it("strips scripts and handlers from every page, including translated ones", () => {
    const bad = `<section><script>alert(1)</script><img src="x" onerror="alert(2)"><a href="javascript:alert(3)">x</a></section>`;
    const out = cleanStoredCode({
      code: { html: bad, css: "a{background:url(https://track)}</style><script>alert(4)</script>", fonts: [], pages: [{ id: "about", html: bad }] },
      second: { language: "de", pages: [{ id: "home", html: bad }] },
    });
    const all = JSON.stringify(out);
    expect(all).not.toMatch(/<script|onerror|javascript:|url\(https/i);
  });
});
