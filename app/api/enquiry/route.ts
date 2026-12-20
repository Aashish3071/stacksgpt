import { logInfo } from "@/lib/posthog-logs";
import { captureServer } from "@/lib/posthog-server";
import { slugProblem } from "@/lib/sites/address";
import { addEnquiry, alertEmail, EnquirySchema, HOURLY_ENQUIRY_LIMIT, recentEnquiries, sendEnquiryEmail } from "@/lib/sites/enquiries";
import { loadPublished } from "@/lib/sites/published";
import { hashIp } from "@/lib/sites/reports";
import { alertError } from "@/lib/monitoring/alert";

export const dynamic = "force-dynamic";

/**
 * The enquiry form on a published site posts here (a plain HTML form, no
 * scripts), then the visitor is sent back to the page with a thank-you.
 * A hidden "website" field catches bots; one sender may send a few an hour.
 */
export async function POST(req: Request) {
  // Back to the page the form was on (same host only), with a thank-you.
  let page = "/";
  try {
    const ref = new URL(req.headers.get("referer") ?? "");
    if (ref.host === req.headers.get("host") && /^\/[\w./-]*$/.test(ref.pathname)) page = ref.pathname;
  } catch {
    // No referrer: the site's home page.
  }
  const back = (state: "sent" | "error") => new Response(null, { status: 303, headers: { location: `${page}?enquiry=${state}#enquiry` } });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return back("error");
  }
  const field = (name: string) => (typeof form.get(name) === "string" ? String(form.get(name)) : "");
  const slug = field("s").toLowerCase();
  // Bots fill in every field; people never see this one.
  if (field("website")) return back("sent");
  if (slugProblem(slug)) return back("error");
  const parsed = EnquirySchema.safeParse({ name: field("name"), contact: field("contact"), message: field("message") });
  if (!parsed.success) return back("error");

  const data = await loadPublished(slug);
  if (!data) return back("error");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = hashIp(ip);
  if ((await recentEnquiries(data.site.id, ipHash)) >= HOURLY_ENQUIRY_LIMIT) return back("sent");

  await addEnquiry(data.site.id, parsed.data, ipHash);
  await captureServer("enquiry_received", null, { site_id: data.site.id });
  logInfo("Enquiry received on a published site", { site_id: data.site.id, route: "/api/enquiry" });
  const to = await alertEmail(data.site.id);
  if (to) await sendEnquiryEmail(to, data.place?.name ?? slug, data.site.id, parsed.data).catch(async (e) => {
      console.error("Enquiry email failed:", e);
      await alertError("owner-emails", e, `Enquiry email to the owner of site ${data.site.id}`);
    });
  return back("sent");
}
