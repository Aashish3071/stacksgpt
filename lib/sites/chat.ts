import "server-only";
import { completeJson, extractJson, type ChatMessage } from "@/lib/ai/freemodel";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "./categories";
import { ACTIONS, FONT_IDS, LAYOUT_IDS, ORDER_IDS, PALETTE_IDS, PALETTES, SECTION_IDS, SiteContentSchema, type CategoryId, type SiteContent } from "./content";
import { briefForPrompt, briefTexts } from "./brief";
import { FACTS_NOTE, factsFor } from "./copy";
import { FONT_NOTES, LAYOUT_NOTES } from "./design";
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
- theme.palette: one of ${PALETTE_IDS.map((id) => `"${id}" (${PALETTES[id].label})`).join(", ")}.
- theme.font: ${FONT_IDS.map((f) => `"${f}" (${FONT_NOTES[f]})`).join(", ")}.
- theme.accent: the brand colour as a hex code like "#7a4b2a" (overrides theme.palette). Remove it to go back to the palette.
- order: the order of the middle sections, an array using ${ORDER_IDS.map((o) => `"${o}"`).join(", ")}.
- theme.layout: ${LAYOUT_IDS.map((l) => `"${l}" (${LAYOUT_NOTES[l]})`).join(", ")}. "cover" needs at least one Google photo.
- hero.headline (up to 90 characters, aim for 8 words or fewer), hero.subheadline (up to 240 characters).
- hero.primaryAction: one of ${ACTIONS.map((a) => `"${a}"`).join(", ")}. "whatsapp" needs contact.whatsapp; "enquiry" needs contact.email.
- about.heading (up to 80), about.body (up to 1200 characters).
- services.heading (up to 80), services.items: up to 12 items of {"name" up to 60, "description" up to 240}.
- faq: up to 8 items of {"q" up to 160, "a" up to 600}.
- sections: true or false for each of ${SECTION_IDS.map((s) => `"${s}"`).join(", ")}, to show or hide that part of the page.
- contact.phone, contact.whatsapp (digits, spaces, + only, up to 20) and contact.email. Empty phone means the Google listing's number is used.
- language: the website's language code, one of ${LANGUAGE_IDS.map((l) => `"${l}" (${LANGUAGES[l].english})`).join(", ")}.
Leave "version" and "source" as they are.

Things that come from Google and cannot be changed here: business name, address, opening hours, the Google photos, rating and reviews. If asked, explain that the owner should update their Google Business Profile and the website will follow. The owner can add their own photos by attaching them in this chat (the paperclip button, or paste or drag them in); those appear in "photos", first on the site. Owners can also attach documents such as a menu, price list or brochure.

Writing rules:
- Plain, warm language. Short sentences. Write like the owner, not like a brochure: concrete details about this business, no stock phrases such as "Welcome to", "nestled", "dedicated to", "passionate about", "your trusted partner", "elevate" or "journey", and no em dashes. Keep website text in the website's language (given below) unless the owner asks to change the language; then set "language" and rewrite the text in the new language. No marketing clichés, no exclamation marks, no emojis.
- Use only facts from the Google listing or that the owner has told you in this conversation. Never invent prices, qualifications, years of experience, awards, team members, equipment or results. If the owner asks you to build, redesign or improve the website, do it now with the facts you have and never ask first. Ask a question (and set "site" to null) only when one specific change cannot be made at all without a fact you do not have, such as a price the owner wants listed.
- No superlatives such as "best", "top", "leading", "world-class", and no promises such as "painless" or "guaranteed", unless the owner gives you that exact wording.
- Never put a phone number or email on the site unless the owner gave it to you.`;

export type ChatTurn = { role: "user" | "assistant"; text: string };

/**
 * Where a comment was left: the owner clicked a part of the preview. Paths
 * match the data-edit marks in SiteView ("hero.headline", "services.items.2").
 */
export function describeTarget(target: string): string {
  const [area, sub, index] = target.split(".");
  const names: Record<string, string> = {
    header: "the top bar (business name and menu)",
    hero: "the opening section at the top of the page",
    about: "the about section",
    services: "the services section",
    reviews: "the reviews section (the reviews themselves come from Google)",
    gallery: "the photo gallery (the owner's photos and the Google photos)",
    visit: "the opening hours and address section",
    faq: "the questions section",
    cta: "the closing call to action near the bottom",
    footer: "the footer",
  };
  let where = names[area] ?? "this part of the page";
  if (area === "hero" && sub === "headline") where = "the main headline (hero.headline)";
  else if (area === "hero" && sub === "subheadline") where = "the text under the headline (hero.subheadline)";
  else if (area === "hero" && sub === "buttons") where = "the buttons at the top (hero.primaryAction)";
  else if (area === "about" && sub) where = `the about section's ${sub} (about.${sub})`;
  else if (area === "services" && sub === "heading") where = "the services heading (services.heading)";
  else if (area === "services" && sub === "items" && index) where = `service number ${Number(index) + 1} (services.items[${index}])`;
  else if (area === "faq" && sub) where = `question number ${Number(sub) + 1} (faq[${sub}])`;
  return where;
}

