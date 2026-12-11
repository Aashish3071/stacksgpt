"use client";

import { useState, useTransition } from "react";
import { searchNamesAction, type NameOffer } from "@/app/studio/sites/[id]/domain/actions";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";

/**
 * Finds free domain names for the business and shows what they cost. Nothing
 * is bought here: the owner buys at the provider they like, then connects it.
 */
export function DomainFinder({ siteId, defaultQuery }: { siteId: string; defaultQuery: string }) {
  const [query, setQuery] = useState(defaultQuery);
  const [offers, setOffers] = useState<NameOffer[] | null>(null);
  const [taken, setTaken] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const t = useI18n().t.domain;
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  const search = () =>
    start(async () => {
      setError(null);
      const result = await searchNamesAction(siteId, query).catch(() => ({ ok: false as const, message: "failed" as const }));
      if (!result.ok) {
        setOffers(null);
        setError(result.message === "invalid" ? t.findInvalid : t.findFailed);
        return;
      }
      setOffers(result.offers);
      setTaken(result.taken);
    });

  return (
    <section className="st-card st-dom-card dom-find">
      <h2>{t.findTitle}</h2>
      <p className="st-note">{t.findLead}</p>
      <form
        className="dom-find-form"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <input value={query} maxLength={80} aria-label={t.findTitle} placeholder={t.findPlaceholder} onChange={(e) => setQuery(e.target.value)} />
        <button type="submit" className="st-btn" disabled={pending || !query.trim()}>
          <Icon name="search" size={16} /> {pending ? t.finding : t.find}
        </button>
      </form>
      {error && (
        <p className="st-note bk-err" role="alert">
          {error}
        </p>
      )}
      {offers && (
        <>
          {offers.length === 0 ? (
            <p className="st-note">{t.findNone}</p>
          ) : (
            <ul className="dom-offers">
              {offers.map((o) => (
                <li key={o.domain}>
                  <b>{o.domain}</b>
                  <span className="dom-price">
                    {o.price !== undefined ? t.findPrice.replace("{price}", usd.format(o.price)) : ""}
                    {o.renewalPrice !== undefined ? ` · ${t.findRenews.replace("{price}", usd.format(o.renewalPrice))}` : ""}
                    {o.premium ? ` · ${t.findPremium}` : ""}
                  </span>
                  <button
                    type="button"
                    className="st-btn st-btn-ghost st-btn-sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(o.domain).catch(() => undefined);
                      setCopied(o.domain);
                      setTimeout(() => setCopied(null), 1500);
                    }}
                  >
                    <Icon name={copied === o.domain ? "check" : "copy"} size={15} /> {copied === o.domain ? t.findCopied : t.findCopy}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {offers.length > 0 && <p className="st-note">{t.findHow}</p>}
          {taken > 0 && <p className="st-note">{t.findTaken.replace("{n}", String(taken))}</p>}
        </>
      )}
    </section>
  );
}
