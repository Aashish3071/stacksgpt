import type { Metadata } from "next";
import SitesStart from "@/components/builder/SitesStart";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free website from your Google Business Profile",
  description:
    "Paste your Google Maps link and get a ready-made website for your clinic, practice or studio in about a minute. Built for dentists, therapists and interior designers.",
  alternates: { canonical: siteUrl("/sites") },
  openGraph: {
    title: "Your Google profile, turned into a website in a minute",
    description:
      "Agencies charge ₹30,000 to ₹50,000. Paste your Google Maps link and get your website free with StacksGPT Sites.",
    url: siteUrl("/sites"),
  },
};

const STEPS = [
  { title: "Paste your link", body: "Copy your business from Google Maps. We read your name, timings, photos and location." },
  { title: "Get your website", body: "A design made for your kind of business, with wording written for you to check." },
  { title: "Make it yours", body: "Change words, photos and colours, then publish. No designer, no developer." },
];

const TYPES = [
  { name: "Dentists", body: "Treatments, timings, clinic photos and a one-tap call button for patients." },
  { name: "Therapists", body: "A calm, private page with a confidential enquiry form and first-session FAQs." },
  { name: "Interior designers", body: "Your portfolio up front, services and a consultation request form." },
];

export default function SitesPage() {
  return (
    <div className="bg-paper">
      <section className="mx-auto max-w-3xl px-5 pb-12 pt-14 sm:pt-20">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.14em] text-accent">StacksGPT Sites</p>
        <h1 className="font-serif text-[2.4rem] font-semibold leading-[1.08] text-ink sm:text-[3.2rem]">
          Your Google profile, turned into a website in a minute.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Agencies charge ₹30,000 to ₹50,000 for a basic business website. Paste your Google Maps link and we build
          yours from the details you already keep up to date on Google. Free to try.
        </p>
        <div className="mt-8">
          <SitesStart />
        </div>
      </section>

      <section className="border-t border-rule bg-surface">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-14 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title}>
              <p className="font-serif text-3xl text-accent">{i + 1}</p>
              <h2 className="mt-2 text-lg font-semibold text-ink">{s.title}</h2>
              <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-14">
        <h2 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">Made for</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {TYPES.map((t) => (
            <div key={t.name} className="rounded-lg border border-rule bg-surface p-6">
              <h3 className="font-semibold text-ink">{t.name}</h3>
              <p className="mt-2 leading-relaxed text-muted">{t.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted">
          We only use what is on your Google profile and what you tell us. We never invent qualifications, prices or
          reviews: where something is missing, your site shows a highlighted gap for you to fill in. Business details,
          photos and reviews come from Google.
        </p>
      </section>
    </div>
  );
}
