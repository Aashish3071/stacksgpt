"use client";

import type { ReactNode } from "react";
import { deleteSiteAction } from "@/app/studio/actions";
import { Icon } from "@/components/ui/Icon";
import type { Place } from "@/lib/places/types";
import { groupedCategories } from "@/lib/sites/categories";
import {
  ACTION_LABELS,
  ACTIONS,
  CATEGORY_IDS,
  PALETTE_IDS,
  PALETTES,
  SECTION_IDS,
  SECTION_LABELS,
  type CategoryId,
  type SiteContent,
} from "@/lib/sites/content";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, siteLanguage } from "@/lib/sites/languages";

/** The "Edit by hand" tab: every part of the site as plain form fields. */

type Props = {
  siteId: string;
  place: Place;
  content: SiteContent;
  category: CategoryId;
  update: (fn: (draft: SiteContent) => void) => void;
  changeCategory: (id: CategoryId) => void;
};

function Group({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ed-group" open={open}>
      <summary>{title}</summary>
      <div className="ed-group-body">{children}</div>
    </details>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="ed-field">
      <span className="ed-label">{label}</span>
      {children}
      {hint && <span className="ed-hint">{hint}</span>}
    </label>
  );
}

function Counter({ value, max }: { value: string; max: number }) {
  const near = value.length > max * 0.9;
  return <span className={`ed-count ${near ? "is-near" : ""}`}>{`${value.length} / ${max}`}</span>;
}

