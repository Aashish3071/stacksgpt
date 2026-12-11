import { describe, expect, it } from "vitest";
import { BookingSetupSchema, bookable, defaultSetup, freeDays, freeTimes, openDays, weekdayOf, zonedDay, zonedTime, type BookingSetup } from "@/lib/tools/booking";
import { TOOLS_TEXT } from "@/lib/tools/site-text";
import { LANGUAGE_IDS } from "@/lib/sites/languages";

const setup = (over: Partial<BookingSetup> = {}): BookingSetup => ({ ...defaultSetup("Europe/London", "Check-up"), enabled: true, noticeHours: 0, ...over });
const service = { id: "s1", name: "Check-up", minutes: 60 };
// Monday 14 December 2026, 08:00 in London (UTC in winter).
const now = new Date("2026-12-14T08:00:00Z");

describe("booking times", () => {
  it("reads days Monday first", () => {
    expect(weekdayOf("2026-12-14")).toBe(0);
    expect(weekdayOf("2026-12-20")).toBe(6);
  });

  it("converts local times in the business's zone", () => {
    expect(zonedTime("2026-12-14", "09:00", "Europe/London").toISOString()).toBe("2026-12-14T09:00:00.000Z");
    expect(zonedTime("2026-07-14", "09:00", "Europe/London").toISOString()).toBe("2026-07-14T08:00:00.000Z");
    expect(zonedTime("2026-12-14", "09:00", "Asia/Kolkata").toISOString()).toBe("2026-12-14T03:30:00.000Z");
    expect(zonedDay(new Date("2026-12-14T20:00:00Z"), "Asia/Dubai")).toBe("2026-12-15");
  });

  it("offers start times inside the hours, ending by closing time", () => {
    const times = freeTimes(setup(), service, "2026-12-14", [], now);
    expect(times[0]).toBe("09:00");
    expect(times.at(-1)).toBe("16:00");
    expect(times).toHaveLength(15);
  });

  it("skips booked times and the notice period", () => {
    const busy = [{ startsAt: new Date("2026-12-14T10:00:00Z"), endsAt: new Date("2026-12-14T11:00:00Z") }];
    const times = freeTimes(setup({ noticeHours: 2 }), service, "2026-12-14", busy, now);
    expect(times[0]).toBe("11:00");
    expect(times).not.toContain("10:30");
  });

  it("has nothing on closed days or outside the window", () => {
    expect(freeTimes(setup(), service, "2026-12-19", [], now)).toEqual([]);
    expect(freeTimes(setup({ daysAhead: 2 }), service, "2026-12-17", [], now)).toEqual([]);
    expect(freeTimes(setup(), service, "2026-12-13", [], now)).toEqual([]);
    expect(freeTimes(setup(), service, "not-a-day", [], now)).toEqual([]);
  });

  it("lists open days and the days with free times", () => {
    expect(openDays(setup({ daysAhead: 6 }), now)).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
    const full = [{ startsAt: new Date("2026-12-14T09:00:00Z"), endsAt: new Date("2026-12-14T17:00:00Z") }];
    expect(freeDays(setup({ daysAhead: 6 }), service, full, now)[0]).toBe("2026-12-15");
  });

  it("is bookable only when on, with a service and hours", () => {
    expect(bookable(setup())).toBe(true);
    expect(bookable(setup({ enabled: false }))).toBe(false);
    expect(bookable(setup({ services: [] }))).toBe(false);
    expect(bookable(setup({ hours: [[], [], [], [], [], [], []] }))).toBe(false);
    expect(bookable(null)).toBe(false);
  });

  it("validates the owner's setup", () => {
    expect(BookingSetupSchema.safeParse(setup()).success).toBe(true);
    expect(BookingSetupSchema.safeParse(setup({ timeZone: "Mars/Base" })).success).toBe(false);
    expect(BookingSetupSchema.safeParse({ ...setup(), hours: [[{ from: "17:00", to: "09:00" }], [], [], [], [], [], []] }).success).toBe(false);
  });
});

describe("booking page text", () => {
  it("exists in every website language", () => {
    const keys = Object.keys(TOOLS_TEXT.en).sort();
    for (const lang of LANGUAGE_IDS) expect(Object.keys(TOOLS_TEXT[lang]).sort()).toEqual(keys);
  });
});

describe("booking confirmation email", () => {
  it("has the confirmation words in every website language", () => {
    for (const id of LANGUAGE_IDS) {
      expect(TOOLS_TEXT[id].booked).toContain("{when}");
      expect(TOOLS_TEXT[id].bookedNote.length).toBeGreaterThan(5);
    }
  });
});
