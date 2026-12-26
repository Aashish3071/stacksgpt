"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Interval, PaidPlan } from "@/lib/billing/intent";
import { compareRows } from "@/lib/plan-features";
import { planFor, PLANS } from "@/lib/plans";
import { useI18n } from "./I18n";

export type PlanOffer = { plan: PaidPlan; name: string; monthly: string; yearly: string };

/**
 * The step before any payment: the plans side by side with what each one
 * includes, monthly or yearly, and one button that goes on with the plan
 * picked. What the button does (Razorpay, Paddle, an email) is the caller's.
 */
export function PlanChooser({
  offers,
  plan,
  interval,
  onPlan,
  onInterval,
  domainSoon,
  busy,
  actionLabel,
  onContinue,
  href,
}: {
  offers: PlanOffer[];
  plan: PaidPlan;
  interval: Interval;
  onPlan: (plan: PaidPlan) => void;
  onInterval: (interval: Interval) => void;
  /** Own domains are not switched on yet: marked "coming soon". */
  domainSoon: boolean;
  busy: boolean;
  /** The button's words for the picked plan, before its price. */
  actionLabel: string;
  onContinue?: () => void;
  /** Makes the button a link instead (upgrade by email). */
  href?: string;
}) {
  const { t: all } = useI18n();
  const t = all.plan;
  const picked = offers.find((o) => o.plan === plan) ?? offers[0];
  const price = (o: PlanOffer) => (interval === "monthly" ? t.perMonth.replace("{price}", o.monthly) : t.perYear.replace("{price}", o.yearly));
  const action = (
    <>
      {busy ? t.changing : actionLabel}
      {!busy && <span className="pc-go-price">{price(picked)}</span>}
    </>
  );
  const cell = (o: PlanOffer) => (o.plan === picked.plan ? "is-picked" : undefined);

  return (
    <div className="pc">
      <div className="st-plan-interval" role="radiogroup" aria-label={t.billing}>
        {(["monthly", "yearly"] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={interval === k} className={interval === k ? "is-on" : ""} disabled={busy} onClick={() => onInterval(k)}>
            {k === "monthly" ? t.monthly : t.yearly}
          </button>
        ))}
      </div>

      <fieldset className="pc-plans" disabled={busy}>
        <legend className="pc-hidden">{t.chooseTitle}</legend>
        {offers.map((o) => (
          <label key={o.plan} className={`pc-plan ${o.plan === picked.plan ? "is-picked" : ""}`}>
            <input type="radio" name="plan-choice" value={o.plan} checked={o.plan === picked.plan} onChange={() => onPlan(o.plan)} />
            <b>{o.name}</b>
            <span>{price(o)}</span>
          </label>
        ))}
      </fieldset>

      <table className="pc-table">
        <thead>
          <tr>
            <td />
            {offers.map((o) => (
              <th key={o.plan} scope="col" className={cell(o)}>{o.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">{t.creditsMonthly}</th>
            {offers.map((o) => (
              <td key={o.plan} className={cell(o)}><b>{PLANS[o.plan].editsPerMonth}</b></td>
            ))}
          </tr>
          {compareRows(interval).map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.key === "domain" && domainSoon ? `${t.features.domain} (${t.soon})` : t.features[row.key]}</th>
              {offers.map((o) => (
                <td key={o.plan} className={cell(o)}>
                  {row.in[o.plan] ? (
                    <>
                      <Icon name="check" size={18} />
                      <span className="pc-hidden">{t.included}</span>
                    </>
                  ) : row.key === "domain" && planFor(o.plan, "yearly").customDomain ? (
                    <span className="pc-yearly">{t.yearlyOnly}</span>
                  ) : (
                    <>
                      <span className="pc-no" aria-hidden>–</span>
                      <span className="pc-hidden">{t.notIncluded}</span>
                    </>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="pc-go">
        {href ? (
          <a className="st-btn" href={href}>{action}</a>
        ) : (
          <button type="button" className="st-btn" disabled={busy} onClick={onContinue}>{action}</button>
        )}
      </div>
    </div>
  );
}

/** Until online payment opens, an upgrade is an email; the plan is then switched by hand. */
export function EmailUpgrade({ offers, hrefs, initialPlan, initialInterval, domainSoon }: {
  offers: PlanOffer[];
  hrefs: Partial<Record<PaidPlan, string>>;
  initialPlan: PaidPlan;
  initialInterval: Interval;
  domainSoon: boolean;
}) {
  const { t: all } = useI18n();
  const [plan, setPlan] = useState(initialPlan);
  const [interval, setInterval] = useState(initialInterval);
  return (
    <PlanChooser
      offers={offers}
      plan={plan}
      interval={interval}
      onPlan={setPlan}
      onInterval={setInterval}
      domainSoon={domainSoon}
      busy={false}
      actionLabel={all.plan.upgradeTo.replace("{plan}", offers.find((o) => o.plan === plan)?.name ?? "")}
      href={hrefs[plan]}
    />
  );
}
