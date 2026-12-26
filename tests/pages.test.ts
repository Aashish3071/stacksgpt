import { describe, expect, it } from "vitest";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { cleanHtml, parseCodeReply } from "@/lib/sites/codegen";
import { SiteContentSchema } from "@/lib/sites/content";
import { renderCustom } from "@/lib/sites/custom";
import { applyChrome, builtPages, inHomeFrame, chromeOf, missingPages, pageHtml, pagePath, syncChrome, withPage } from "@/lib/sites/pages";

const place = demoPlace("demo-smile-studio-dental")!;
const base = templateContent("dentist", { name: place.name, area: place.area });

const header = (label: string) =>
  `<header data-part="header"><a href="{{page_home_href}}">${label}</a><nav><a href="{{page_services_href}}">Services</a><a href="{{page_contact_href}}">Contact</a></nav></header>`;
const footer = (label: string) => `<footer data-part="footer">${label}</footer>`;
const home = `${header("Home menu")}<main><h1>Welcome</h1></main>${footer("Home footer")}`;
const code = { html: home, css: ".a{color:red}", fonts: [] };

describe("pages", () => {
  it("adds pages in menu order and lists what is built", () => {
    let c = withPage(code, "contact", "<main>C</main>");
    c = withPage(c, "services", "<main>S</main>");
    expect(c.pages?.map((p) => p.id)).toEqual(["services", "contact"]);
    expect(builtPages(c)).toEqual(["home", "services", "contact"]);
    expect(missingPages(c)).toEqual(["about"]);
    expect(pageHtml(c, "about")).toBeNull();
    expect(pageHtml(withPage(c, "services", "<main>S2</main>"), "services")).toBe("<main>S2</main>");
    expect(SiteContentSchema.safeParse({ ...base, code: c }).success).toBe(true);
    expect(SiteContentSchema.safeParse({ ...base, code: { ...c, pages: [{ id: "blog", html: "" }] } }).success).toBe(false);
  });

  it("copies the header and footer between pages", () => {
    const page = `${header("Other menu")}<main><header class="card-head">Card</header><h1>Services</h1></main>${footer("Other footer")}`;
    const out = applyChrome(page, chromeOf(home));
    expect(out).toContain("Home menu");
    expect(out).toContain("Home footer");
    expect(out).not.toContain("Other menu");
    expect(out).toContain("<h1>Services</h1>");
    // A page without them gets them added.
    expect(applyChrome("<main>x</main>", chromeOf(home))).toBe(`${header("Home menu")}<main>x</main>${footer("Home footer")}`);
  });

  it("spreads a changed header to every page", () => {
    let c = withPage(code, "services", `${header("Home menu")}<main>S</main>${footer("Home footer")}`);
    c = withPage(c, "about", `${header("Home menu")}<main>A</main>${footer("Home footer")}`);
    c = withPage(c, "services", `${header("New menu")}<main>S</main>${footer("New footer")}`);
    const synced = syncChrome(c, "services");
    for (const p of ["home", "services", "about"] as const) {
      expect(pageHtml(synced, p)).toContain("New menu");
      expect(pageHtml(synced, p)).toContain("New footer");
    }
    expect(pageHtml(synced, "about")).toContain("<main>A</main>");
  });

  it("makes page addresses for each kind of host", () => {
    expect(pagePath("", "home")).toBe("/");
    expect(pagePath("", "services")).toBe("/services");
    expect(pagePath("/s/smile", "home")).toBe("/s/smile");
    expect(pagePath("/s/smile", "about")).toBe("/s/smile/about");
  });

  it("keeps page link tokens through cleaning", () => {
    expect(cleanHtml(header("x"))).toContain('href="{{page_services_href}}"');
  });

  it("renders the chosen page with working links and the current one marked", () => {
    const c = withPage(code, "services", `${header("Home menu")}<main><h1>All services</h1></main>${footer("Home footer")}`);
    const content = { ...base, code: c };
    const { body } = renderCustom(place, content, "smile", { page: "services", link: (p) => pagePath("/s/smile", p) });
    expect(body).toContain("All services");
    expect(body).toContain('href="/s/smile/services" aria-current="page"');
    expect(body).toContain('href="/s/smile"');
    expect(body).not.toContain("{{");
    // In the editor's preview links go nowhere.
    expect(renderCustom(place, content, undefined, { page: "services" }).body).toContain('href="#" aria-current="page"');
    // A page that is not built shows the home page.
    expect(renderCustom(place, content, "smile", { page: "about", link: (p) => pagePath("", p) }).body).toContain("Welcome");
  });

  it("accepts a new page with no CSS of its own", () => {
    const r = parseCodeReply("===REPLY===\nDone.\n===FONTS===\n===CSS===\n===HTML===\n<main><h1>About</h1></main>\n===END===", true);
    expect(r?.code.html).toContain("About");
    expect(r?.code.css).toBe("");
    expect(parseCodeReply("===REPLY===\nDone.\n===FONTS===\n===CSS===\n===HTML===\n<main>x</main>\n===END===")).toBeNull();
  });
});

