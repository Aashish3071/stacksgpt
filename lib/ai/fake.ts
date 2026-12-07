import "server-only";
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
  return system.includes('"reply"') ? chatReply(messages) : draftReply(messages);
}