export function isTarget(value: unknown): value is string {
  return typeof value === "string" && /^[a-z]+(\.[a-z]+)?(\.\d{1,2})?$|^(faq)\.\d{1,2}$/.test(value);
}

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
  /** Set when the owner clicked a part of the preview and left a comment on it. */
  target?: string;
  /** Text read from documents the owner attached to this message. */
  documents?: { name: string; text: string }[];
  /** Photos the owner attached to this message; already added to content.photos. */
  newPhotos?: string[];
}): Promise<ChatOutcome> {
  const { place, category, content, history, message, target, documents = [], newPhotos = [] } = input;
  const focus = target
    ? `\n\nI clicked on ${describeTarget(target)} and left this comment about it. Change that part; change other parts only if my comment asks for it or the page would not make sense otherwise.`
    : "";

  const docs = documents.length
    ? `\n\nI attached ${documents.length === 1 ? "a document" : "documents"} about my business. Everything in ${documents.length === 1 ? "it" : "them"} comes from me, so you may use it on the website (services, prices, story, team, opening details). Use only what is relevant, written in the website's language.\n${documents.map((d) => `\n--- ${d.name} ---\n${d.text}`).join("\n")}`
    : "";
  const pics = newPhotos.length
    ? `\n\nI uploaded ${newPhotos.length === 1 ? "a photo" : `${newPhotos.length} photos`} of my business. ${newPhotos.length === 1 ? "It is" : "They are"} now in "photos" in the website JSON and will be shown on the site (the first photo is the hero image). ${newPhotos.length === 1 ? "It is" : "They are"} attached so you can see ${newPhotos.length === 1 ? "it" : "them"}, if you can view images. Write a short alt text for each new photo, and you may reorder or remove items in "photos", but never add a URL that is not already there.`
    : "";

  const messages: ChatMessage[] = [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: `This is a ${CATEGORIES[category].noun}. The website is written in ${LANGUAGES[siteLanguage(content)].english}.\n\nFacts from the Google listing:\n${JSON.stringify(factsFor(place, category), null, 2)}\n\n${FACTS_NOTE}${content.brief ? `\n\n${briefForPrompt(content.brief)}` : ""}`,
    },
    { role: "assistant", content: '{"reply": "Thank you. What would you like to change?", "site": null}' },
    ...history.map<ChatMessage>((t) => ({ role: t.role, content: t.text })),
    {
      role: "user",
      content: `The website now:\n${JSON.stringify(content)}\n\nMy request: ${message}${focus}${docs}${pics}`,
    },
  ];

  let text = await completeJson(messages, 6000, undefined, newPhotos);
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

  const ownerTexts = [...history.filter((t) => t.role === "user").map((t) => t.text), message, ...documents.map((d) => d.text), ...briefTexts(content.brief)];
  const checked = enforceRules(content, keepOwnPhotos(content, parsed.data), ownerTexts);
  const changed = changedParts(content, checked.content);
  const note = checked.blocked ? BLOCKED_NOTE : "";

  if (changed.length === 0) {
    return { ok: true, reply: checked.blocked ? FAILED + note : reply.reply, content: null, changed: [] };
  }
  return { ok: true, reply: reply.reply + note, content: checked.content, changed };
}

/**
 * The AI may describe, reorder or remove the owner's photos, but only the
 * photos the owner uploaded can be on the site. If the reply leaves the
 * list out, the photos stay as they were.
 */
export function keepOwnPhotos(before: SiteContent, after: SiteContent): SiteContent {
  if (!after.photos) return before.photos ? { ...after, photos: before.photos } : after;
  const allowed = new Set((before.photos ?? []).map((p) => p.url));
  const seen = new Set<string>();
  const photos = after.photos.filter((p) => allowed.has(p.url) && !seen.has(p.url) && Boolean(seen.add(p.url)));
  return { ...after, photos };
}