describe("section kit", () => {
  it("adds the kit's styles and icons only to kit pages", async () => {
    const { KIT_CSS } = await import("@/lib/sites/kit/css");
    const kit = renderCustom(place, { ...base, code: { ...code, kit: 1 } });
    expect(kit.css).toContain(KIT_CSS);
    expect(kit.body).toContain('<symbol id="k-i-phone"');
    const free = renderCustom(place, { ...base, code });
    expect(free.css).not.toContain(KIT_CSS);
    expect(free.body).not.toContain("k-i-phone");
  });

  it("keeps kit markup through cleaning", () => {
    const html = `<a class="k-btn k-btn-primary" href="{{call_href}}"><svg class="k-icon"><use href="#k-i-phone"/></svg>Call</a><details class="k-menu"><summary aria-label="Menu"><span></span></summary></details>`;
    const out = cleanHtml(html);
    expect(out).toContain('<use href="#k-i-phone">');
    expect(out).toContain('class="k-menu"');
  });

  it("lists every theme and icon in the AI's instructions", async () => {
    const { KIT_GUIDE } = await import("@/lib/sites/kit/guide");
    const { KIT_THEMES } = await import("@/lib/sites/kit/themes");
    for (const t of KIT_THEMES) expect(KIT_GUIDE).toContain(t.id);
    expect(KIT_GUIDE).toContain("k-i-NAME");
  });
});

describe("colour directions", () => {
  it("differ between sites and stay the same for one site", async () => {
    const { colourDirection } = await import("@/lib/sites/codegen");
    const picks = new Set(Array.from({ length: 40 }, (_, i) => colourDirection(`place-${i}`)));
    expect(picks.size).toBeGreaterThan(6);
    expect(colourDirection("abc")).toBe(colourDirection("abc"));
  });
});

describe("reading the fonts the AI chose", () => {
  it("accepts one per line, a | list, a FONTS: label or a Google Fonts link", () => {
    const reply = (fonts: string) => parseCodeReply(`===REPLY===\nok\n===FONTS===\n${fonts}\n===CSS===\nbody{}\n===HTML===\n<main>x</main>\n===END===`)!.code.fonts;
    const want = ["Fraunces:wght@400;600", "Inter:wght@400;500"];
    expect(reply("Fraunces:wght@400;600\nInter:wght@400;500")).toEqual(want);
    expect(reply("FONTS: Fraunces:wght@400;600 | Inter:wght@400;500")).toEqual(want);
    expect(reply("https://fonts.googleapis.com/css2?family=Fraunces:wght@400;600&family=Inter:wght@400;500&display=swap")).toEqual(want);
    expect(reply("- Fraunces:wght@400;600\n- Inter:wght@400;500")).toEqual(want);
  });
});

describe("kit themes", () => {
  it("keep the light button's text dark on every theme", async () => {
    // A dark theme (night-table) sets --k-ink to a light colour, so the white
    // button must not take its text colour from --k-ink.
    const { KIT_CSS } = await import("@/lib/sites/kit/css");
    const rule = KIT_CSS.match(/\.k-btn-light\{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("background:#fff");
    expect(rule).not.toContain("var(--k-ink)");
    expect(rule).toMatch(/color:#1d1a17/);
  });

  it("only use font specs that load", async () => {
    const { KIT_THEMES } = await import("@/lib/sites/kit/themes");
    const { fontsHref } = await import("@/lib/sites/custom");
    for (const t of KIT_THEMES) {
      const href = fontsHref(t.fonts) ?? "";
      expect(href.split("family=").length - 1, t.id).toBe(t.fonts.length);
    }
  });
});

describe("inHomeFrame", () => {
  const home = `<div class="top">bar</div><header>menu</header><main><h1>Home</h1></main><footer>foot</footer><a class="float">Call</a>`;
  it("keeps everything around the home page's main", () => {
    expect(inHomeFrame(home, "<main><h1>Services</h1></main>")).toBe(
      `<div class="top">bar</div><header>menu</header><main><h1>Services</h1></main><footer>foot</footer><a class="float">Call</a>`,
    );
  });
  it("ignores a header and footer the AI sent anyway", () => {
    expect(inHomeFrame(home, "<header>other</header><main id=\"s\">x</main><footer>other</footer>")).toBe(
      `<div class="top">bar</div><header>menu</header><main id="s">x</main><footer>foot</footer><a class="float">Call</a>`,
    );
  });
  it("falls back to the header and footer without a main", () => {
    expect(inHomeFrame(home, "<section>x</section>")).toBe("<header>menu</header><section>x</section><footer>foot</footer>");
  });

  it("never lets a WhatsApp button start a phone call", () => {
    const content = structuredClone(templateContent("dentist", place));
    content.code = { fonts: [], css: "", html: `<main><a class="b" href="{{call_href}}">Call</a> <a class="b" href="{{whatsapp_href}}"><span>WhatsApp</span></a></main>` };
    expect(renderCustom(place, content, "smile", { whatsappButton: true }).body).not.toContain("WhatsApp");
    content.contact.whatsapp = "+918218730046";
    expect(renderCustom(place, content, "smile", { whatsappButton: true }).body.match(/https:\/\/wa\.me\/918218730046/g)).toHaveLength(2);
  });

  it("adds the call button on every plan and WhatsApp only on paid plans", () => {
    const content = { ...base, code };
    const free = renderCustom(place, content, "smile");
    expect(free.body).toContain("sg-fab-call");
    expect(free.body).not.toContain("sg-fab-wa");
    expect(free.css).toContain(".k-float{display:none!important}");
    const paid = renderCustom(place, content, "smile", { whatsappButton: true });
    expect(paid.body).toContain("sg-fab-call");
    expect(paid.body).toContain('href="tel:');
  });
});
