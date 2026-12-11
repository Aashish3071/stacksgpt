import { z } from "zod";
import { addEnquiry, alertEmail, HOURLY_ENQUIRY_LIMIT, recentEnquiries, sendBookingConfirmation, sendEnquiryEmail } from "@/lib/sites/enquiries";
import { fill, siteLanguage } from "@/lib/sites/languages";
import { capturePersonless } from "@/lib/posthog-server";
import { logEvent } from "@/lib/posthog-logs";
import { loadPublished } from "@/lib/sites/published";
import { hashIp } from "@/lib/sites/reports";
import { bookable, formatWhen, freeTimes, zonedTime } from "@/lib/tools/booking";
import { TOOLS_TEXT } from "@/lib/tools/site-text";
import { busyBetween, createBooking, getBookingSetup, linkBookingLead } from "@/lib/tools/store";

export const dynamic = "force-dynamic";

const BookingForm = z.object({
  s: z.string().trim().toLowerCase().min(1).max(253),
  service: z.string().max(20),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d\d:\d\d$/),
  name: z.string().trim().min(1).max(80),
  contact: z.string().trim().min(3).max(120),
  note: z.string().trim().max(1000),
});

/**
 * The booking page's form posts here (a plain HTML form, no scripts). The
 * time is checked again against the owner's hours and the bookings already
 * made, then the booking is saved, a customer record is added to the
 * owner's enquiries, and the owner is emailed (Starter and Pro have alerts).
 * The visitor goes back to the booking page with a confirmation or a reason.
 */
export async function POST(req: Request) {
  let page = "/book";
  try {
    const ref = new URL(req.headers.get("referer") ?? "");
    if (ref.host === req.headers.get("host") && /^\/[\w./-]*\/book$|^\/book$/.test(ref.pathname)) page = ref.pathname;
  } catch {
    // No referrer: the booking page on the site's own address.
  }
  const back = (params: Record<string, string>) => new Response(null, { status: 303, headers: { location: `${page}?${new URLSearchParams(params)}` } });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return back({ error: "1" });
  }
  const field = (name: string) => (typeof form.get(name) === "string" ? String(form.get(name)) : "");
  const parsed = BookingForm.safeParse({ s: field("s"), service: field("service"), day: field("day"), time: field("time"), name: field("name"), contact: field("contact"), note: field("note") });
  if (!parsed.success) return back({ service: field("service").slice(0, 20), error: "1" });
  const input = parsed.data;
  const pick = { service: input.service, day: input.day };
  // Bots fill in every field; people never see this one.
  if (field("website")) return back({ ...pick, time: input.time, booked: "1" });

  const data = await loadPublished(input.s);
  if (!data || !data.site.plan.bookings) return back({ error: "1" });
  const setup = await getBookingSetup(data.site.id);
  const service = setup?.services.find((s) => s.id === input.service);
  if (!bookable(setup) || !service) return back({ error: "1" });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = hashIp(ip);
  if ((await recentEnquiries(data.site.id, ipHash)) >= HOURLY_ENQUIRY_LIMIT) return back({ ...pick, error: "1" });

  const startsAt = zonedTime(input.day, input.time, setup.timeZone);
  const endsAt = new Date(startsAt.getTime() + service.minutes * 60000);
  const dayStart = zonedTime(input.day, "00:00", setup.timeZone);
  const busy = await busyBetween(data.site.id, dayStart, new Date(dayStart.getTime() + 36 * 3600_000));
  if (!freeTimes(setup, service, input.day, busy).includes(input.time)) return back({ ...pick, error: "taken" });

  const made = await createBooking(data.site.id, { service: service.name, startsAt, endsAt, name: input.name, contact: input.contact, note: input.note, ipHash });
  if (!made.ok) return back({ ...pick, error: "taken" });
  await capturePersonless("booking_created", { site_id: data.site.id, plan: data.site.plan.id, duration_minutes: service.minutes });
  logEvent("Booking created", { route: "/api/booking", site_id: data.site.id, plan: data.site.plan.id, duration_minutes: service.minutes });

  // Every booking is also a customer record in the owner's enquiries.
  const when = formatWhen(startsAt, setup.timeZone, siteLanguage(data.site.published.content));
  const lead = { name: input.name, contact: input.contact, message: [`Booking: ${service.name}, ${when}`, input.note].filter(Boolean).join("\n") };
  try {
    const leadId = await addEnquiry(data.site.id, lead, ipHash, "booking");
    await linkBookingLead(made.id, leadId);
  } catch (error) {
    console.error("Booking lead failed:", error);
  }
  const to = await alertEmail(data.site.id);
  if (to) await sendEnquiryEmail(to, data.place?.name ?? data.site.slug, data.site.id, lead, "booking").catch((e) => console.error("Booking email failed:", e));
  // The customer gets a confirmation when they left an email address.
  const lang = siteLanguage(data.site.published.content);
  const t = TOOLS_TEXT[lang];
  await sendBookingConfirmation(input.contact, data.place?.name ?? data.site.slug, fill(t.booked, { service: service.name, when }), t.bookedNote, data.place?.phone, lang);
  return back({ ...pick, time: input.time, booked: "1" });
}