export function ManualPanel({ siteId, place, content, category, update, changeCategory }: Props) {
  const googlePhone = place.internationalPhone || place.phone || "";
  return (
    <>
      <Group title="Look and feel" open>
        <Field label="Type of business">
          <select value={category} onChange={(e) => changeCategory(e.target.value as CategoryId)}>
            {groupedCategories().map(({ group, items }) => (
              <optgroup key={group} label={group}>
                {items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field
          label="Website language"
          hint="Changes the buttons and headings the page adds. To translate your own text too, ask in Chat, for example “Translate the website into Spanish”."
        >
          <select
            value={siteLanguage(content)}
            onChange={(e) => {
              const value = e.target.value;
              if (isLanguage(value)) update((d) => void (d.language = value));
            }}
          >
            {LANGUAGE_IDS.map((id) => (
              <option key={id} value={id}>
                {LANGUAGES[id].native}
                {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
              </option>
            ))}
          </select>
        </Field>
        <div className="ed-field">
          <span className="ed-label">Colours</span>
          <div className="ed-swatches">
            {PALETTE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={`ed-swatch ${content.theme.palette === id ? "is-on" : ""}`}
                onClick={() => update((d) => void (d.theme.palette = id))}
                aria-pressed={content.theme.palette === id}
                title={PALETTES[id].label}
              >
                <span style={{ background: PALETTES[id].primary }} />
                <span style={{ background: PALETTES[id].soft }} />
                <em>{PALETTES[id].label}</em>
              </button>
            ))}
          </div>
        </div>
        <div className="ed-field">
          <span className="ed-label">Heading style</span>
          <div className="ed-segment">
            {(["modern", "classic"] as const).map((f) => (
              <button
                key={f}
                type="button"
                className={content.theme.font === f ? "is-on" : ""}
                onClick={() => update((d) => void (d.theme.font = f))}
              >
                <span className={`ed-font-${f}`}>{f === "modern" ? "Modern" : "Classic"}</span>
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title="Top of the page" open>
        <Field label="Headline">
          <input
            value={content.hero.headline}
            maxLength={90}
            onChange={(e) => update((d) => void (d.hero.headline = e.target.value))}
          />
          <Counter value={content.hero.headline} max={90} />
        </Field>
        <Field label="Text under the headline">
          <textarea
            rows={3}
            value={content.hero.subheadline}
            maxLength={240}
            onChange={(e) => update((d) => void (d.hero.subheadline = e.target.value))}
          />
          <Counter value={content.hero.subheadline} max={240} />
        </Field>
        <Field label="Main button" hint="The first thing visitors are asked to do.">
          <select
            value={content.hero.primaryAction}
            onChange={(e) => update((d) => void (d.hero.primaryAction = e.target.value as SiteContent["hero"]["primaryAction"]))}
          >
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABELS[a]}
              </option>
            ))}
          </select>
        </Field>
      </Group>

      <Group title="Phone, WhatsApp and email">
        <Field label="Phone number" hint={googlePhone ? `Leave empty to use ${googlePhone} from Google.` : undefined}>
          <input
            inputMode="tel"
            value={content.contact.phone}
            placeholder={googlePhone}
            maxLength={20}
            onChange={(e) => update((d) => void (d.contact.phone = e.target.value))}
          />
        </Field>
        <Field label="WhatsApp number" hint="Include the country code to add a WhatsApp button. Leave empty to hide it.">
          <input
            inputMode="tel"
            value={content.contact.whatsapp}
            placeholder="+1 202 555 0143"
            maxLength={20}
            onChange={(e) => update((d) => void (d.contact.whatsapp = e.target.value))}
          />
        </Field>
        <Field label="Email for enquiries" hint="Shown on the site so people can write to you.">
          <input
            type="email"
            value={content.contact.email}
            placeholder="you@example.com"
            maxLength={120}
            onChange={(e) => update((d) => void (d.contact.email = e.target.value.trim()))}
          />
        </Field>
      </Group>

      <Group title="About">
        <Field label="Heading">
          <input
            value={content.about.heading}
            maxLength={80}
            onChange={(e) => update((d) => void (d.about.heading = e.target.value))}
          />
        </Field>
        <Field label="Text">
          <textarea
            rows={6}
            value={content.about.body}
            maxLength={1200}
            onChange={(e) => update((d) => void (d.about.body = e.target.value))}
          />
          <Counter value={content.about.body} max={1200} />
        </Field>
      </Group>

      <Group title={content.services.heading || "Services"}>
        <Field label="Section heading">
          <input
            value={content.services.heading}
            maxLength={80}
            onChange={(e) => update((d) => void (d.services.heading = e.target.value))}
          />
        </Field>
        <ol className="ed-list">
          {content.services.items.map((s, i) => (
            <li key={i} className="ed-item">
              <input
                aria-label={`Service ${i + 1} name`}
                value={s.name}
                maxLength={60}
                placeholder="Name"
                onChange={(e) => update((d) => void (d.services.items[i].name = e.target.value))}
              />
              <textarea
                aria-label={`Service ${i + 1} description`}
                rows={2}
                value={s.description}
                maxLength={240}
                placeholder="One sentence about it"
                onChange={(e) => update((d) => void (d.services.items[i].description = e.target.value))}
              />
              <div className="ed-item-tools">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() =>
                    update((d) => {
                      const [x] = d.services.items.splice(i, 1);
                      d.services.items.splice(i - 1, 0, x);
                    })
                  }
                >
                  Move up
                </button>
                <button type="button" onClick={() => update((d) => void d.services.items.splice(i, 1))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
        {content.services.items.length < 12 && (
          <button
            type="button"
            className="ed-add"
            onClick={() => update((d) => void d.services.items.push({ name: "New service", description: "" }))}
          >
            <Icon name="plus" size={15} />
            Add a service
          </button>
        )}
      </Group>

      <Group title="Questions">
        <ol className="ed-list">
          {content.faq.map((f, i) => (
            <li key={i} className="ed-item">
              <input
                aria-label={`Question ${i + 1}`}
                value={f.q}
                maxLength={160}
                placeholder="Question"
                onChange={(e) => update((d) => void (d.faq[i].q = e.target.value))}
              />
              <textarea
                aria-label={`Answer ${i + 1}`}
                rows={3}
                value={f.a}
                maxLength={600}
                placeholder="Answer"
                onChange={(e) => update((d) => void (d.faq[i].a = e.target.value))}
              />
              <div className="ed-item-tools">
                <button type="button" onClick={() => update((d) => void d.faq.splice(i, 1))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ol>
        {content.faq.length < 8 && (
          <button type="button" className="ed-add" onClick={() => update((d) => void d.faq.push({ q: "New question", a: "" }))}>
            <Icon name="plus" size={15} />
            Add a question
          </button>
        )}
      </Group>

      <Group title="Show or hide sections">
        <ul className="ed-toggles">
          {SECTION_IDS.map((id) => (
            <li key={id}>
              <label className="ed-toggle">
                <input
                  type="checkbox"
                  checked={content.sections[id]}
                  onChange={(e) => update((d) => void (d.sections[id] = e.target.checked))}
                />
                <span className="ed-switch" aria-hidden />
                {SECTION_LABELS[id]}
              </label>
            </li>
          ))}
        </ul>
      </Group>

      <div className="ed-google">
        <Icon name="info" size={16} />
        <div>
          <p className="ed-google-title">From your Google listing</p>
          <p>
            Your name, address, hours, photos and reviews come live from Google. Change them on your Google Business
            Profile and this website follows.
          </p>
        </div>
      </div>

      <form
        action={deleteSiteAction.bind(null, siteId)}
        onSubmit={(e) => {
          if (!window.confirm("Delete this website? If it is online, it will be taken down. This cannot be undone.")) e.preventDefault();
        }}
      >
        <button className="ed-delete">
          <Icon name="trash" size={15} />
          Delete this website
        </button>
      </form>
    </>
  );
}
