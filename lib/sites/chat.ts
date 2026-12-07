import "server-only";
import { completeJson, extractJson, type ChatMessage } from "@/lib/ai/freemodel";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "./categories";
import {
  ACTIONS,
  FONT_IDS,
  LAYOUT_IDS,
  ORDERABLE_SECTIONS,
  PALETTE_IDS,
  PALETTES,
  SECTION_IDS,
  SERVICE_STYLES,
  SHAPE_IDS,
  SiteContentSchema,
  type CategoryId,
  type SiteContent,
} from "./content";
import { factsFor } from "./copy";
import { LANGUAGE_IDS, LANGUAGES, siteLanguage } from "./languages";
import { enforceRules, changedParts } from "./rules";

/**
 * Chat editing: the owner says what to change, the model returns the whole
 * updated site, and we validate it and check it against the writing rules
 * before anything is saved.
 */

const SYSTEM = `You edit the website of a small local business worldwide for its owner. The owner tells you in plain words what they want changed. Many owners are not technical; some are older. Be kind and brief.

You receive facts from the business's Google listing, the website as JSON, and the owner's request. Reply with one JSON object only, no other text:
{"reply": string, "site": object or null}

"reply": one to three short sentences to the owner, in the language the owner writes to you in. Say what you changed, or ask one clear question if you need a fact from them. No jargon, no exclamation marks, no emojis.
"site": the complete updated website object, in exactly the same shape you received, with only the requested changes made and everything else unchanged. Use null when nothing should change (for example when you are asking a question).

What can be changed in the website object:
- theme.accent: the site's own brand colour as "#rrggbb", mid to deep in tone. When present it is used instead of theme.palette. To change the colour, set a new accent; to use a ready-made palette instead, remove accent and set theme.palette.
- theme.palette: one of ${PALETTE_IDS.map((id) => `"${id}" (${PALETTES[id].label})`).join(", ")}.
- theme.font: one of ${FONT_IDS.map((f) => `"${f}"`).join(", ")} ("modern" clean sans serif, "classic" serif, "grotesk" bold sans serif, "friendly" rounded and very readable).
- theme.layout: top of the page, one of ${LAYOUT_IDS.map((l) => `"${l}"`).join(", ")} ("split" text beside the photo, "banner" text over a full-width photo, "centered" centred text above a wide photo, "editorial" large magazine-style headline).
- theme.shape: one of ${SHAPE_IDS.map((l) => `"${l}"`).join(", ")} (corners of buttons and photos). theme.services: one of ${SERVICE_STYLES.map((l) => `"${l}"`).join(", ")} (how services are set out).
- theme.order: the order of the sections ${ORDERABLE_SECTIONS.map((l) => `"${l}"`).join(", ")}, each once.
- hero.headline (up to 90 characters, aim for 8 words or fewer), hero.subheadline (up to 240 characters).
- hero.primaryAction: one of ${ACTIONS.map((a) => `"${a}"`).join(", ")}. "whatsapp" needs contact.whatsapp; "enquiry" needs contact.email.
- about.heading (up to 80), about.body (up to 1200 characters).
- services.heading (up to 80), services.items: up to 12 items of {"name" up to 60, "description" up to 240}.
- faq: up to 8 items of {"q" up to 160, "a" up to 600}.
- sections: true or false for each of ${SECTION_IDS.map((s) => `"${s}"`).join(", ")}, to show or hide that part of the page.
- contact.phone, contact.whatsapp (digits, spaces, + only, up to 20) and contact.email. Empty phone means the Google listing's number is used.
- language: the website's language code, one of ${LANGUAGE_IDS.map((l) => `"${l}" (${LANGUAGES[l].english})`).join(", ")}.
Leave "version" and "source" as they are.

Things that come from Google and cannot be changed here: business name, address, opening hours, photos, rating and reviews. If asked, explain that the owner should update their Google Business Profile and the website will follow.

Writing rules:
- Plain, warm, specific language, as the owner would say it. Short sentences. No stock phrases such as "welcome to", "journey", "tailored", "seamless", "elevate", "nestled", "passionate about", and no dashes. Keep website text in the website's language (given below) unless the owner asks to change the language; then set "language" and rewrite the text in the new language. No marketing clichés, no exclamation marks, no emojis.
- Use only facts from the Google listing or that the owner has told you in this conversation. Never invent prices, qualifications, years of experience, awards, team members, equipment or results. If the owner asks for something that needs a fact you do not have, ask them for it and set "site" to null.
- No superlatives such as "best", "top", "leading", "world-class", and no promises such as "painless" or "guaranteed", unless the owner gives you that exact wording.
- Never put a phone number or email on the site unless the owner gave it to you.`;

