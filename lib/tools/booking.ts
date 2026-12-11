import { z } from "zod";

/**
 * Online booking (Starter and Pro). Client-safe and free of the database,
 * so the slot maths can be tested: the owner sets services and weekly
 * hours in their time zone, and visitors pick a free time on /book.
 */

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export const RangeSchema = z
  .object({ from: z.string().regex(TIME), to: z.string().regex(TIME) })
  .refine((r) => r.from < r.to, "A time range must end after it starts");

export const BookingServiceSchema = z.object({
  id: z.string().regex(/^s[a-z0-9]{1,12}$/),
  name: z.string().trim().min(1).max(80),
  minutes: z.number().int().min(5).max(480),
});
export type BookingService = z.infer<typeof BookingServiceSchema>;

export const BookingSetupSchema = z.object({
  enabled: z.boolean(),
  timeZone: z.string().min(1).max(60).refine(validTimeZone, "Unknown time zone"),
  services: z.array(BookingServiceSchema).max(30),
  /** Monday first: hours[0] is Monday, hours[6] Sunday. Up to three ranges a day. */
  hours: z.array(z.array(RangeSchema).max(3)).length(7),
  /** Earliest booking, in hours from now. */
  noticeHours: z.number().int().min(0).max(336),
  /** How far ahead visitors may book, in days. */
  daysAhead: z.number().int().min(1).max(180),
  /** Times offered every this many minutes. */
  stepMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]),
});
export type BookingSetup = z.infer<typeof BookingSetupSchema>;

export function validTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** A sensible start: weekdays 9 to 5, one hour-long appointment. */
export function defaultSetup(timeZone: string | null | undefined, serviceName: string): BookingSetup {
  const day = [{ from: "09:00", to: "17:00" }];
  return {
    enabled: false,
    timeZone: timeZone && validTimeZone(timeZone) ? timeZone : "UTC",
    services: [{ id: "s1", name: serviceName, minutes: 60 }],
    hours: [day, day, day, day, day, [], []],
    noticeHours: 2,
    daysAhead: 30,
    stepMinutes: 30,
  };
}

/* ---------- Time zones without a library ---------- */

/** Minutes the zone is ahead of UTC at that moment. */
export function zoneOffset(at: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(at));
  const n = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute"), n("second"));
  return Math.round((asUtc - Math.floor(at / 1000) * 1000) / 60000);
}

/** The moment it is `time` on `day` (YYYY-MM-DD) in the zone. */
export function zonedTime(day: string, time: string, timeZone: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let at = wall - zoneOffset(wall, timeZone) * 60000;
  // Around a clock change the offset can differ at the real moment.
  at = wall - zoneOffset(at, timeZone) * 60000;
  return new Date(at);
}

/** Today's date (YYYY-MM-DD) in the zone. */
export function zonedDay(at: Date, timeZone: string): string {
  return new Date(at.getTime() + zoneOffset(at.getTime(), timeZone) * 60000).toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 for Monday … 6 for Sunday. */
export function weekdayOf(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
}

const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const toTime = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;

export type Busy = { startsAt: Date; endsAt: Date };

/**
 * The free start times ("HH:MM", local) for a service on one day: inside
 * the day's hours, after the notice period, within the booking window, and
 * not overlapping a confirmed booking.
 */
export function freeTimes(setup: BookingSetup, service: BookingService, day: string, busy: Busy[], now = new Date()): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return [];
  const today = zonedDay(now, setup.timeZone);
  if (day < today || day > addDays(today, setup.daysAhead)) return [];
  const earliest = now.getTime() + setup.noticeHours * 3600_000;
  const out: string[] = [];
  for (const range of setup.hours[weekdayOf(day)] ?? []) {
    const end = toMinutes(range.to);
    for (let t = toMinutes(range.from); t + service.minutes <= end; t += setup.stepMinutes) {
      const time = toTime(t);
      const start = zonedTime(day, time, setup.timeZone).getTime();
      const stop = start + service.minutes * 60000;
      if (start < earliest) continue;
      if (busy.some((b) => b.startsAt.getTime() < stop && b.endsAt.getTime() > start)) continue;
      if (!out.includes(time)) out.push(time);
    }
  }
  return out.sort();
}

/** The days in the booking window that have hours at all (not counting bookings). */
export function openDays(setup: BookingSetup, now = new Date()): string[] {
  const today = zonedDay(now, setup.timeZone);
  const out: string[] = [];
  for (let i = 0; i <= setup.daysAhead; i++) {
    const day = addDays(today, i);
    if ((setup.hours[weekdayOf(day)] ?? []).length) out.push(day);
  }
  return out;
}

/** Bookings are possible: switched on, with a service and some hours. */
export function bookable(setup: BookingSetup | null | undefined): setup is BookingSetup {
  return Boolean(setup?.enabled && setup.services.length && setup.hours.some((d) => d.length));
}

/** The days a visitor can pick for a service: open days with at least one free time. */
export function freeDays(setup: BookingSetup, service: BookingService, busy: Busy[], now = new Date(), limit = 21): string[] {
  const out: string[] = [];
  for (const day of openDays(setup, now)) {
    if (freeTimes(setup, service, day, busy, now).length) out.push(day);
    if (out.length >= limit) break;
  }
  return out;
}

/** How a booking's moment reads to people, in the site's language and the business's time zone. */
export function formatWhen(at: Date, timeZone: string, locale: string, withDay = true): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone,
    ...(withDay ? { weekday: "long", day: "numeric", month: "long" } : {}),
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);
}

/** A day (YYYY-MM-DD) as a short label, such as "Mon 14 Dec". */
export function formatDay(day: string, locale: string): { weekday: string; date: string } {
  const [y, m, d] = day.split("-").map(Number);
  const at = new Date(Date.UTC(y, m - 1, d, 12));
  return {
    weekday: new Intl.DateTimeFormat(locale, { timeZone: "UTC", weekday: "short" }).format(at),
    date: new Intl.DateTimeFormat(locale, { timeZone: "UTC", day: "numeric", month: "short" }).format(at),
  };
}
