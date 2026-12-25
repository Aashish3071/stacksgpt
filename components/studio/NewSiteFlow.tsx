"use client";
/* eslint-disable @next/next/no-img-element -- listing photos come from our proxy */

import { track } from "@/lib/track";
import Link from "@/components/studio/StudioLink";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { choosePlaceAction, createOwnSiteAction, createSiteAction, lookupAction, type FoundPlace, type LookupResult } from "@/app/studio/actions";
import { Icon } from "@/components/ui/Icon";
import { OwnBusinessForm, readOwnForm, type OwnDetails } from "./OwnBusinessForm";
import { useActionError } from "./useActionError";
import type { PlaceCandidate } from "@/lib/places/types";
import { groupedCategories } from "@/lib/sites/categories";
import { CATEGORY_IDS, type CategoryId } from "@/lib/sites/content";
import { isLanguage, LANGUAGE_IDS, LANGUAGES, type LanguageId } from "@/lib/sites/languages";
import type { CountryOption } from "@/lib/places/own-shared";
import type { UiLocale } from "@/lib/i18n/locales";
import { en, type Messages } from "@/lib/i18n/messages/en";

function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (hole, key: string) => (key in values ? String(values[key]) : hole));
}

type Step =
  | { name: "input" }
  | { name: "choose"; candidates: PlaceCandidate[] }
  | { name: "confirm"; place: FoundPlace }
  | { name: "building"; place: FoundPlace; category: CategoryId }
  /** No Google listing: the owner describes the business. */
  | { name: "describe" }
  | { name: "buildingOwn"; name_: string };

