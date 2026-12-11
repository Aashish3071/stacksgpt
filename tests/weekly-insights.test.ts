import { describe, expect, it } from "vitest";
import { change, hasActivity, splitWeeks, weeklyEmail, type Week } from "@/lib/insights/weekly";
import type { Day } from "@/lib/sites/stats";

const day = (i: number, views: number): Day => ({ day: `2026-12-${String(i + 1).padStart(2, "0")}`, views, calls: 0, directions: 0, whatsapp: 0, emails: 0, dirViews: 0 });
const zero: Week = { views: 0, calls: 0, directions: 0, whatsapp: 0, emails: 0, dirViews: 0, enquiries: 0, bookings: 0 };

describe("weekly insights", () => {
  it("splits 15 days into last week and the week before, leaving today out", () => {
    const days = Array.from({ length: 15 }, (_, i) => day(i, i < 7 ? 1 : i < 14 ? 2 : 100));
    const { current, previous } = splitWeeks(days);
    expect(current.views).toBe(14);
    expect(previous.views).toBe(7);
  });

  it("computes the change, and nothing without a base", () => {
    expect(change(15, 10)).toBe(50);
    expect(change(5, 10)).toBe(-50);
    expect(change(5, 0)).toBeNull();
  });

  it("skips quiet sites", () => {
    expect(hasActivity(zero)).toBe(false);
    expect(hasActivity({ ...zero, bookings: 1 })).toBe(true);
  });

  it("writes the email with escaped names and the numbers", () => {
    const mail = weeklyEmail("Smile <Park>", { current: { ...zero, views: 30, enquiries: 2 }, previous: { ...zero, views: 20 } }, { studio: "https://x/e", stats: "https://x/s" });
    expect(mail.subject).toContain("30 visits");
    expect(mail.html).toContain("Smile &lt;Park&gt;");
    expect(mail.text).toContain("+50%");
  });
});
