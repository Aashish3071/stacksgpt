"use client";
/* eslint-disable @next/next/no-img-element -- listing photos come from our proxy */

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { choosePlaceAction, createSiteAction, lookupAction, type FoundPlace, type LookupResult } from "@/app/studio/actions";
import { Icon } from "@/components/ui/Icon";
import type { PlaceCandidate } from "@/lib/places/types";
import { CATEGORIES, groupedCategories } from "@/lib/sites/categories";
import { CATEGORY_IDS, type CategoryId } from "@/lib/sites/content";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, type LanguageId } from "@/lib/sites/languages";

type Step =
  | { name: "input" }
  | { name: "choose"; candidates: PlaceCandidate[] }
  | { name: "confirm"; place: FoundPlace }
  | { name: "building"; place: FoundPlace; category: CategoryId };

export function NewSiteFlow({ demo, initialQuery = "" }: { demo: boolean; initialQuery?: string }) {
  const [step, setStep] = useState<Step>({ name: "input" });
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [language, setLanguage] = useState<LanguageId>("en");
  // Start with the owner's browser language when the site supports it.
  useEffect(() => {
    const guess = navigator.language?.slice(0, 2).toLowerCase();
    if (isLanguage(guess)) setLanguage(guess);
  }, []);
  const [pending, startTransition] = useTransition();
  const [showHelp, setShowHelp] = useState(false);

  function handle(result: LookupResult) {
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    if ("place" in result) {
      setCategory(result.place.suggestedCategory);
      setStep({ name: "confirm", place: result.place });
    } else {
      setStep({ name: "choose", candidates: result.candidates });
    }
  }

  // Arriving from the dashboard's box with a link already pasted: look it up.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !initialQuery.trim()) return;
    started.current = true;
    startTransition(async () => handle(await lookupAction(initialQuery)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on arrival
  }, []);

  function onLookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = String(new FormData(e.currentTarget).get("link") ?? "");
    startTransition(async () => handle(await lookupAction(input)));
  }

  function onChoose(id: string) {
    startTransition(async () => handle(await choosePlaceAction(id)));
  }

  function onCreate(place: FoundPlace) {
    if (!category) {
      setError("Please choose what kind of business this is.");
      return;
    }
    setError(null);
    setStep({ name: "building", place, category });
    startTransition(async () => {
      // Redirects to the editor on success.
      const result = await createSiteAction(place.id, category, language);
      if (result && !result.ok) {
        setError(result.message);
        setStep({ name: "confirm", place });
      }
    });
  }

  return (
    <div className="st-flow">
      <ol className="st-progress" aria-label="Progress">
        <li className={step.name === "input" || step.name === "choose" ? "is-current" : "is-done"}>Find your listing</li>
        <li className={step.name === "confirm" ? "is-current" : step.name === "building" ? "is-done" : ""}>Confirm details</li>
        <li className={step.name === "building" ? "is-current" : ""}>Build</li>
      </ol>

      {demo && (
        <p className="st-demo">
          <Icon name="info" size={16} />
          <span>Demo mode: no Google Maps key is set, so searches show sample businesses.</span>
        </p>
      )}

      {(step.name === "input" || step.name === "choose") && (
        <section className="st-card st-flow-card">
          <h1>Find your business on Google</h1>
          <p className="st-lead">Paste the link to your Google Maps listing, or type your business name and area.</p>
          <form onSubmit={onLookup} className="st-lookup">
            <label className="st-visually-hidden" htmlFor="link">
              Google Maps link or business name
            </label>
            <input
              id="link"
              name="link"
              type="text"
              required
              autoFocus
              defaultValue={initialQuery}
              autoComplete="off"
              placeholder="maps.app.goo.gl/… or business name and city"
            />
            <button className="st-btn" disabled={pending}>
              {pending ? "Looking…" : "Find my business"}
            </button>
          </form>

          <button type="button" className="st-link-btn st-help-toggle" onClick={() => setShowHelp((v) => !v)} aria-expanded={showHelp}>
            How do I find my Google Maps link?
          </button>
          {showHelp && (
            <ol className="st-help">
              <li>Open the Google Maps app, or google.com/maps on a computer.</li>
              <li>Search for your business and open its listing.</li>
              <li>
                Tap <b>Share</b>, then <b>Copy link</b>.
              </li>
              <li>Come back here and paste it in the box above.</li>
              <li>
                Not on Google Maps yet? <a href="/no-listing">Here is how to add your business</a>.
              </li>
            </ol>
          )}

          {step.name === "choose" && (
            <div className="st-candidates">
              <p className="st-sub">Which one is yours?</p>
              <ul>
                {step.candidates.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => onChoose(c.id)} disabled={pending}>
                      <span className="st-cand-name">{c.name}</span>
                      <span className="st-cand-meta">
                        {c.typeLabel ? `${c.typeLabel} · ` : ""}
                        {c.address}
                      </span>
                      <Icon name="chevronRight" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="st-attrib">Results from Google Maps</p>
            </div>
          )}
        </section>
      )}

      {step.name === "confirm" && (
        <section className="st-card st-flow-card">
          <h1>Is this your business?</h1>
          <div className="st-place">
            <div className="st-place-photo">{step.place.photoUrl ? <img src={step.place.photoUrl} alt="" /> : null}</div>
            <div>
              <p className="st-place-name">{step.place.name}</p>
              {step.place.typeLabel && <p className="st-place-meta">{step.place.typeLabel}</p>}
              <p className="st-place-meta">{step.place.address}</p>
              {step.place.rating ? (
                <p className="st-place-meta">
                  {step.place.rating.toFixed(1)} stars from {step.place.ratingCount} Google reviews
                </p>
              ) : null}
              <p className="st-attrib">From Google Maps</p>
            </div>
          </div>
          <button type="button" className="st-link-btn" onClick={() => setStep({ name: "input" })}>
            No, search again
          </button>

          <div className="ed-field st-cat-field">
            <label className="ed-label" htmlFor="business-type">
              What kind of business is it?
            </label>
            <select
              id="business-type"
              value={category ?? ""}
              onChange={(e) => setCategory(CATEGORY_IDS.includes(e.target.value as CategoryId) ? (e.target.value as CategoryId) : null)}
            >
              <option value="" disabled>
                Choose a type of business
              </option>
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
            {category && (
              <p className="st-cat-note">
                {step.place.suggestedCategory === category && <span className="st-badge">Suggested from your listing</span>}
                {CATEGORIES[category].hint}
              </p>
            )}
          </div>

          <div className="ed-field st-cat-field">
            <label className="ed-label" htmlFor="site-language">
              Website language
            </label>
            <select id="site-language" value={language} onChange={(e) => isLanguage(e.target.value) && setLanguage(e.target.value)}>
              {LANGUAGE_IDS.map((id) => (
                <option key={id} value={id}>
                  {LANGUAGES[id].native}
                  {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
                </option>
              ))}
            </select>
            <p className="st-cat-note">The words on your website, its buttons and your Google details will be in this language.</p>
          </div>

          <div className="st-flow-actions">
            <button type="button" className="st-btn st-btn-lg" onClick={() => onCreate(step.place)} disabled={pending}>
              Create my website
              <Icon name="arrowRight" size={16} />
            </button>
            <p className="st-hint">You can review your website before you publish.</p>
          </div>
        </section>
      )}

      {step.name === "building" && (
        <section className="st-card st-flow-card st-building" aria-live="polite">
          <span className="st-spinner" aria-hidden />
          <h1>Building your website</h1>
          <p className="st-lead">
            Building a website for {step.place.name} from your Google listing.
          </p>
          <ul className="st-build-list">
            {[
              "Name, address, hours and photos from Google",
              "A design suited to your kind of business",
              "Website copy you can edit",
            ].map((t) => (
              <li key={t}>
                <Icon name="check" size={16} />
                {t}
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && (
        <p className="st-error" role="alert">
          {error}
          {step.name === "input" && (
            <>
              {" "}
              <a href="/no-listing">No Google listing yet?</a>
            </>
          )}
        </p>
      )}

      <p className="st-back">
        <Link href="/studio">
          <Icon name="arrowLeft" size={16} />
          Back to your websites
        </Link>
      </p>
    </div>
  );
}
