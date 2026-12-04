"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { deleteSiteAction, saveSiteAction } from "@/app/studio/actions";
import { SiteView } from "@/components/site/SiteView";
import type { Place } from "@/lib/places/types";
import { CATEGORIES } from "@/lib/sites/categories";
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

type SaveState = { kind: "saved"; at?: string } | { kind: "dirty" } | { kind: "saving" } | { kind: "error"; message: string };

type Props = { siteId: string; initialCategory: CategoryId; initialContent: SiteContent; place: Place };

const AUTOSAVE_MS = 900;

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

export function Editor({ siteId, initialCategory, initialContent, place }: Props) {
  const [content, setContent] = useState<SiteContent>(initialContent);
  const [category, setCategory] = useState<CategoryId>(initialCategory);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [save, setSave] = useState<SaveState>({ kind: "saved" });
  const version = useRef(0);
  const savedVersion = useRef(0);

  const update = useCallback((fn: (draft: SiteContent) => void) => {
    setContent((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    version.current += 1;
    setSave({ kind: "dirty" });
  }, []);

  const changeCategory = (id: CategoryId) => {
    setCategory(id);
    version.current += 1;
    setSave({ kind: "dirty" });
  };

  // Autosave after a short pause in typing.
  useEffect(() => {
    if (save.kind !== "dirty") return;
    const v = version.current;
    const timer = setTimeout(async () => {
      setSave({ kind: "saving" });
      const result = await saveSiteAction(siteId, content, category);
      if (result.ok) {
        savedVersion.current = v;
        setSave(version.current === v ? { kind: "saved", at: result.savedAt } : { kind: "dirty" });
      } else {
        setSave({ kind: "error", message: result.message });
      }
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [content, category, save.kind, siteId]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (version.current !== savedVersion.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  const statusText =
    save.kind === "saving"
      ? "Saving…"
      : save.kind === "dirty"
        ? "Unsaved changes"
        : save.kind === "error"
          ? save.message
          : "All changes saved";

  const googlePhone = place.internationalPhone || place.phone || "";

  return (
    <div className="ed">
      <header className="ed-top">
        <Link href="/studio" className="ed-back">
          ← Your websites
        </Link>
        <p className="ed-title">{place.name}</p>
        <p className={`ed-status is-${save.kind}`} role="status">
          {statusText}
        </p>
        <div className="ed-device" role="group" aria-label="Preview size">
          <button type="button" className={device === "desktop" ? "is-on" : ""} onClick={() => setDevice("desktop")}>
            Computer
          </button>
          <button type="button" className={device === "phone" ? "is-on" : ""} onClick={() => setDevice("phone")}>
            Phone
          </button>
        </div>
        <Link href={`/studio/sites/${siteId}/preview`} className="st-btn st-btn-ghost st-btn-sm" target="_blank">
          Full preview
        </Link>
        <button type="button" className="st-btn st-btn-sm" disabled title="Publishing is coming next">
          Publish
        </button>
      </header>

      <div className="ed-main">
        <aside className="ed-panel" aria-label="Edit your website">
          {place.demo && (
            <p className="st-demo">
              <b>Sample business.</b> Demo mode is on, so this listing is not real.
            </p>
          )}

          <Group title="Look and feel" open>
            <Field label="Type of business">
              <select value={category} onChange={(e) => changeCategory(e.target.value as CategoryId)}>
                {CATEGORY_IDS.map((id) => (
                  <option key={id} value={id}>
                    {CATEGORIES[id].label}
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
            <Field label="WhatsApp number" hint="Adds a WhatsApp button. Leave empty to hide it.">
              <input
                inputMode="tel"
                value={content.contact.whatsapp}
                placeholder="98200 00000"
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
                + Add a service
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
                + Add a question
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
            <p className="ed-google-title">From your Google listing</p>
            <p>
              Your name, address, timings, photos and reviews are shown live from Google. To change them, update your
              Google Business Profile and this website will follow.
            </p>
          </div>

          <form
            action={deleteSiteAction.bind(null, siteId)}
            onSubmit={(e) => {
              if (!window.confirm("Delete this draft website? This cannot be undone.")) e.preventDefault();
            }}
          >
            <button className="ed-delete">Delete this draft</button>
          </form>
        </aside>

        <section className="ed-preview" aria-label="Live preview">
          <div
            className={`ed-frame is-${device}`}
            onClickCapture={(e) => {
              // Links in the preview should not leave the editor.
              if ((e.target as HTMLElement).closest("a")) e.preventDefault();
            }}
          >
            <SiteView place={place} content={content} category={category} />
          </div>
        </section>
      </div>
    </div>
  );
}