export type ChatTurn = { role: "user" | "assistant"; text: string };

export type ChatOutcome =
  | { ok: true; reply: string; content: SiteContent | null; changed: string[] }
  | { ok: false; reply: string };

const RETRY_NOTE = "That reply could not be used:";
const FAILED = "Sorry, I could not make that change. Please try saying it another way.";
const BLOCKED_NOTE =
  " I left out wording you did not give me, such as prices, years of experience, contact numbers or words like \"best\". Tell me the exact details if you want them on the site.";

type Reply = { reply: string; site: unknown };

function readReply(text: string): Reply | null {
  const raw = extractJson(text);
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.reply !== "string" || !r.reply.trim()) return null;
  return { reply: r.reply.trim().slice(0, 600), site: r.site ?? null };
}

function validate(site: unknown, current: SiteContent) {
  if (!site || typeof site !== "object") return SiteContentSchema.safeParse(null);
  const s = site as { language?: unknown };
  // A reply that leaves out the language keeps the current one.
  return SiteContentSchema.safeParse({ ...s, language: s.language ?? current.language, version: 1, source: current.source });
}

export async function chatEdit(input: {
  place: Place;
  category: CategoryId;
  content: SiteContent;
  history: ChatTurn[];
  message: string;
}): Promise<ChatOutcome> {
  const { place, category, content, history, message } = input;

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: `This is a ${CATEGORIES[category].noun}. The website is written in ${LANGUAGES[siteLanguage(content)].english}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}`,
    },
    { role: "assistant", content: '{"reply": "Thank you. What would you like to change?", "site": null}' },
    ...history.map<ChatMessage>((t) => ({ role: t.role, content: t.text })),
    {
      role: "user",
      content: `The website now:\n${JSON.stringify(content)}\n\nMy request: ${message}`,
    },
  ];

  let text = await completeJson(messages, 6000);
  let reply = text ? readReply(text) : null;
  let parsed = reply?.site ? validate(reply.site, content) : null;

  // One retry when the site came back in the wrong shape.
  if (text && (!reply || (parsed && !parsed.success))) {
    const issue = parsed && !parsed.success ? parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") : "not valid JSON";
    text = await completeJson(
      [...messages, { role: "assistant", content: text }, { role: "user", content: `${RETRY_NOTE} ${issue}. Send the corrected JSON object only.` }],
      6000,
    );
    reply = text ? readReply(text) : null;
    parsed = reply?.site ? validate(reply.site, content) : null;
  }

  if (!reply) return { ok: false, reply: FAILED };
  if (!reply.site) return { ok: true, reply: reply.reply, content: null, changed: [] };
  if (!parsed?.success) return { ok: false, reply: FAILED };

  const ownerTexts = [...history.filter((t) => t.role === "user").map((t) => t.text), message];
  const checked = enforceRules(content, parsed.data, ownerTexts);
  const changed = changedParts(content, checked.content);
  const note = checked.blocked ? BLOCKED_NOTE : "";

  if (changed.length === 0) {
    return { ok: true, reply: checked.blocked ? FAILED + note : reply.reply, content: null, changed: [] };
  }
  return { ok: true, reply: reply.reply + note, content: checked.content, changed };
}
