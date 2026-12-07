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
  FONT_IDS,
  LAYOUT_IDS,
  PALETTE_IDS,
  PALETTES,
  SECTION_IDS,
  SECTION_LABELS,
  type CategoryId,
  type SiteContent,
} from "@/lib/sites/content";
import { paletteFromAccent } from "@/lib/sites/design";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, siteLanguage } from "@/lib/sites/languages";
import { useI18n } from "./I18n";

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
  const { t: all, base } = useI18n();
  const t = all.manual;
  return (
    <>
      <Group title={t.lookAndFeel} open>
        <Field label={t.businessType}>
          <select value={category} onChange={(e) => changeCategory(e.target.value as CategoryId)}>
            {groupedCategories().map(({ group, items }) => (
              <optgroup key={group} label={base.categoryGroups[group]}>
                {items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {base.categories[c.id].label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field
          label={t.websiteLanguage}
          hint={t.languageHint}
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
          <span className="ed-label">{t.colours}</span>
          <div className="ed-swatches">
            {content.theme.accent && (
              <button type="button" className="ed-swatch is-on" aria-pressed title={t.brandColour}>
                <span style={{ background: paletteFromAccent(content.theme.accent).primary }} />
                <span style={{ background: paletteFromAccent(content.theme.accent).soft }} />
                <em>{t.brandColour}</em>
              </button>
            )}
            {PALETTE_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={`ed-swatch ${!content.theme.accent && content.theme.palette === id ? "is-on" : ""}`}
                onClick={() =>
                  update((d) => {
                    d.theme.palette = id;
                    // A palette replaces the site's own brand colour.
                    delete d.theme.accent;
                  })
                }
                aria-pressed={!content.theme.accent && content.theme.palette === id}
                title={t.palettes[id]}
              >
                <span style={{ background: PALETTES[id].primary }} />
                <span style={{ background: PALETTES[id].soft }} />
                <em>{t.palettes[id]}</em>
              </button>
            ))}
          </div>
        </div>
        <div className="ed-field">
          <span className="ed-label">{t.headingStyle}</span>
          <div className="ed-segment">
            {FONT_IDS.map((f) => (
              <button
                key={f}
                type="button"
                className={content.theme.font === f ? "is-on" : ""}
                onClick={() => update((d) => void (d.theme.font = f))}
              >
                <span className={`ed-font-${f}`}>{t[f]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="ed-field">
          <span className="ed-label">{t.layout}</span>
          <div className="ed-segment">
            {LAYOUT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className={(content.theme.layout ?? "split") === id ? "is-on" : ""}
                onClick={() => update((d) => void (d.theme.layout = id))}
              >
                {t.layouts[id]}
              </button>
            ))}
          </div>
        </div>
      </Group>

      <Group title={t.topOfPage} open>
        <Field label={t.headline}>
          <input
            value={content.hero.headline}
            maxLength={90}
            onChange={(e) => update((d) => void (d.hero.headline = e.target.value))}
          />
          <Counter value={content.hero.headline} max={90} />
        </Field>
        <Field label={t.subheadline}>
          <textarea
            rows={3}
            value={content.hero.subheadline}
            maxLength={240}
            onChange={(e) => update((d) => void (d.hero.subheadline = e.target.value))}
          />
          <Counter value={content.hero.subheadline} max={240} />
        </Field>
        <Field label={t.mainButton} hint={t.mainButtonHint}>
          <select
            value={content.hero.primaryAction}
            onChange={(e) => update((d) => void (d.hero.primaryAction = e.target.value as SiteContent["hero"]["primaryAction"]))}
          >
            {ACTIONS.map((a) => (
              <option key={a} value={a}>
                {t.actions[a]}
              </option>
            ))}
          </select>
        </Field>
      </Group>

      <Group title={t.contactGroup}>
        <Field label={t.phone} hint={googlePhone ? t.phoneHint.replace("{phone}", googlePhone) : undefined}>
          <input
            inputMode="tel"
            value={content.contact.phone}
            placeholder={googlePhone}
            maxLength={20}
            onChange={(e) => update((d) => void (d.contact.phone = e.target.value))}
          />
        </Field>
        <Field label={t.whatsapp} hint={t.whatsappHint}>
          <input
            inputMode="tel"
            value={content.contact.whatsapp}
            placeholder="+1 202 555 0143"
            maxLength={20}
            onChange={(e) => update((d) => void (d.contact.whatsapp = e.target.value))}
          />
        </Field>
        <Field label={t.email} hint={t.emailHint}>
          <input
            type="email"
            value={content.contact.email}
            placeholder="you@example.com"
            maxLength={120}
            onChange={(e) => update((d) => void (d.contact.email = e.target.value.trim()))}
          />
        </Field>
      </Group>

      <Group title={t.about}>
        <Field label={t.heading}>
          <input
            value={content.about.heading}
            maxLength={80}
            onChange={(e) => update((d) => void (d.about.heading = e.target.value))}
          />
        </Field>
        <Field label={t.text}>
          <textarea
            rows={6}
            value={content.about.body}
            maxLength={1200}
            onChange={(e) => update((d) => void (d.about.body = e.target.value))}
          />
          <Counter value={content.about.body} max={1200} />
        </Field>
      </Group>

      <Group title={content.services.heading || t.services}>
        <Field label={t.sectionHeading}>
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
                aria-label={t.serviceName.replace("{n}", String(i + 1))}
                value={s.name}
                maxLength={60}
                placeholder={t.namePlaceholder}
                onChange={(e) => update((d) => void (d.services.items[i].name = e.target.value))}
              />
              <textarea
                aria-label={t.serviceDescription.replace("{n}", String(i + 1))}
                rows={2}
                value={s.description}
                maxLength={240}
                placeholder={t.descriptionPlaceholder}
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
                  {t.moveUp}
                </button>
                <button type="button" onClick={() => update((d) => void d.services.items.splice(i, 1))}>
                  {t.remove}
                </button>
              </div>
            </li>
          ))}
        </ol>
        {content.services.items.length < 12 && (
          <button
            type="button"
            className="ed-add"
            onClick={() => update((d) => void d.services.items.push({ name: t.newService, description: "" }))}
          >
            <Icon name="plus" size={15} />
            {t.addService}
          </button>
        )}
      </Group>

      <Group title={t.questions}>
        <ol className="ed-list">
          {content.faq.map((f, i) => (
            <li key={i} className="ed-item">
              <input
                aria-label={t.question.replace("{n}", String(i + 1))}
                value={f.q}
                maxLength={160}
                placeholder={t.questionPlaceholder}
                onChange={(e) => update((d) => void (d.faq[i].q = e.target.value))}
              />
              <textarea
                aria-label={t.answer.replace("{n}", String(i + 1))}
                rows={3}
                value={f.a}
                maxLength={600}
                placeholder={t.answerPlaceholder}
                onChange={(e) => update((d) => void (d.faq[i].a = e.target.value))}
              />
              <div className="ed-item-tools">
                <button type="button" onClick={() => update((d) => void d.faq.splice(i, 1))}>
                  {t.remove}
                </button>
              </div>
            </li>
          ))}
        </ol>
        {content.faq.length < 8 && (
          <button type="button" className="ed-add" onClick={() => update((d) => void d.faq.push({ q: t.newQuestion, a: "" }))}>
            <Icon name="plus" size={15} />
            {t.addQuestion}
          </button>
        )}
      </Group>

      <Group title={t.showHide}>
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
                {t.sections[id]}
              </label>
            </li>
          ))}
        </ul>
      </Group>

      <div className="ed-google">
        <Icon name="info" size={16} />
        <div>
          <p className="ed-google-title">{t.googleTitle}</p>
          <p>
            {t.googleText}
          </p>
        </div>
      </div>

      <form
        action={deleteSiteAction.bind(null, siteId)}
        onSubmit={(e) => {
          if (!window.confirm(t.deleteConfirm)) e.preventDefault();
        }}
      >
        <button className="ed-delete">
          <Icon name="trash" size={15} />
          {t.deleteButton}
        </button>
      </form>
    </>
  );
}
