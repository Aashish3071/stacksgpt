import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/marketing/Shell";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/app/site";
import "../resources.css";
import "./quickstart.css";
import { BuilderLink } from "@/components/marketing/BuilderLink";

const title = "Quickstart: Build a Website from Google | StacksGPT";
const description = "Follow this step-by-step StacksGPT guide to find your Google Business Profile, build and edit your website, preview it on mobile, and publish it.";
const image = (name: string) => siteUrl(`/resources/quickstart/${name}.svg`);

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteUrl("/resources/quickstart") },
  openGraph: {
    type: "article",
    siteName: "StacksGPT",
    title,
    description,
    url: siteUrl("/resources/quickstart"),
    images: [{ url: image("edit-your-page"), width: 1200, height: 680, alt: "Illustrative StacksGPT website editor" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [image("edit-your-page")] },
};

const steps = [
  { id: "find-your-listing", title: "Find your business on Google", img: "find-listing", alt: "Illustrative listing search screen with a Google Maps link field", caption: "Example of the listing search step." },
  { id: "confirm-details", title: "Confirm your business details", img: "confirm-details", alt: "Illustrative confirmation screen with business type and website language choices", caption: "Example of the business type and language choices." },
  { id: "edit-your-page", title: "Review and edit your website", img: "edit-your-page", alt: "Illustrative split-screen editor with a chat panel and website preview", caption: "Illustrative editor view showing a change request beside the website preview." },
  { id: "publish", title: "Choose an address and publish", img: "publish-site", alt: "Illustrative publish panel with a website address and publish button", caption: "Example of the address and publish step." },
];

const faq = [
  { q: "Do I need a Google Maps link?", a: "No. You can paste the link to your Google Maps listing or search for your business by name and area. If several matches appear, choose the correct one." },
  { q: "Does my website go live as soon as it is generated?", a: "No. Review and edit the generated page first. It stays unpublished until you choose an available website address and select Publish." },
  { q: "Will editing my website change my Google Business Profile?", a: "No. StacksGPT creates a separate website. Changes you make in the editor do not post to or change your Google listing." },
  { q: "Can I change the website after publishing?", a: "Yes. Return to your website in StacksGPT, make your edits, review the preview and publish the update when it is ready." },
  { q: "What if a detail from Google is wrong or missing?", a: "Check the information in the editor and make a correction where it can be edited. If you want the Google listing itself corrected, update that separately in your Google Business Profile." },
];

export default async function QuickstartPage() {
  const locale = await getLocale();
  const howTo = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "Build a website from your Google Business Profile with StacksGPT",
    description,
    image: steps.map((s) => image(s.img)),
    tool: [{ "@type": "HowToTool", name: "StacksGPT" }, { "@type": "HowToTool", name: "Your Google Business Profile" }],
    step: [
      { "@type": "HowToStep", name: "Sign in to StacksGPT", text: "Sign in or create an account, then choose Get started to create a website.", url: siteUrl("/resources/quickstart#start"), position: 1 },
      { "@type": "HowToStep", name: "Find your Google listing", text: "Paste the Google Maps share link for your business or search by business name and area. Select the correct listing if more than one is shown.", image: image("find-listing"), url: siteUrl("/resources/quickstart#find-your-listing"), position: 2 },
      { "@type": "HowToStep", name: "Confirm the business type and website language", text: "Check that the listing is yours, choose the closest business type and select the language for your website.", image: image("confirm-details"), url: siteUrl("/resources/quickstart#confirm-details"), position: 3 },
      { "@type": "HowToStep", name: "Add business details and review the page", text: "Answer optional questions about your services, booking, team and preferred tone. Review the generated website, request edits and check the desktop and phone previews.", image: image("edit-your-page"), url: siteUrl("/resources/quickstart#edit-your-page"), position: 4 },
      { "@type": "HowToStep", name: "Choose a website address and publish", text: "Open Publish, choose an available address and publish when you are ready. You can update the site later.", image: image("publish-site"), url: siteUrl("/resources/quickstart#publish"), position: 5 },
    ],
  };
  const breadcrumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Resources", item: siteUrl("/resources") },
      { "@type": "ListItem", position: 3, name: "Quickstart guide", item: siteUrl("/resources/quickstart") },
    ],
  };
  const faqSchema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  const structuredData = [howTo, breadcrumbs, faqSchema].map((data) => JSON.stringify(data).replace(/</g, "\\u003c"));

  return (
    <div className="builder-landing resources-page quickstart-page" lang={locale}>
      <MarketingHeader locale={locale} />
      <main lang="en">
        {structuredData.map((json, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />)}
        <section className="hero resources-hero qs-hero">
          <div className="wrap hero-head">
            <nav className="qs-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/resources">Resources</Link><span>/</span><span aria-current="page">Quickstart guide</span></nav>
            <p className="kicker">QUICKSTART GUIDE · ABOUT 8 MINUTES</p>
            <h1>Build your website from your Google listing.</h1>
            <p className="lead">Go from a Google Maps listing to a website you can review, make your own and publish when you’re ready.</p>
            <BuilderLink className="resources-primary" href="/studio/new">Start building <span aria-hidden="true">↗</span></BuilderLink>
          </div>
        </section>

        <div className="wrap qs-layout">
          <aside className="qs-toc" aria-label="On this page">
            <p>ON THIS PAGE</p>
            <a href="#before-you-start">Before you start</a>
            <a href="#start">1. Start a website</a>
            <a href="#find-your-listing">2. Find your listing</a>
            <a href="#confirm-details">3. Confirm the details</a>
            <a href="#add-your-details">4. Share business details</a>
            <a href="#edit-your-page">5. Review and edit</a>
            <a href="#publish">6. Preview and publish</a>
            <a href="#after-publishing">After you publish</a>
            <a href="#common-questions">Common questions</a>
          </aside>

          <article className="qs-article">
            <p className="qs-intro">This guide walks through the current StacksGPT website setup. You’ll need access to the Google listing for your business and a few minutes to check the website before it goes live.</p>
            <section id="before-you-start" className="qs-section">
              <h2>Before you start</h2>
              <p>Have these ready:</p>
              <ul>
                <li>The Google Maps link to your business, or its name and area.</li>
                <li>A StacksGPT account. You can sign in or create one during setup.</li>
                <li>Accurate details about your services and how customers should contact or book with you.</li>
              </ul>
              <p>If you do not have a Google listing yet, see our <Link href="/no-listing">guide for businesses without a Google listing</Link>.</p>
            </section>

            <section id="start" className="qs-section">
              <h2>1. Start a website</h2>
              <p>Choose <b>Get started</b> on StacksGPT. Sign in or create an account if asked. Once you are signed in, open the website creation page to begin.</p>
              <p>You can also go straight to <BuilderLink href="/studio/new">Create a website</BuilderLink>. The builder needs an account so you can return to edit and manage your site.</p>
            </section>

            <section id="find-your-listing" className="qs-section">
              <h2>2. Find your business on Google</h2>
              <p>Paste your Google Maps listing link and select <b>Find my business</b>. To copy the link in Google Maps, open your business listing, choose <b>Share</b>, then <b>Copy link</b>. You can also type the business name and area.</p>
              <figure className="qs-figure"><Image src={image("find-listing")} alt={steps[0].alt} width={1200} height={680} sizes="(max-width: 760px) 100vw, 760px" /><figcaption>{steps[0].caption} The image is an illustrative guide visual; the live screen may look different.</figcaption></figure>
              <p>If several businesses match, compare the name and address, then choose the listing that belongs to you. If nothing matches, try adding the town or area to the business name.</p>
            </section>

            <section id="confirm-details" className="qs-section">
              <h2>3. Confirm the business type and website language</h2>
              <p>Check that the Google listing shown is yours. Choose the closest business type, then choose the language you want the website to use. The language setting affects the website’s writing, buttons and Google details shown on the page.</p>
              <figure className="qs-figure"><Image src={image("confirm-details")} alt={steps[1].alt} width={1200} height={680} sizes="(max-width: 760px) 100vw, 760px" /><figcaption>{steps[1].caption} The screen shown is illustrative.</figcaption></figure>
              <p>When the details look right, choose <b>Create my website</b>. StacksGPT uses the listing as a starting point for a page you can review before publishing.</p>
            </section>

            <section id="add-your-details" className="qs-section">
              <h2>4. Add the business details you want customers to know</h2>
              <p>On first opening the editor, you may see questions about your services, years in business, booking, team, what makes the business different, writing tone and existing website. Answer only what you know and want included. You can skip the questions and come back to business details later.</p>
              <div className="qs-callout"><b>Keep it accurate.</b> Use facts you can stand behind. If a question does not apply, leave it blank. Review generated claims and correct anything that does not match your business before publishing.</div>
            </section>

            <section id="edit-your-page" className="qs-section">
              <h2>5. Review and edit the website</h2>
              <p>The editor shows your website preview alongside the controls for changing it. Read the copy carefully and check practical details such as your phone number, address, opening hours, services, images and contact actions.</p>
              <p>To request a change, describe one clear edit in the chat, for example:</p>
              <ul className="qs-examples"><li>“Move teeth cleaning above whitening in the services list.”</li><li>“Shorten the introduction and keep the tone calm.”</li><li>“Make the contact button easier to spot.”</li></ul>
              <p>You can also edit text directly in the page, or select an area in the preview and leave a comment about it. Check the result in both desktop and phone views. Text edits save as you go; wait for the saved status before leaving.</p>
              <figure className="qs-figure"><Image src={image("edit-your-page")} alt={steps[2].alt} width={1200} height={680} sizes="(max-width: 760px) 100vw, 760px" /><figcaption>{steps[2].caption} The illustration shows the chat and preview layout.</figcaption></figure>
            </section>

            <section id="publish" className="qs-section">
              <h2>6. Preview, choose an address and publish</h2>
              <p>Use <b>Preview</b> to check the complete page. Make sure the contact details and wording are correct, the layout works on a phone, and any call, directions or enquiry actions make sense for your business.</p>
              <p>When you are ready, choose <b>Publish</b>, enter an available website address and publish the site. The page is not public before you take this step. After publishing, copy the link and share it with customers. On Pro, and on Starter paid yearly, you can also connect a domain you own, such as www.yourbusiness.com: open <b>Your own domain</b> for that website, enter the domain, and add the records shown at your domain provider. In India you can also buy a domain there, and we connect it for you.</p>
              <figure className="qs-figure"><Image src={image("publish-site")} alt={steps[3].alt} width={1200} height={680} sizes="(max-width: 760px) 100vw, 760px" /><figcaption>{steps[3].caption} Address availability is checked in the live builder.</figcaption></figure>
            </section>

            <section id="after-publishing" className="qs-section">
              <h2>After you publish</h2>
              <p>Your published page is separate from your Google Business Profile. Share the website link wherever customers look for your business. To make a later change, open the site in StacksGPT, edit and review it, then publish the update.</p>
              <p>If information needs to change on Google itself, update the listing in Google Business Profile as well. Editing your StacksGPT website does not edit the Google listing.</p>
              <div className="qs-end-cta"><div><span>Ready to begin?</span><h3>Start with your Google listing.</h3></div><BuilderLink href="/studio/new">Get started <span aria-hidden="true">→</span></BuilderLink></div>
            </section>

            <section id="common-questions" className="qs-section qs-faq">
              <h2>Common questions</h2>
              {faq.map(({ q, a }) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </section>
            <nav className="qs-related" aria-label="Related resources"><Link href="/resources">← All resources</Link><Link href="/pricing">Plans and features →</Link></nav>
          </article>
        </div>
      </main>
      <MarketingFooter locale={locale} />
    </div>
  );
}
