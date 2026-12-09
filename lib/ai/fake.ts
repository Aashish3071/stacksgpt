import "server-only";
import { kitReply } from "./fake-kit";
import type { ChatMessage } from "./freemodel";

/**
 * A stand-in for the language model, used in development and tests when
 * AI_FAKE=1. It never contacts FreeModel, so testing spends no tokens. Its
 * replies follow the same JSON shapes as the real prompts and handle a few
 * common requests (colours, headline, a question, a WhatsApp button) so the
 * chat editor can be exercised end to end. Never used in production.
 */

const PALETTE_CYCLE = ["sage", "teal", "plum", "clay", "blue", "charcoal", "ink", "olive", "rose", "ochre"];

type Facts = { business_name?: string; kind_of_business?: string; area?: string | null };

function readJsonAfter(text: string, marker: string): unknown {
  const start = text.indexOf(marker);
  if (start < 0) return null;
  const rest = text.slice(start + marker.length);
  const open = rest.indexOf("{");
  if (open < 0) return null;
  // The JSON object ends at the last closing brace before the next blank line.
  const end = rest.indexOf("\n\n", open);
  const chunk = rest.slice(open, end < 0 ? undefined : end);
  try {
    return JSON.parse(chunk.slice(0, chunk.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
}

function draftReply(messages: ChatMessage[]): string {
  const user = messages.find((m) => m.role === "user")?.content ?? "";
  const facts = (readJsonAfter(user, "Facts from the Google listing:") ?? {}) as Facts;
  const name = facts.business_name ?? "Our practice";
  const kind = (facts.kind_of_business ?? "practice").toLowerCase();
  const where = facts.area ? ` in ${facts.area}` : "";
  return JSON.stringify({
    headline: `${name}, close to home`,
    subheadline: `${name} is a ${kind}${where}. Call us to ask a question or arrange a visit.`,
    aboutHeading: `About ${name}`,
    aboutBody: `${name} is a ${kind}${where}. You can find our opening hours, address and phone number on this page. Please call us if you have any questions.`,
    servicesHeading: "What we offer",
    services: [
      { name: "First visit", description: "Call us to arrange your first visit and ask any questions." },
      { name: "Follow-up visits", description: "Regular appointments, arranged at a time that suits you." },
      { name: "Advice", description: "Speak with us about what you need and we will explain the options." },
    ],
    faq: [
      { q: `Where is ${name}?`, a: "Our address is shown on this page, with a button for directions." },
      { q: "What are your opening hours?", a: "Our hours are listed on this page. Please call us before visiting on holidays." },
      { q: "Do I need an appointment?", a: "Please call us to check, and we will help you arrange a time." },
    ],
  });
}

function chatReply(messages: ChatMessage[]): string {
  const last = messages[messages.length - 1]?.content ?? "";
  const request = last.split("My request:").pop()?.trim() ?? "";
  const site = readJsonAfter(last, "The website now:") as Record<string, any> | null;
  const ask = request.toLowerCase();
  if (!site) return JSON.stringify({ reply: "Sorry, I could not read the website. Please try again.", site: null });

  const done: string[] = [];
  const next = structuredClone(site);

  if (/whatsapp/.test(ask)) {
    const digits = request.replace(/[^\d+ ]/g, " ").trim().match(/\+?\d[\d ]{6,}\d/)?.[0];
    if (!digits) {
      return JSON.stringify({ reply: "What WhatsApp number should the button use? Please include the country code.", site: null });
    }
    next.contact.whatsapp = digits;
    next.hero.primaryAction = "whatsapp";
    done.push("added a WhatsApp button at the top");
  }
  if (/colou?r/.test(ask)) {
    const i = PALETTE_CYCLE.indexOf(next.theme.palette);
    next.theme.palette = PALETTE_CYCLE[(i + 1) % PALETTE_CYCLE.length];
    done.push(`changed the colours to ${next.theme.palette}`);
  }
  if (/headline/.test(ask)) {
    next.hero.headline = "Friendly care, close to home";
    done.push("changed the headline");
  }
  if (/question|faq|parking/.test(ask) && next.faq.length < 8) {
    next.faq.push({ q: "Is there parking nearby?", a: "Please call us and we will explain where to park." });
    done.push("added a question about parking");
  }

  const lang = ask.match(/\b(spanish|french|german)\b/)?.[1];
  if (lang) {
    // The stand-in cannot translate; it only switches the site's labels.
    next.language = { spanish: "es", french: "fr", german: "de" }[lang];
    done.push(`switched the page labels to ${lang}`);
  }

  if (done.length === 0) {
    return JSON.stringify({
      reply: "This is the test model, so I can only change the colours, the headline, a parking question, a WhatsApp button or the language (Spanish, French or German).",
      site: null,
    });
  }
  const sentence = done.join(" and ");
  return JSON.stringify({ reply: `I ${sentence}.`, site: next });
}

export async function fakeCompletion(messages: ChatMessage[]): Promise<string> {
  await new Promise((r) => setTimeout(r, 400));
  const system = messages[0]?.content ?? "";
  if (system.includes("LOCAL SEO PAGES")) return seoReply(messages[messages.length - 1]?.content ?? "");
  if (system.includes("THE SECTION KIT")) return kitReply(messages[messages.length - 1]?.content ?? "", messages.filter((m) => m.role === "user").map((m) => m.content).join("\n"));
  if (system.includes("===HTML===")) return pageReply(messages);
  return system.includes('"reply"') ? chatReply(messages) : draftReply(messages);
}

/** A fixed AI-coded page, so the sandboxed preview can be tested without tokens. */
function pageReply(messages: ChatMessage[]): string {
  const last = messages[messages.length - 1]?.content ?? "";
  const sub = last.match(/Now build the (Services|About|Contact) page/)?.[1];
  if (sub) return subpageReply(sub);
  const editing = last.match(/This is the (Services|About|Contact) page/)?.[1];
  if (editing) {
    // A change to another page: the shared stylesheet, with that page's own markup.
    const home = homeReply(last);
    const page = subpageReply(editing);
    const css = page.split("===CSS===\n")[1].split("\n===HTML===")[0];
    return home.split("===HTML===")[0].replace("===CSS===\n", `===CSS===\n${css}\n`) + "===HTML===" + page.split("===HTML===")[1];
  }
  return homeReply(last);
}

function homeReply(last: string): string {
  const request = last.split("My request:")[1]?.split("\n")[0] ?? "";
  const dark = /dark|night|black/i.test(request);
  const bg = dark ? "#14110f" : "#f6f1ea";
  const ink = dark ? "#f3ece2" : "#1d1a17";
  return `===REPLY===
${request ? "I changed the page as you asked." : "I designed a warm editorial page around your listing."}
===FONTS===
Fraunces:opsz,wght@9..144,300;9..144,600
Inter:wght@400;500;600
===CSS===
:root{--bg:${bg};--ink:${ink};--muted:color-mix(in srgb,var(--ink) 62%,transparent);--accent:#b4532a;--line:color-mix(in srgb,var(--ink) 14%,transparent)}
body{margin:0;background:var(--bg);color:var(--ink);font:400 17px/1.65 Inter,system-ui,sans-serif}
.wrap{max-width:1240px;margin:0 auto;padding:0 clamp(20px,4vw,48px)}
.top{display:flex;justify-content:space-between;align-items:center;padding:22px 0;border-bottom:1px solid var(--line)}
.brand{font:600 20px/1 Fraunces,serif;letter-spacing:-.01em}
.brand{color:inherit;text-decoration:none}
.menu{display:flex;gap:22px}.menu a{color:var(--muted);text-decoration:none}.menu a[aria-current=page]{color:var(--ink);text-decoration:underline;text-underline-offset:6px}
.top a.cta{background:var(--ink);color:var(--bg);padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:500}
.hero{display:grid;grid-template-columns:1.1fr .9fr;gap:clamp(24px,5vw,72px);align-items:end;padding:clamp(48px,9vw,120px) 0}
.hero h1{font:300 clamp(44px,7vw,104px)/.95 Fraunces,serif;letter-spacing:-.035em;margin:0 0 28px}
.hero h1 em{color:var(--accent)}
.hero p{color:var(--muted);max-width:46ch;font-size:19px}
.hero .pic{aspect-ratio:4/5;width:100%;border-radius:220px 220px 24px 24px}
.meta{display:flex;gap:16px;flex-wrap:wrap;margin-top:28px;font-size:14px}
.meta>*{border:1px solid var(--line);padding:8px 14px;border-radius:999px}
.sg-open[data-open=true]{color:#2f7a4f}
.band{border-top:1px solid var(--line);padding:clamp(56px,8vw,112px) 0;display:grid;grid-template-columns:240px 1fr;gap:48px}
.band h2{font:600 13px/1.2 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--accent);margin:0}
.band .big{font:300 clamp(28px,3.4vw,44px)/1.2 Fraunces,serif;margin:0;letter-spacing:-.02em}
.sg-reviews{grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.sg-review blockquote{font:300 20px/1.45 Fraunces,serif}
footer{padding:40px 0;color:var(--muted);font-size:14px;border-top:1px solid var(--line)}
@media (max-width:760px){.hero,.band{grid-template-columns:1fr}.hero .pic{aspect-ratio:1}}
===HTML===
<header class="wrap top" data-part="header"><a class="brand" href="{{page_home_href}}">{{name}}</a><nav class="menu"><a href="{{page_services_href}}">Services</a><a href="{{page_about_href}}">About</a><a href="{{page_contact_href}}">Contact</a></nav><a class="cta" href="{{call_href}}">Call {{phone}}</a></header>
<main>
<section class="wrap hero" data-part="hero"><div><h1>Care that feels <em>personal</em></h1><p>{{name}} in {{area}}. Come in, ask anything, and leave knowing exactly what happens next.</p><div class="meta"><sg-open></sg-open><sg-rating></sg-rating></div></div><sg-photo n="0" class="pic"></sg-photo></section>
<section class="wrap band" data-part="reviews"><h2>In their words</h2><sg-reviews limit="2"></sg-reviews></section>
<section class="wrap band" data-part="visit"><h2>Visit</h2><div><p class="big">{{address}}</p><sg-hours></sg-hours><p><a href="{{directions_href}}">Get directions</a></p></div></section>
<section class="wrap band" data-part="contact"><h2>Ask us anything</h2><sg-enquiry></sg-enquiry></section>
</main>
<footer class="wrap" data-part="footer">© {{year}} {{name}}</footer>
===END===`;
}

/** A fixed other page (services, about, contact) for the fake model. */
function subpageReply(name: string): string {
  const body: Record<string, string> = {
    Services: `<section class="wrap band" data-part="services"><h2>What we do</h2><p class="big">Every visit starts with a conversation about what you need.</p></section>`,
    About: `<section class="wrap band" data-part="about"><h2>Our story</h2><p class="big">A practice in {{area}} that takes its time with every patient.</p></section><section class="wrap band" data-part="reviews"><h2>In their words</h2><sg-reviews limit="3"></sg-reviews></section>`,
    Contact: `<section class="wrap band" data-part="contact"><h2>Write to us</h2><sg-enquiry></sg-enquiry></section><section class="wrap band" data-part="visit"><h2>Visit</h2><div><p class="big">{{address}}</p><sg-hours></sg-hours></div></section>`,
  };
  return `===REPLY===
I built your ${name} page to match the home page.
===FONTS===
Fraunces:opsz,wght@9..144,300;9..144,600
Inter:wght@400;500;600
===CSS===
.${name.toLowerCase()}-intro{padding:clamp(48px,8vw,104px) 0 24px}.${name.toLowerCase()}-intro h1{font:300 clamp(40px,6vw,84px)/1 Fraunces,serif;letter-spacing:-.03em;margin:0}
===HTML===
${homeReply("").match(/<header[\s\S]*?<\/header>/)![0]}
<main>
<section class="wrap ${name.toLowerCase()}-intro" data-part="hero"><h1>${name}</h1></section>
${body[name]}
</main>
${homeReply("").match(/<footer[\s\S]*?<\/footer>/)![0]}
===END===`;
}

/** The SEO writer's reply (lib/sites/seo-copy.ts): plain, rule-keeping text for each page asked for. */
function seoReply(last: string): string {
  const facts = (readJsonAfter(last, "Facts from the Google listing:") ?? {}) as Facts;
  const name = facts.business_name ?? "Our business";
  const where = last.match(/The business is in: (.+)/)?.[1]?.trim() ?? "the area";
  const list = last.match(/Write these pages:\n(\[.*\])/)?.[1];
  const jobs = (list ? JSON.parse(list) : []) as { kind: "service" | "area"; name: string }[];
  const home = /Write the home page's title and description/.test(last);
  return JSON.stringify({
    title: home ? `${name} | ${facts.kind_of_business ?? "Local business"} in ${where}`.slice(0, 60) : "",
    description: home ? `${name} in ${where}. See our services, read what customers say on Google, and call or send an enquiry to arrange a visit.` : "",
    pages: jobs.map((j) => ({
      kind: j.kind,
      name: j.name,
      summary:
        j.kind === "service"
          ? `${j.name} at ${name} in ${where}. Read how it works, see what customers say, and call or send an enquiry to arrange a time.`
          : `${name} sees people from ${j.name}. See how to reach us from ${j.name}, what we offer, and how to book a visit.`,
      body:
        j.kind === "service"
          ? `${j.name} is one of the services ${name} offers in ${where}. We start by listening to what you need, then explain the options in plain words before anything begins.\n\nEvery visit is arranged at a time that suits you. If you are not sure whether ${j.name.toLowerCase()} is right for you, call us and ask; we are happy to talk it through.\n\nYou can read what other customers say about us on Google further down this page, and send us an enquiry at any time.`
          : `${name} is in ${where} and sees people from ${j.name} and the streets around it. The trip is short, and the directions button on this page opens the route in Google Maps.\n\nWhatever you need, we explain the options clearly and arrange a time that suits you. Call us or send an enquiry, and we will get back to you.\n\nYou can read what customers say about us on Google further down this page.`,
    })),
  });
}
