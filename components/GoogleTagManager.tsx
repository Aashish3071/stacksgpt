/**
 * Google Tag Manager for StacksGPT's own pages, placed the way Google's install
 * instructions ask: the script as high in <head> as possible, and the
 * <noscript> frame right after the opening <body> tag. Every other tag
 * (analytics, ads) is managed inside the GTM container, not in this code.
 * Override the container with NEXT_PUBLIC_GTM_ID.
 */
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "GTM-T9X6VDM7";

const valid = () => /^GTM-[A-Z0-9]+$/.test(GTM_ID);

/** Goes first inside <head>. */
export function GoogleTagManagerHead() {
  if (!valid()) return null;
  return (
    <script
      id="gtm"
      dangerouslySetInnerHTML={{
        __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`,
      }}
    />
  );
}

/** Goes first inside <body>. */
export function GoogleTagManagerBody() {
  if (!valid()) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}
