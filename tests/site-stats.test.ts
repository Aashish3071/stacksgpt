import { describe, expect, it } from "vitest";
import { tappedKind } from "@/components/site/SiteStats";

const node = (localName: string, href?: string) => ({ localName, hasAttribute: () => href !== undefined, getAttribute: () => href ?? null }) as unknown as EventTarget;

describe("taps on a published site", () => {
  it("finds the link inside the page's shadow root, not its host", () => {
    // document and the shadow root have no localName, as in a browser.
    const path = (href: string) => [node("path"), node("svg"), node("a", href), node("div"), {} as EventTarget, node("div"), node("body"), {} as EventTarget];
    expect(tappedKind(path("https://wa.me/918218730046"))).toBe("whatsapp");
    expect(tappedKind(path("tel:8218730046"))).toBe("call");
    expect(tappedKind(path("mailto:a@b.co"))).toBe("email");
    expect(tappedKind(path("https://www.google.com/maps/search/?api=1"))).toBe("directions");
    expect(tappedKind(path("/about"))).toBeNull();
    expect(tappedKind([node("div"), {} as EventTarget])).toBeNull();
  });
});