export function NewSiteFlow({
  demo,
  guest = false,
  initialQuery = "",
  startDescribing = false,
  locale = "en",
  countries,
  t = en.newSite,
  categories = en.categories,
  groups = en.categoryGroups,
}: {
  demo: boolean;
  /** A visitor without an account: they build as a guest and save the site by signing up. */
  guest?: boolean;
  initialQuery?: string;
  /** Open straight on "Describe your business" (from the landing page's link). */
  startDescribing?: boolean;
  /** The language the owner is using StacksGPT in; their new website starts in it. */
  locale?: UiLocale;
  countries: CountryOption[];
  t?: Messages["newSite"];
  categories?: Messages["categories"];
  groups?: Messages["categoryGroups"];
}) {
  const [step, setStep] = useState<Step>(startDescribing ? { name: "describe" } : { name: "input" });
  const [error, setError] = useState<string | null>(null);
  // The server asks this visitor to create an account first (guest limits).
  const [signUp, setSignUp] = useState(false);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [language, setLanguage] = useState<LanguageId>(locale);
  // Start with the language they are using StacksGPT in, or else their browser's.
  useEffect(() => {
    if (locale !== "en") return;
    const guess = navigator.language?.slice(0, 2).toLowerCase();
    if (isLanguage(guess)) setLanguage(guess);
  }, [locale]);
  const [pending, startTransition] = useTransition();
  const [showHelp, setShowHelp] = useState(false);
  // What was typed in "Describe your business", to fill the form again if building fails.
  const [typed, setTyped] = useState<OwnDetails | null>(null);
  const actionError = useActionError();
  const failed = (e: unknown) => ({ ok: false as const, message: actionError(e), signUp: undefined });

  function handle(result: LookupResult) {
    if (!result.ok) {
      setError(result.message);
      setSignUp(Boolean(result.signUp));
      return;
    }
    setError(null);
    setSignUp(false);
    if ("place" in result) {
      setCategory(result.place.suggestedCategory);
      setStep({ name: "confirm", place: result.place });
    } else {
      setStep({ name: "choose", candidates: result.candidates });
    }
  }

  // Arriving with a link already pasted (landing page or dashboard): look it
  // up, and when it is one clear business, start building straight away. The
  // type of business and the language can be changed in the editor.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !initialQuery.trim()) return;
    started.current = true;
    startTransition(async () => {
      const result = await lookupAction(initialQuery).catch(failed);
      if (result.ok && "place" in result && result.place.suggestedCategory) {
        const guess = navigator.language?.slice(0, 2).toLowerCase();
        const lang: LanguageId = locale !== "en" ? locale : isLanguage(guess) ? guess : "en";
        setCategory(result.place.suggestedCategory);
        setLanguage(lang);
        build(result.place, result.place.suggestedCategory, lang);
        return;
      }
      handle(result);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on arrival
  }, []);

  function onLookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = String(new FormData(e.currentTarget).get("link") ?? "");
    track("business_search");
    startTransition(async () => handle(await lookupAction(input).catch(failed)));
  }

  function onChoose(id: string) {
    startTransition(async () => handle(await choosePlaceAction(id).catch(failed)));
  }

  function build(place: FoundPlace, chosen: CategoryId, lang: LanguageId) {
    setError(null);
    setStep({ name: "building", place, category: chosen });
    startTransition(async () => {
      // Redirects to the editor on success.
      const result = await createSiteAction(place.id, chosen, lang).catch(failed);
      if (result && !result.ok) {
        setError(result.message);
        setSignUp(Boolean(result.signUp));
        setStep({ name: "confirm", place });
      }
    });
  }

  function onDescribe(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!category) {
      setError(t.chooseType);
      return;
    }
    const details = readOwnForm(e.currentTarget);
    const chosen = category;
    setTyped({ ...details, hours: details.hours.split("\n") });
    setError(null);
    setStep({ name: "buildingOwn", name_: details.name });
    startTransition(async () => {
      // Redirects to the editor on success.
      const result = await createOwnSiteAction(details, chosen, language).catch(failed);
      if (result && !result.ok) {
        setError(result.message);
        setSignUp(Boolean(result.signUp));
        setStep({ name: "describe" });
      }
    });
  }

  function onCreate(place: FoundPlace) {
    if (!category) {
      setError(t.chooseType);
      return;
    }
    build(place, category, language);
  }

  return (
    <div className="st-flow">
      <ol className="st-progress" aria-label={t.progress}>
        <li className={step.name === "input" || step.name === "choose" || step.name === "describe" ? "is-current" : "is-done"}>{t.stepFind}</li>
        <li className={step.name === "confirm" ? "is-current" : step.name === "building" || step.name === "buildingOwn" ? "is-done" : ""}>{t.stepConfirm}</li>
        <li className={step.name === "building" || step.name === "buildingOwn" ? "is-current" : ""}>{t.stepBuild}</li>
      </ol>

      {demo && (
        <p className="st-demo">
          <Icon name="info" size={16} />
          <span>{t.demo}</span>
        </p>
      )}

      {step.name === "input" && pending && initialQuery && (
        <section className="st-card st-flow-card st-building" aria-live="polite">
          <span className="st-spinner" aria-hidden />
          <h1>{t.finding}</h1>
          <p className="st-lead">{initialQuery.length > 80 ? `${initialQuery.slice(0, 77)}…` : initialQuery}</p>
        </section>
      )}

      {((step.name === "input" && !(pending && initialQuery)) || step.name === "choose") && (
        <section className="st-card st-flow-card">
          <h1>{t.findTitle}</h1>
          <p className="st-lead">{t.findLead}</p>
          <form onSubmit={onLookup} className="st-lookup">
            <label className="st-visually-hidden" htmlFor="link">
              {t.inputLabel}
            </label>
            <input
              id="link"
              name="link"
              type="text"
              required
              autoFocus
              defaultValue={initialQuery}
              autoComplete="off"
              placeholder={t.inputPlaceholder}
            />
            <button className="st-btn" disabled={pending}>
              {pending ? t.looking : t.find}
            </button>
          </form>

          <button type="button" className="st-link-btn st-help-toggle" onClick={() => setShowHelp((v) => !v)} aria-expanded={showHelp}>
            {t.helpToggle}
          </button>
          {showHelp && (
            <ol className="st-help">
              <li>{t.help1}</li>
              <li>{t.help2}</li>
              <li>
                {t.help3Before} <b>{t.help3Share}</b>
                {t.help3Middle} <b>{t.help3Copy}</b>
                {t.help3After}
              </li>
              <li>{t.help4}</li>
              <li>
                {t.help5} <Link href="/no-listing">{t.help5Link}</Link>.
              </li>
            </ol>
          )}

          <p className="st-describe-link">
            {t.noGoogle}{" "}
            <button type="button" className="st-link-btn" onClick={() => { setError(null); setStep({ name: "describe" }); }}>
              {t.describeLink}
            </button>
          </p>

          {step.name === "choose" && (
            <div className="st-candidates">
              <p className="st-sub">{t.whichOne}</p>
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
              <p className="st-attrib">{t.resultsFrom}</p>
            </div>
          )}
        </section>
      )}

      {step.name === "confirm" && (
        <section className="st-card st-flow-card">
          <h1>{t.confirmTitle}</h1>
          <div className="st-place">
            <div className="st-place-photo">{step.place.photoUrl ? <img src={step.place.photoUrl} alt="" /> : null}</div>
            <div>
              <p className="st-place-name">{step.place.name}</p>
              {step.place.typeLabel && <p className="st-place-meta">{step.place.typeLabel}</p>}
              <p className="st-place-meta">{step.place.address}</p>
              {step.place.rating ? (
                <p className="st-place-meta">
                  {fill(t.rating, { rating: step.place.rating.toFixed(1), count: step.place.ratingCount ?? 0 })}
                </p>
              ) : null}
              <p className="st-attrib">{t.fromGoogle}</p>
            </div>
          </div>
          <button type="button" className="st-link-btn" onClick={() => setStep({ name: "input" })}>
            {t.searchAgain}
          </button>

          <div className="ed-field st-cat-field">
            <label className="ed-label" htmlFor="business-type">
              {t.typeLabel}
            </label>
            <select
              id="business-type"
              value={category ?? ""}
              onChange={(e) => setCategory(CATEGORY_IDS.includes(e.target.value as CategoryId) ? (e.target.value as CategoryId) : null)}
            >
              <option value="" disabled>
                {t.typeChoose}
              </option>
              {groupedCategories().map(({ group, items }) => (
                <optgroup key={group} label={groups[group]}>
                  {items.map((c) => (
                    <option key={c.id} value={c.id}>
                      {categories[c.id].label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            {category && (
              <p className="st-cat-note">
                {step.place.suggestedCategory === category && <span className="st-badge">{t.suggested}</span>}
                {categories[category].hint}
              </p>
            )}
          </div>

          <div className="ed-field st-cat-field">
            <label className="ed-label" htmlFor="site-language">
              {t.languageLabel}
            </label>
            <select id="site-language" value={language} onChange={(e) => isLanguage(e.target.value) && setLanguage(e.target.value)}>
              {LANGUAGE_IDS.map((id) => (
                <option key={id} value={id}>
                  {LANGUAGES[id].native}
                  {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
                </option>
              ))}
            </select>
            <p className="st-cat-note">{t.languageNote}</p>
          </div>

          <div className="st-flow-actions">
            <button type="button" className="st-btn st-btn-lg" onClick={() => onCreate(step.place)} disabled={pending}>
              {t.create}
              <Icon name="arrowRight" size={16} />
            </button>
            <p className="st-hint">{t.reviewHint}</p>
          </div>
        </section>
      )}

      {step.name === "describe" && (
        <section className="st-card st-flow-card">
          <h1>{t.describeTitle}</h1>
          <p className="st-lead">{t.describeLead}</p>
          <OwnBusinessForm t={t} countries={countries} initial={typed} onSubmit={onDescribe}>
            <div className="ed-field st-cat-field">
              <label className="ed-label" htmlFor="own-type">
                {t.typeLabel}
              </label>
              <select
                id="own-type"
                value={category ?? ""}
                onChange={(e) => setCategory(CATEGORY_IDS.includes(e.target.value as CategoryId) ? (e.target.value as CategoryId) : null)}
              >
                <option value="" disabled>
                  {t.typeChoose}
                </option>
                {groupedCategories().map(({ group, items }) => (
                  <optgroup key={group} label={groups[group]}>
                    {items.map((c) => (
                      <option key={c.id} value={c.id}>
                        {categories[c.id].label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="ed-field st-cat-field">
              <label className="ed-label" htmlFor="own-language">
                {t.languageLabel}
              </label>
              <select id="own-language" value={language} onChange={(e) => isLanguage(e.target.value) && setLanguage(e.target.value)}>
                {LANGUAGE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {LANGUAGES[id].native}
                    {id !== "en" ? ` (${LANGUAGES[id].english})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="st-flow-actions">
              <button type="submit" className="st-btn st-btn-lg" disabled={pending}>
                {t.create}
                <Icon name="arrowRight" size={16} />
              </button>
              <p className="st-hint">{t.describeHint}</p>
            </div>
          </OwnBusinessForm>
          <button type="button" className="st-link-btn" onClick={() => { setError(null); setStep({ name: "input" }); }}>
            {t.describeBack}
          </button>
        </section>
      )}

      {step.name === "buildingOwn" && (
        <section className="st-card st-flow-card st-building" aria-live="polite">
          <span className="st-spinner" aria-hidden />
          <h1>{t.buildingTitle}</h1>
          <p className="st-lead">{fill(t.buildingLeadOwn, { name: step.name_ })}</p>
        </section>
      )}

      {step.name === "building" && (
        <section className="st-card st-flow-card st-building" aria-live="polite">
          <span className="st-spinner" aria-hidden />
          <h1>{t.buildingTitle}</h1>
          <p className="st-lead">{fill(t.buildingLead, { name: step.place.name })}</p>
          <ul className="st-build-list">
            {t.buildingSteps.map((line) => (
              <li key={line}>
                <Icon name="check" size={16} />
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}

      {error && (
        <p className="st-error" role="alert">
          {error}
          {signUp ? (
            <>
              {" "}
              <Link href={`/studio/sign-in?mode=signup&next=${encodeURIComponent(initialQuery ? `/studio/new?q=${encodeURIComponent(initialQuery)}` : "/studio/new")}`}>
                {t.signUpFree}
              </Link>
            </>
          ) : step.name === "input" && (
            <>
              {" "}
              <Link href="/no-listing">{t.noListing}</Link>
            </>
          )}
        </p>
      )}

      {!guest && (
        <p className="st-back">
          <Link href="/studio">
            <Icon name="arrowLeft" size={16} />
            {t.back}
          </Link>
        </p>
      )}
    </div>
  );
}
