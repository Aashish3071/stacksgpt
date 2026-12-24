"use client";

import { useState, useTransition } from "react";
import { requestFreeDomainAction, searchNamesAction, type NameOffer } from "@/app/studio/sites/[id]/domain/actions";
import Link from "./StudioLink";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";

/**
 * Finds domain names nobody has taken and shows what they cost. On a yearly
 * plan the owner can ask for one of them free for its first year; otherwise
 * they buy at the provider they like, then connect it.
 *
 * `free`: "open" can ask, "asked" already has (`asked` is the name),
 * "yearly" would need yearly billing, "off" domains are not available.
 */
export function DomainFinder({ siteId, defaultQuery, free, asked, yearlyHref }: { siteId: string; defaultQuery: string; free: "open" | "asked" | "yearly" | "off"; asked: string | null; yearlyHref: string }) {
  const [got, setGot] = useState(asked);
  const [armed, setArmed] = useState<string | null>(null);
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

  // The first tap asks to confirm, since only one name can be asked for.
  const claim = (domain: string) => {
    if (armed !== domain) return setArmed(domain);
    start(async () => {
      setError(null);
      const result = await requestFreeDomainAction(siteId, domain).catch(() => ({ ok: false as const, message: "failed" as const }));
      setArmed(null);
      if (result.ok) setGot(result.domain);
      else setError(result.message === "notFree" ? t.freeNotThis : t.freeFailed);
    });
  };

  return (
    <section className="st-card st-dom-card dom-find">
      <h2>{t.findTitle}</h2>
      <p className="st-note">{t.findLead}</p>
      {got ? (
        <p className="st-note" role="status">
          <Icon name="check" size={15} /> {t.freeAsked.replace("{domain}", got)}
        </p>
      ) : free === "open" ? (
        <p className="st-note">
          <b>{t.freeOpen}</b>
        </p>
      ) : free === "yearly" ? (
        <p className="st-note">
          {t.freeYearly} <Link href={yearlyHref}>{t.freeYearlyLink}</Link>
        </p>
      ) : null}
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
                  <span className="dom-acts">
                  {free === "open" && !got && o.free && (
                    <button type="button" className="st-btn st-btn-sm" disabled={pending} onClick={() => claim(o.domain)}>
                      {armed === o.domain ? t.freeConfirm : t.freeGet}
                    </button>
                  )}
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
                  </span>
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
