"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { connectDomainAction, searchNamesAction, type NameOffer } from "@/app/studio/sites/[id]/domain/actions";
import { buyLinks } from "@/lib/domains/providers";
import { BuyDomain, rupees } from "./BuyDomain";
import Link from "./StudioLink";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";

/**
 * Finds domain names nobody has taken and shows what they cost.
 * "Buy" shows the steps: a provider's own page with the name filled in, then
 * connecting it here, which adds it to our hosting. Offers with a rupee price
 * can also be bought from us (BuyDomain).
 *
 * `connect`: "open" can connect a name now, "plan" needs Pro or a yearly plan,
 * "off" one is connected already or domains are switched off.
 */
export function DomainFinder({ siteId, defaultQuery, connect, planHref, email }: { siteId: string; defaultQuery: string; email: string; connect: "open" | "plan" | "off"; planHref: string }) {
  const [buying, setBuying] = useState<string | null>(null);
  const router = useRouter();
  const [query, setQuery] = useState(defaultQuery);
  const [offers, setOffers] = useState<NameOffer[] | null>(null);
  const [taken, setTaken] = useState(0);
  const [asked, setAsked] = useState<{ domain: string; state: "free" | "taken" | "unknown" } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { t: all, msg } = useI18n();
  const t = all.domain;
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  const search = () =>
    start(async () => {
      setError(null);
      setBuying(null);
      const result = await searchNamesAction(siteId, query).catch(() => ({ ok: false as const, message: "failed" as const }));
      if (!result.ok) {
        setOffers(null);
        setError(result.message === "invalid" ? t.findInvalid : t.findFailed);
        return;
      }
      setOffers(result.offers);
      setTaken(result.taken);
      setAsked(result.asked);
    });

  // Adds the bought name to our hosting; the card below then shows its settings.
  const connectBought = (domain: string) =>
    start(async () => {
      setError(null);
      const result = await connectDomainAction(siteId, `www.${domain}`).catch(() => ({ ok: false as const, message: t.findFailed }));
      if (!result.ok) return setError(msg(result.message));
      setBuying(null);
      setOffers(null);
      router.refresh();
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
      {error && !buying && (
        <p className="st-note bk-err" role="alert">
          {error}
        </p>
      )}
      {offers && (
        <>
          {asked && (
            <p className={`dom-asked is-${asked.state}`} role="status">
              {(asked.state === "free" ? t.askedFree : asked.state === "taken" ? t.askedTaken : t.askedUnknown).replace("{domain}", asked.domain)}
              {asked.state === "unknown" && (
                <span className="dom-shops">
                  {buyLinks(asked.domain).map((shop) => (
                    <a key={shop.id} className="st-btn st-btn-ghost st-btn-sm" href={shop.href} target="_blank" rel="noopener noreferrer">
                      {shop.name} <Icon name="external" size={14} />
                    </a>
                  ))}
                </span>
              )}
            </p>
          )}
          {offers.length === 0 ? (
            <p className="st-note">{t.findNone}</p>
          ) : (
            <ul className="dom-offers">
              {offers.map((o) => (
                <li key={o.domain}>
                  <b>{o.domain}</b>
                  <span className="dom-price">
                    {o.rupees
                      ? (o.years > 1 ? t.sellPriceYears.replace("{n}", String(o.years)) : t.sellPrice).replace("{first}", rupees(o.rupees.first)).replace("{renewal}", rupees(o.rupees.renewal))
                      : o.price === undefined ? t.findNoPrice : o.years > 1 ? t.findPriceYears.replace("{price}", usd.format(o.price)).replace("{n}", String(o.years)) : t.findPrice.replace("{price}", usd.format(o.price))}
                    {!o.rupees && o.renewalPrice !== undefined ? ` · ${t.findRenews.replace("{price}", usd.format(o.renewalPrice))}` : ""}
                    {o.premium ? ` · ${t.findPremium}` : ""}
                  </span>
                  <span className="dom-acts">
                  <button type="button" className="st-btn st-btn-ghost st-btn-sm" aria-expanded={buying === o.domain} onClick={() => {
                      setError(null);
                      setBuying(buying === o.domain ? null : o.domain);
                    }}>
                    {t.buy}
                  </button>
                  </span>
                  {buying === o.domain && (
                    <div className="dom-steps">
                      {o.rupees && connect === "open" && <BuyDomain key={o.domain} siteId={siteId} domain={o.domain} price={o.rupees.first} email={email} />}
                      {o.rupees && connect === "plan" && (
                        <p>
                          {t.buyNeedsPlan} <Link href={planHref}>{t.seePlans}</Link>
                        </p>
                      )}
                      {o.rupees && <p className="dom-or">{t.sellOr}</p>}
                      <b>{t.buyTitle.replace("{domain}", o.domain)}</b>
                      <ol>
                        <li>
                          {t.buyStep1}
                          <span className="dom-shops">
                            {buyLinks(o.domain).map((shop) => (
                              <a key={shop.id} className="st-btn st-btn-ghost st-btn-sm" href={shop.href} target="_blank" rel="noopener noreferrer">
                                {shop.name} <Icon name="external" size={14} />
                              </a>
                            ))}
                          </span>
                        </li>
                        <li>
                          {t.buyStep2}
                          {connect === "open" && (
                            <span className="dom-shops">
                              <button type="button" className="st-btn st-btn-sm" disabled={pending} onClick={() => connectBought(o.domain)}>
                                {pending ? t.connecting : t.buyConnect}
                              </button>
                              {error && (
                                <span className="bk-err" role="alert">
                                  {error}
                                </span>
                              )}
                            </span>
                          )}
                          {connect === "plan" && (
                            <>
                              {" "}
                              {t.buyNeedsPlan} <Link href={planHref}>{t.seePlans}</Link>
                            </>
                          )}
                        </li>
                        <li>{t.buyStep3}</li>
                      </ol>
                    </div>
                  )}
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
