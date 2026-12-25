"use client";

import { useMemo, useState, useTransition } from "react";
import { cancelBookingAction, saveBookingSetupAction } from "@/app/studio/sites/[id]/bookings/actions";
import { Icon } from "@/components/ui/Icon";
import type { BookingSetup } from "@/lib/tools/booking";
import { useI18n } from "./I18n";
import { failedAction } from "./useActionError";

/** Monday-first weekday names in the Studio's language. */
function weekdays(locale: string): string[] {
  const f = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 1 + i, 12))));
}

function zones(current: string): string[] {
  const all = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  return all.includes(current) ? all : [current, ...all];
}

/**
 * The owner's booking setup: on or off, services with their length,
 * weekly hours, time zone and how far ahead customers may book.
 */
export function BookingSetupForm({ siteId, initial }: { siteId: string; initial: BookingSetup }) {
  const [form, setForm] = useState<BookingSetup>(initial);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const { t: all, locale } = useI18n();
  const t = all.bookings;
  const days = useMemo(() => weekdays(locale), [locale]);
  const tzs = useMemo(() => zones(form.timeZone), [form.timeZone]);

  const update = (f: (s: BookingSetup) => BookingSetup) => {
    setState("idle");
    setForm(f);
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveBookingSetupAction(siteId, form).catch(failedAction);
      setState(result.ok ? "saved" : "error");
    });
  };
  const setDay = (i: number, ranges: BookingSetup["hours"][number]) => update((s) => ({ ...s, hours: s.hours.map((d, j) => (j === i ? ranges : d)) }));

  return (
    <form className="st-card bk-setup" onSubmit={save}>
      <label className="st-dir-toggle">
        <input type="checkbox" checked={form.enabled} onChange={(e) => update((s) => ({ ...s, enabled: e.target.checked }))} />
        <span>{t.switchOn}</span>
      </label>
      {!form.enabled && <p className="st-note">{t.offNote}</p>}

      <fieldset className="bk-fs">
        <legend>{t.services}</legend>
        {form.services.map((s, i) => (
          <div className="bk-service" key={s.id}>
            <label className="st-field ed-field">
              <span>{t.serviceName}</span>
              <input
                value={s.name}
                maxLength={80}
                required
                onChange={(e) => update((f) => ({ ...f, services: f.services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) }))}
              />
            </label>
            <label className="st-field ed-field bk-minutes">
              <span>{t.minutes}</span>
              <input
                type="number"
                min={5}
                max={480}
                step={5}
                required
                value={s.minutes}
                onChange={(e) => update((f) => ({ ...f, services: f.services.map((x, j) => (j === i ? { ...x, minutes: Number(e.target.value) || 0 } : x)) }))}
              />
            </label>
            {form.services.length > 1 && (
              <button type="button" className="st-btn st-btn-ghost st-btn-sm bk-remove" aria-label={t.remove} onClick={() => update((f) => ({ ...f, services: f.services.filter((_, j) => j !== i) }))}>
                <Icon name="trash" size={15} />
              </button>
            )}
          </div>
        ))}
        {form.services.length < 30 && (
          <button
            type="button"
            className="st-btn st-btn-ghost st-btn-sm"
            onClick={() =>
              update((f) => {
                let n = f.services.length + 1;
                while (f.services.some((x) => x.id === `s${n}`)) n++;
                return { ...f, services: [...f.services, { id: `s${n}`, name: "", minutes: 30 }] };
              })
            }
          >
            <Icon name="plus" size={15} /> {t.addService}
          </button>
        )}
      </fieldset>

      <fieldset className="bk-fs">
        <legend>{t.hours}</legend>
        {form.hours.map((ranges, i) => (
          <div className="bk-day-row" key={i}>
            <span className="bk-day-name">{days[i]}</span>
            <div className="bk-ranges">
              {ranges.length === 0 && <span className="bk-closed">{t.closed}</span>}
              {ranges.map((r, k) => (
                <span className="bk-range" key={k}>
                  <input type="time" step={900} value={r.from} required onChange={(e) => setDay(i, ranges.map((x, j) => (j === k ? { ...x, from: e.target.value } : x)))} />
                  <span aria-hidden="true">–</span>
                  <input type="time" step={900} value={r.to} required onChange={(e) => setDay(i, ranges.map((x, j) => (j === k ? { ...x, to: e.target.value } : x)))} />
                  <button type="button" className="bk-x" aria-label={t.remove} onClick={() => setDay(i, ranges.filter((_, j) => j !== k))}>
                    <Icon name="close" size={14} />
                  </button>
                </span>
              ))}
              {ranges.length < 3 && (
                <button
                  type="button"
                  className="bk-add"
                  onClick={() => setDay(i, [...ranges, ranges.length ? { from: ranges[ranges.length - 1].to < "20:00" ? ranges[ranges.length - 1].to : "18:00", to: "21:00" } : { from: "09:00", to: "17:00" }])}
                >
                  <Icon name="plus" size={14} /> {t.addHours}
                </button>
              )}
            </div>
          </div>
        ))}
      </fieldset>

      <div className="bk-row">
        <label className="st-field ed-field">
          <span>{t.timeZone}</span>
          <select value={form.timeZone} onChange={(e) => update((s) => ({ ...s, timeZone: e.target.value }))}>
            {tzs.map((z) => (
              <option key={z} value={z}>
                {z.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="st-field ed-field">
          <span>{t.step}</span>
          <select value={form.stepMinutes} onChange={(e) => update((s) => ({ ...s, stepMinutes: Number(e.target.value) as 15 | 30 | 60 }))}>
            {[15, 30, 60].map((n) => (
              <option key={n} value={n}>
                {t.stepMinutes.replace("{n}", String(n))}
              </option>
            ))}
          </select>
        </label>
        <label className="st-field ed-field">
          <span>{t.notice}</span>
          <input type="number" min={0} max={336} value={form.noticeHours} onChange={(e) => update((s) => ({ ...s, noticeHours: Math.max(0, Number(e.target.value) || 0) }))} />
        </label>
        <label className="st-field ed-field">
          <span>{t.daysAhead}</span>
          <input type="number" min={1} max={180} value={form.daysAhead} onChange={(e) => update((s) => ({ ...s, daysAhead: Math.max(1, Number(e.target.value) || 1) }))} />
        </label>
      </div>

      <div className="bk-actions">
        <button type="submit" className="st-btn" disabled={pending}>
          {t.save}
        </button>
        {state === "saved" && (
          <span className="st-note bk-ok" role="status">
            <Icon name="check" size={15} /> {t.saved}
          </span>
        )}
        {state === "error" && (
          <span className="st-note bk-err" role="alert">
            {t.error}
          </span>
        )}
      </div>
    </form>
  );
}

/** Cancels one booking after a second tap; the customer is not told automatically, so the owner contacts them. */
export function CancelBooking({ siteId, bookingId, label }: { siteId: string; bookingId: string; label: string }) {
  const [armed, setArmed] = useState(false);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={`st-btn st-btn-ghost st-btn-sm bk-cancel${armed ? " is-armed" : ""}`}
      disabled={pending}
      onClick={() => (armed ? start(async () => void (await cancelBookingAction(siteId, bookingId).catch(failedAction))) : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      {armed ? `${label}?` : label}
    </button>
  );
}
