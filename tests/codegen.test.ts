import { describe, expect, it } from "vitest";
import { demoPlace } from "@/lib/places/demo";
import { templateContent } from "@/lib/sites/categories";
import { cleanCss, cleanHtml, parseCodeReply, ruleBreaks } from "@/lib/sites/codegen";
import { customDocument, fontsHref, renderCustom, shadowCss } from "@/lib/sites/custom";

const place = demoPlace("demo-smile-studio-dental")!;
const base = templateContent("dentist", { name: place.name, area: place.area });

describe("cleanHtml", () => {
  it("removes scripts, handlers, images, frames, forms and javascript links", () => {
    const out = cleanHtml(
      `<section data-part="hero" onclick="x()"><script>alert(1)</script><img src="https://x/y.jpg" onerror="z()"><iframe src="https://evil"></iframe><form><input></form><a href="javascript:alert(1)">a</a><a href="https://ok.com">b</a><h1 style="background:url(https://track)">Hi</h1></section>`,
    );
    expect(out).not.toMatch(/script|onclick|onerror|<img|iframe|<form|<input|javascript:|url\(/i);
    expect(out).toContain('data-part="hero"');
    expect(out).toContain('href="https://ok.com" target="_blank" rel="noopener noreferrer"');
  });
  it("keeps live parts, tokens and inline SVG", () => {
    const out = cleanHtml(`<a href="{{call_href}}">{{phone}}</a><sg-photo n="1" class="pic"></sg-photo><svg viewBox="0 0 10 10"><path d="M0 0h10"/></svg>`);
    expect(out).toContain('href="{{call_href}}"');
    expect(out).toContain('<sg-photo n="1" class="pic"></sg-photo>');
    expect(out).toContain('viewBox="0 0 10 10"');
  });
});

describe("cleanCss", () => {
  it("drops imports, outside urls and closing tags", () => {
    const css = cleanCss(`@import url(https://evil.css); .a{background:url("https://track/p.png")} .b{background:url("data:image/svg+xml;utf8,<svg/>")}</style><script>x</script>`);
    expect(css).not.toMatch(/@import|https:\/\/track|<\/style|<script/);
    expect(css).toContain("data:image/svg+xml");
  });
});

describe("parseCodeReply", () => {
  it("reads the parts and cleans them", () => {
    const r = parseCodeReply("===REPLY===\nDone.\n===FONTS===\nFraunces:wght@400;600\n===CSS===\n```css\nbody{margin:0}\n```\n===HTML===\n<main><h1>Hi</h1><script>x</script></main>\n===END===");
    expect(r?.reply).toBe("Done.");
    expect(r?.code.fonts).toEqual(["Fraunces:wght@400;600"]);
    expect(r?.code.css).toBe("body{margin:0}");
    expect(r?.code.html).toBe("<main><h1>Hi</h1></main>");
  });
  it("returns null without HTML or CSS", () => {
    expect(parseCodeReply("Sure, here is a website")).toBeNull();
  });
});

describe("ruleBreaks", () => {
  it("flags invented facts the owner did not give", () => {
    expect(ruleBreaks("<p>The best dentist in town</p><p>Since 1990, 30 years of care</p>", "", [])).toHaveLength(2);
    expect(ruleBreaks("<p>Cleaning from £40</p>", "", ["our cleaning is £40"])).toEqual([]);
    expect(ruleBreaks("<p>The best dentist</p>", "<p>The best dentist</p>", [])).toEqual([]);
  });
});

describe("renderCustom", () => {
  it("fills tokens and live parts, escaping listing text", () => {
    const content = { ...base, code: { html: '<h1>{{name}}</h1><a href="{{call_href}}">x</a><sg-photo n="0" class="hero"></sg-photo><sg-hours></sg-hours><sg-reviews limit="1"></sg-reviews>', css: "h1{color:red}", fonts: ["Fraunces:wght@400"] } };
    const { fonts, css, body } = renderCustom({ ...place, name: 'A <b>"Clinic"</b>' }, content, "smile");
    expect(body).toContain("<h1>A &lt;b&gt;&quot;Clinic&quot;&lt;/b&gt;</h1>");
    expect(body).toMatch(/href="tel:[+\d]+"/);
    expect(body).toContain('class="hero sg-photo"');
    expect(body).toContain("sg-hours");
    expect((body.match(/class="sg-review"/g) ?? []).length).toBe(1);
    expect(body).toContain("report?site=smile");
    expect(fonts).toContain("fonts.googleapis.com/css2?family=Fraunces:wght@400");
    expect(css).toContain("h1{color:red}");
  });
  it("shows an empty frame for a photo that does not exist", () => {
    const content = { ...base, code: { html: '<sg-photo n="40"></sg-photo>', css: "", fonts: [] } };
    expect(renderCustom({ ...place, photos: [] }, content).body).toContain("sg-photo-empty");
  });
  it("puts the page in a document that forbids scripts", () => {
    const content = { ...base, code: { html: "<main></main>", css: "", fonts: [] } };
    expect(customDocument(place, content)).toContain("default-src 'none'");
  });
  it("moves page-level rules onto the shadow host", () => {
    expect(shadowCss("body{margin:0} :root{--a:1} html, body .x{color:red} .body{x:1}")).toBe(
      ":host{all:initial;display:block;min-height:100vh}:host{margin:0} :host{--a:1} :host, :host .x{color:red} .body{x:1}",
    );
  });
  it("only accepts sensible font specs", () => {
    expect(fontsHref(['Inter"><script>', "Inter:wght@400;600"])).toBe("https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap");
  });
});

describe("pictures and logo", () => {
  const code = { html: '<header><a class="k-brand" href="{{page_home_href}}"><span class="k-mark">S</span>{{name}}</a></header><sg-photo n="0"></sg-photo><sg-photo n="1"></sg-photo>', css: "", fonts: [] };
  const withPhotos = (extra: object) => ({ ...base, code, photos: [{ url: "https://x.public.blob.vercel-storage.com/a.png", ai: true }], ...extra });
  it("shows only the site's own pictures when Google photos are off", () => {
    const { body } = renderCustom(place, withPhotos({ photoSource: "ai" }), "smile");
    expect(body).toContain("https://x.public.blob.vercel-storage.com/a.png");
    expect(body).not.toContain("/api/places/photo");
  });
  it("keeps Google photos for older sites", () => {
    const { body } = renderCustom({ ...place, photos: [{ url: "/api/places/photo?ref=1" }] }, withPhotos({}), "smile");
    expect(body).toContain("/api/places/photo?ref=1");
  });
  it("puts the owner's logo in place of the AI's letter, or nothing", () => {
    expect(renderCustom(place, withPhotos({}), "smile").body).not.toContain("k-mark");
    const { body } = renderCustom(place, withPhotos({ logo: { url: "https://x.public.blob.vercel-storage.com/logo.png" } }), "smile");
    expect(body).toContain('<img class="k-logo" src="https://x.public.blob.vercel-storage.com/logo.png"');
  });
  it("fits the logo's box to the picture, whatever width the page's own CSS gives it", () => {
    const page = { html: '<a class="k-brand" href="#"><sg-photo n="0" class="k-img k-logo"></sg-photo></a>', css: ".k-brand .k-logo{width:7rem;height:3.2rem}", fonts: [] };
    for (const kit of [1, undefined] as const) {
      const { css } = renderCustom(place, { ...withPhotos({}), code: { ...page, kit } }, "smile");
      const fix = css.indexOf(".k-brand img{width:auto!important");
      expect(fix).toBeGreaterThan(css.indexOf("width:7rem"));
      expect(css.slice(fix)).toContain("background:none!important");
    }
  });
  it("links menu items to editor pages in the preview", () => {
    expect(customDocument(place, withPhotos({}), "home")).toContain('href="#sg-page-home"');
  });
});
