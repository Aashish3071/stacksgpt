/**
 * The section kit's stylesheet: a complete, hand-made design system that
 * every AI-coded page built on the kit sits on. The AI chooses the theme
 * (the custom properties at the top), the sections and the words; the
 * craft (spacing, type scale, responsive grids, hover states, motion) is
 * fixed here, so every site starts from a professional baseline whichever
 * model writes it. Prepended to the page's own CSS when it is shown, so
 * improving the kit improves every site.
 */
export const KIT_CSS = String.raw`
:root{
  --k-bg:#fbf8f4;--k-surface:#ffffff;--k-tint:#f3ede5;--k-ink:#1d1a17;--k-muted:#6b635b;--k-line:rgba(29,26,23,.12);
  --k-brand:#24443a;--k-brand-ink:#ffffff;--k-accent:#c0703f;
  --k-dark:#18221e;--k-dark-ink:#f4efe8;
  --k-display:"Fraunces",Georgia,serif;--k-body:"Inter",system-ui,sans-serif;
  --k-display-weight:400;--k-display-case:none;--k-display-track:-.025em;
  --k-radius:14px;--k-radius-sm:8px;--k-btn-radius:999px;
  --k-max:1240px;--k-gutter:clamp(20px,4vw,48px);--k-space:clamp(72px,10vw,136px);
  --k-shadow:0 1px 2px rgba(20,16,12,.04),0 12px 32px -14px rgba(20,16,12,.18);
}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--k-bg);color:var(--k-ink);font:400 17px/1.65 var(--k-body);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
h1,h2,h3,h4,p,figure,blockquote,ul,ol,dl{margin:0}
a{color:inherit}
img{max-width:100%;display:block}
::selection{background:var(--k-accent);color:#fff}
:focus-visible{outline:2px solid var(--k-accent);outline-offset:3px}

.k-wrap{width:100%;max-width:var(--k-max);margin-inline:auto;padding-inline:var(--k-gutter)}
.k-section{padding-block:var(--k-space)}
.k-section + .k-section{padding-top:0}
.k-section.is-tint,.k-section.is-dark,.k-section.is-brand{padding-top:var(--k-space)}
.is-tint{background:var(--k-tint)}
.is-dark{background:var(--k-dark);color:var(--k-dark-ink);--k-muted:color-mix(in srgb,var(--k-dark-ink) 68%,transparent);--k-line:color-mix(in srgb,var(--k-dark-ink) 16%,transparent);--k-surface:color-mix(in srgb,var(--k-dark-ink) 6%,var(--k-dark))}
.is-brand{background:var(--k-brand);color:var(--k-brand-ink);--k-muted:color-mix(in srgb,var(--k-brand-ink) 75%,transparent);--k-line:color-mix(in srgb,var(--k-brand-ink) 20%,transparent)}

/* Type */
.k-eyebrow{display:inline-flex;align-items:center;gap:10px;font:600 12px/1.2 var(--k-body);letter-spacing:.16em;text-transform:uppercase;color:var(--k-accent);margin-bottom:18px}
.k-eyebrow::before{content:"";width:24px;height:1px;background:currentColor}
.is-dark .k-eyebrow,.is-brand .k-eyebrow{color:inherit;opacity:.8}
.k-display,.k-h1,.k-h2,.k-h3{font-family:var(--k-display);font-weight:var(--k-display-weight);text-transform:var(--k-display-case);letter-spacing:var(--k-display-track);text-wrap:balance}
.k-h1{font-size:clamp(44px,6.6vw,92px);line-height:1}
.k-h2{font-size:clamp(34px,4.4vw,58px);line-height:1.06}
.k-h3{font-size:clamp(22px,2vw,27px);line-height:1.2;letter-spacing:-.01em}
.k-h1 em,.k-h2 em,.k-h3 em{font-style:italic;color:var(--k-accent)}
.is-dark .k-h1 em,.is-dark .k-h2 em,.is-brand .k-h2 em{color:inherit;opacity:.85}
.k-lead{font-size:clamp(18px,1.6vw,21px);line-height:1.6;color:var(--k-muted);max-width:56ch}
.k-text{color:var(--k-muted);max-width:62ch}
.k-text p+p{margin-top:1em}
.k-head{display:grid;gap:18px;margin-bottom:clamp(40px,5vw,64px);max-width:760px}
.k-head.is-center{margin-inline:auto;text-align:center;justify-items:center}
.k-head.is-split{max-width:none;grid-template-columns:1fr 1fr;align-items:end;gap:32px 64px}

/* Buttons and links */
.k-actions{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.k-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:50px;padding:0 26px;border-radius:var(--k-btn-radius);font:600 15px/1 var(--k-body);text-decoration:none;border:1px solid transparent;transition:transform .2s ease,background .2s ease,color .2s ease,border-color .2s ease;white-space:nowrap}
.k-btn:hover{transform:translateY(-1px)}
.k-btn-primary{background:var(--k-brand);color:var(--k-brand-ink)}
.k-btn-primary:hover{background:color-mix(in srgb,var(--k-brand) 86%,#000)}
.k-btn-accent{background:var(--k-accent);color:#fff}
.k-btn-ghost{border-color:currentColor;color:inherit;background:transparent}
.k-btn-ghost:hover{background:color-mix(in srgb,currentColor 8%,transparent)}
.k-btn-light{background:#fff;color:var(--k-ink)}
.k-link{display:inline-flex;align-items:center;gap:8px;font-weight:600;text-decoration:none;border-bottom:1px solid var(--k-line);padding-bottom:3px;transition:gap .2s ease,border-color .2s ease}
.k-link:hover{gap:12px;border-color:currentColor}
.k-link::after{content:"→"}
.k-icon{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}

/* Header */
.k-topbar{background:var(--k-dark);color:var(--k-dark-ink);font-size:13.5px}
.k-topbar .k-wrap{display:flex;justify-content:space-between;align-items:center;gap:16px;min-height:40px;flex-wrap:wrap}
.k-topbar a{text-decoration:none;display:inline-flex;align-items:center;gap:6px}
.k-topbar .k-icon{width:15px;height:15px}
.k-topbar-items{display:flex;gap:22px;flex-wrap:wrap}
.k-header{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--k-bg) 90%,transparent);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--k-line)}
.k-header .k-wrap{display:flex;align-items:center;gap:28px;min-height:76px}
.k-brand{display:inline-flex;align-items:center;gap:12px;text-decoration:none;font:600 21px/1.1 var(--k-display);letter-spacing:-.01em;margin-right:auto}
.k-logo{display:block;height:44px;width:auto;max-width:180px;object-fit:contain}
.k-mark{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--k-brand);color:var(--k-brand-ink);font:600 17px/1 var(--k-display)}
.k-nav{display:flex;gap:30px}
.k-nav a{text-decoration:none;font-size:15px;font-weight:500;color:var(--k-muted);padding:6px 0;border-bottom:1.5px solid transparent;transition:color .2s ease,border-color .2s ease}
.k-nav a:hover,.k-nav a[aria-current="page"]{color:var(--k-ink);border-color:var(--k-accent)}
.k-header .k-btn{min-height:44px;padding:0 20px;font-size:14px}
.k-menu{display:none;position:relative}
.k-menu summary{list-style:none;cursor:pointer;display:grid;place-items:center;width:44px;height:44px;border:1px solid var(--k-line);border-radius:50%}
.k-menu summary::-webkit-details-marker{display:none}
.k-menu summary span,.k-menu summary span::before,.k-menu summary span::after{display:block;width:18px;height:1.5px;background:currentColor;position:relative;content:""}
.k-menu summary span::before{position:absolute;top:-6px}.k-menu summary span::after{position:absolute;top:6px}
.k-menu nav{position:absolute;right:0;top:54px;display:grid;min-width:220px;padding:10px;background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius);box-shadow:var(--k-shadow)}
.k-menu nav a{padding:12px 14px;text-decoration:none;border-radius:var(--k-radius-sm);font-weight:500}
.k-menu nav a[aria-current="page"],.k-menu nav a:hover{background:var(--k-tint)}

/* Heroes */
.k-hero{position:relative}
.k-hero-split .k-wrap{display:grid;grid-template-columns:1.05fr .95fr;gap:clamp(32px,5vw,80px);align-items:center;padding-block:clamp(48px,7vw,96px)}
.k-hero-copy{display:grid;gap:26px;justify-items:start}
.k-hero-media{position:relative}
.k-hero-media .k-img{aspect-ratio:4/5;width:100%;border-radius:var(--k-radius)}
.k-hero-badge{position:absolute;left:-28px;bottom:36px;display:grid;gap:2px;padding:18px 22px;background:var(--k-surface);color:var(--k-ink);border-radius:var(--k-radius);box-shadow:var(--k-shadow);min-width:180px}
.k-hero-badge strong{font:500 30px/1 var(--k-display)}
.k-hero-badge span{font-size:13px;color:var(--k-muted)}
.k-hero-photo{min-height:min(88vh,860px);display:grid;align-items:end;color:#fff;isolation:isolate;overflow:hidden}
.k-hero-photo > .k-img,.k-hero-photo > .k-hero-bg{position:absolute;inset:0;width:100%;height:100%;z-index:-2}
.k-hero-bg{background:radial-gradient(120% 90% at 80% 10%,color-mix(in srgb,var(--k-accent) 40%,var(--k-brand)),var(--k-brand) 60%,var(--k-dark))}
.k-hero-photo::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(0,0,0,.08) 0%,rgba(0,0,0,.18) 40%,rgba(0,0,0,.66) 100%)}
.k-hero-photo .k-wrap{padding-block:clamp(56px,9vw,120px)}
.k-hero-photo .k-hero-copy{max-width:860px}
.k-hero-photo .k-lead{color:rgba(255,255,255,.86)}
.k-hero-photo .k-h1 em{color:inherit}
.k-hero-photo .k-eyebrow{color:#fff}
.k-hero-type .k-wrap{padding-block:clamp(64px,10vw,140px) clamp(40px,5vw,64px)}
.k-hero-type .k-h1{font-size:clamp(52px,9vw,136px);max-width:14ch}
.k-hero-type .k-hero-foot{display:grid;grid-template-columns:1fr auto;gap:32px;align-items:end;margin-top:clamp(32px,5vw,64px);padding-top:28px;border-top:1px solid var(--k-line)}
.k-hero-strip{display:grid;grid-template-columns:2fr 1fr 1fr;gap:14px}
.k-hero-strip .k-img{width:100%;aspect-ratio:16/10;border-radius:var(--k-radius)}
.k-hero-strip .k-img:not(:first-child){aspect-ratio:auto;height:100%}
.k-proof{display:flex;flex-wrap:wrap;gap:10px 22px;align-items:center;font-size:14.5px;color:var(--k-muted)}
.k-hero-photo .k-proof{color:rgba(255,255,255,.85)}
.k-proof > *{display:inline-flex;align-items:center;gap:8px}
.k-stars{color:#e8a33d;letter-spacing:2px}

/* Page heading for inner pages */
.k-page-hero{padding-block:clamp(56px,8vw,112px) clamp(36px,5vw,64px);border-bottom:1px solid var(--k-line)}
.k-page-hero .k-wrap{display:grid;gap:22px}
.k-page-hero .k-h1{font-size:clamp(44px,7vw,104px);max-width:16ch}
.k-crumbs{display:flex;gap:10px;font-size:14px;color:var(--k-muted)}
.k-crumbs a{text-decoration:none}
.k-crumbs a::after{content:"/";margin-left:10px;opacity:.5}

/* Marquee of words */
.k-marquee{overflow:hidden;border-block:1px solid var(--k-line);background:var(--k-surface)}
.k-marquee.is-brand{border:0;background:var(--k-brand);color:var(--k-brand-ink)}
.k-marquee-track{display:flex;gap:44px;width:max-content;padding-block:22px;animation:k-marquee 38s linear infinite}
.k-marquee-track span{display:inline-flex;align-items:center;gap:44px;font:var(--k-display-weight) clamp(20px,2.2vw,30px)/1 var(--k-display);letter-spacing:-.01em;white-space:nowrap}
.k-marquee-track span::after{content:"✦";font-size:.6em;color:var(--k-accent)}
.k-marquee.is-brand .k-marquee-track span::after{color:inherit;opacity:.6}
@keyframes k-marquee{to{transform:translateX(-50%)}}

/* Facts strip (live Google facts only) */
.k-facts{display:grid;grid-template-columns:repeat(4,1fr);border-block:1px solid var(--k-line)}
.k-fact{display:grid;gap:8px;padding:clamp(24px,3vw,40px) clamp(16px,2vw,28px);border-left:1px solid var(--k-line)}
.k-fact:first-child{border-left:0;padding-left:0}
.k-fact strong{font:var(--k-display-weight) clamp(30px,3.4vw,46px)/1 var(--k-display);letter-spacing:-.02em}
.k-fact span{font-size:14px;color:var(--k-muted)}

/* Split: picture and words */
.k-split{display:grid;grid-template-columns:1fr 1fr;gap:clamp(32px,6vw,96px);align-items:center}
.k-split.is-flip > :first-child{order:2}
.k-split-media{position:relative}
.k-split-media .k-img{width:100%;aspect-ratio:5/6;border-radius:var(--k-radius)}
.k-split-media .k-img + .k-img{position:absolute;width:46%;aspect-ratio:1;right:-24px;bottom:-32px;border:8px solid var(--k-bg);border-radius:calc(var(--k-radius) + 4px)}
.k-split-copy{display:grid;gap:24px;justify-items:start}
.k-quote{padding-left:22px;border-left:2px solid var(--k-accent);font:italic var(--k-display-weight) clamp(20px,1.8vw,24px)/1.45 var(--k-display)}
.k-ticks{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:14px 28px}
.k-ticks li{display:flex;gap:12px;align-items:flex-start;font-weight:500}
.k-ticks li::before{content:"";flex:none;width:22px;height:22px;margin-top:2px;border-radius:50%;background:color-mix(in srgb,var(--k-accent) 16%,transparent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 12.5l4 4 8-9'/%3E%3C/svg%3E") center/12px no-repeat}

/* Cards */
.k-grid{display:grid;gap:clamp(16px,2vw,24px)}
.k-grid-2{grid-template-columns:repeat(2,1fr)}
.k-grid-3{grid-template-columns:repeat(3,1fr)}
.k-grid-4{grid-template-columns:repeat(4,1fr)}
.k-card{display:flex;flex-direction:column;gap:14px;background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius);padding:clamp(24px,2.4vw,32px);text-decoration:none;transition:transform .3s ease,box-shadow .3s ease,border-color .3s ease}
a.k-card:hover,.k-card:has(a:hover){transform:translateY(-4px);box-shadow:var(--k-shadow);border-color:transparent}
.k-card.has-img{padding:0;overflow:hidden}
.k-card.has-img .k-img{width:100%;aspect-ratio:4/3;transition:transform .6s ease}
.k-card.has-img:hover .k-img{transform:scale(1.04)}
.k-card.has-img .k-card-body{display:flex;flex-direction:column;gap:12px;padding:24px 26px 28px;flex:1}
.k-card p{color:var(--k-muted)}
.k-card .k-link{margin-top:auto;align-self:flex-start}
.k-card-icon{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:color-mix(in srgb,var(--k-accent) 14%,transparent);color:var(--k-accent)}
.k-card-num{font:var(--k-display-weight) 15px/1 var(--k-display);color:var(--k-accent);letter-spacing:.04em}

/* Numbered rows (services list, steps) */
.k-rows{border-top:1px solid var(--k-line)}
.k-row{display:grid;grid-template-columns:80px 1fr 1.2fr auto;gap:24px 40px;align-items:baseline;padding-block:clamp(26px,3vw,40px);border-bottom:1px solid var(--k-line);text-decoration:none;transition:padding .3s ease,background .3s ease}
.k-row-num{font:var(--k-display-weight) 16px/1 var(--k-display);color:var(--k-accent)}
.k-row p{color:var(--k-muted)}
.k-row .k-arrow{font-size:22px;transition:transform .3s ease}
a.k-row:hover .k-arrow{transform:translateX(6px)}
.k-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(20px,3vw,40px);counter-reset:k-step}
.k-step{display:grid;gap:12px;align-content:start;padding-top:22px;border-top:1px solid var(--k-line);counter-increment:k-step}
.k-step::before{content:"0" counter(k-step);font:var(--k-display-weight) clamp(40px,4vw,56px)/1 var(--k-display);color:var(--k-accent);letter-spacing:-.03em}
.k-step p{color:var(--k-muted)}

/* Reviews (live from Google) */
.k-reviews .sg-reviews{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(16px,2vw,24px)}
.k-reviews .sg-review{display:flex;flex-direction:column;gap:16px;padding:clamp(26px,2.6vw,34px);background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius)}
.k-reviews .sg-review-stars{color:#e8a33d;letter-spacing:3px;font-size:15px}
.k-reviews .sg-review blockquote{margin:0;font:var(--k-display-weight) clamp(17px,1.4vw,19px)/1.55 var(--k-display);flex:1;display:-webkit-box;-webkit-line-clamp:8;-webkit-box-orient:vertical;overflow:hidden}
.k-reviews .sg-review figcaption{display:flex;align-items:center;gap:12px;font-weight:600;font-size:15px;padding-top:16px;border-top:1px solid var(--k-line)}
.k-reviews .sg-review figcaption::before{content:"G";display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--k-tint);color:var(--k-muted);font:600 14px/1 var(--k-body)}
.k-reviews.is-feature .sg-reviews{grid-template-columns:1fr}
.k-reviews.is-feature .sg-review{background:none;border:0;padding:0;max-width:980px;margin-inline:auto;text-align:center;align-items:center}
.k-reviews.is-feature .sg-review blockquote{font-size:clamp(26px,3.2vw,42px);line-height:1.3;-webkit-line-clamp:6}
.k-reviews.is-feature .sg-review figcaption{border:0}
.k-rating{display:inline-flex;align-items:center;gap:10px;font-weight:600}
.k-rating .sg-rating-count{font-weight:400;color:var(--k-muted)}

/* Gallery */
.k-gallery{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:clamp(160px,18vw,260px);gap:clamp(10px,1.2vw,16px)}
.k-gallery .k-img{width:100%;height:100%;border-radius:var(--k-radius)}
.k-gallery .k-img:first-child{grid-column:span 2;grid-row:span 2}
.k-gallery .k-img:nth-child(4){grid-column:span 2}

/* Visit and contact */
.k-visit{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,4vw,64px);align-items:start}
.k-tiles{display:grid;gap:12px}
.k-tile{display:flex;gap:16px;align-items:center;padding:20px 22px;background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius);text-decoration:none;transition:border-color .2s ease,transform .2s ease}
a.k-tile:hover{border-color:var(--k-accent);transform:translateX(4px)}
.k-tile .k-card-icon{width:46px;height:46px}
.k-tile small{display:block;font-size:13px;color:var(--k-muted);margin-bottom:2px}
.k-tile strong{font-weight:600}
.k-hours{background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius);padding:clamp(24px,2.6vw,34px)}
.k-hours .sg-hours{gap:0;margin-top:16px}
.k-hours .sg-hours-row{padding:12px 0;border-bottom:1px dashed var(--k-line)}
.k-hours .sg-hours-row:last-child{border-bottom:0}
.k-hours .sg-hours-row dd{color:var(--k-muted)}
.k-hours .sg-hours-row.is-today{color:var(--k-accent)}
.k-hours .sg-hours-row.is-today dd{color:inherit}
.sg-open{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:14px}
.sg-open::before{content:"";width:8px;height:8px;border-radius:50%;background:#c2412d}
.sg-open[data-open="true"]::before{background:#2f9e5b;box-shadow:0 0 0 4px rgba(47,158,91,.18)}
.k-form{background:var(--k-surface);border:1px solid var(--k-line);border-radius:var(--k-radius);padding:clamp(24px,3vw,44px)}
.k-form .sg-enquiry{grid-template-columns:1fr 1fr;gap:16px;margin-top:24px}
.k-form .sg-field-wide,.k-form .sg-enquiry-send,.k-form .sg-enquiry-sent{grid-column:1/-1}
.k-form .sg-field span{font-size:14px;font-weight:600}
.k-form .sg-field input,.k-form .sg-field textarea{border:1px solid var(--k-line);border-radius:var(--k-radius-sm);background:var(--k-bg);padding:14px 16px;transition:border-color .2s ease,box-shadow .2s ease}
.k-form .sg-field input:focus,.k-form .sg-field textarea:focus{outline:0;border-color:var(--k-accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--k-accent) 18%,transparent)}
.k-form .sg-enquiry-send{justify-self:start;min-height:52px;padding:0 30px;border-radius:var(--k-btn-radius);background:var(--k-brand);color:var(--k-brand-ink);font-weight:600}

/* FAQ */
.k-faq{display:grid;grid-template-columns:.8fr 1.2fr;gap:clamp(32px,5vw,80px);align-items:start}
.k-faq-list{border-top:1px solid var(--k-line)}
.k-faq-list details{border-bottom:1px solid var(--k-line)}
.k-faq-list summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:24px;padding:24px 0;font:500 clamp(18px,1.6vw,21px)/1.4 var(--k-body)}
.k-faq-list summary::-webkit-details-marker{display:none}
.k-faq-list summary::after{content:"+";font:300 28px/1 var(--k-body);color:var(--k-accent);transition:transform .3s ease}
.k-faq-list details[open] summary::after{transform:rotate(45deg)}
.k-faq-list details p{padding:0 48px 26px 0;color:var(--k-muted)}

/* Closing call to action */
.k-cta{border-radius:calc(var(--k-radius) + 6px);padding:clamp(44px,7vw,96px) clamp(24px,6vw,88px);display:grid;grid-template-columns:1.3fr auto;gap:32px;align-items:end;position:relative;overflow:hidden;isolation:isolate}
.k-cta::after{content:"";position:absolute;width:520px;height:520px;right:-160px;top:-220px;border-radius:50%;border:1px solid currentColor;opacity:.14;z-index:-1}
.k-cta .k-h2{max-width:16ch}

/* Footer */
.k-footer{background:var(--k-dark);color:var(--k-dark-ink);padding-top:clamp(56px,8vw,96px);--k-muted:color-mix(in srgb,var(--k-dark-ink) 64%,transparent);--k-line:color-mix(in srgb,var(--k-dark-ink) 14%,transparent)}
.k-footer-grid{display:grid;grid-template-columns:1.5fr 1fr 1fr 1.2fr;gap:40px}
.k-footer h4{font:600 13px/1.2 var(--k-body);letter-spacing:.14em;text-transform:uppercase;margin-bottom:18px;color:var(--k-muted)}
.k-footer ul{list-style:none;padding:0;display:grid;gap:10px}
.k-footer a{text-decoration:none;opacity:.9}
.k-footer a:hover{opacity:1;text-decoration:underline;text-underline-offset:4px}
.k-footer p{color:var(--k-muted);max-width:36ch}
.k-footer .k-brand{margin-bottom:18px}
.k-footer-bar{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-top:clamp(48px,6vw,80px);padding-block:26px;border-top:1px solid var(--k-line);font-size:14px;color:var(--k-muted)}
.k-footer ~ .sg-credits{background:var(--k-dark);color:var(--k-dark-ink)}

/* Floating call button on phones */
.k-float{display:none}

/* Pictures */
.k-img{object-fit:cover;background:var(--k-tint)}
.k-img.sg-photo-empty{background:linear-gradient(135deg,var(--k-tint),color-mix(in srgb,var(--k-accent) 22%,var(--k-tint)))}

/* Motion */
@media (prefers-reduced-motion:no-preference){
  .k-hero-copy > *{animation:k-in .9s cubic-bezier(.2,.7,.2,1) both}
  .k-hero-copy > :nth-child(2){animation-delay:.08s}.k-hero-copy > :nth-child(3){animation-delay:.16s}.k-hero-copy > :nth-child(4){animation-delay:.24s}.k-hero-copy > :nth-child(5){animation-delay:.32s}
}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@keyframes k-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}

/* Tablet */
@media (max-width:1024px){
  .k-grid-4,.k-steps{grid-template-columns:repeat(2,1fr)}
  .k-grid-3,.k-reviews .sg-reviews{grid-template-columns:repeat(2,1fr)}
  .k-footer-grid{grid-template-columns:1fr 1fr}
  .k-facts{grid-template-columns:repeat(2,1fr)}
  .k-fact:nth-child(3){border-left:0;padding-left:0}
  .k-fact:nth-child(n+3){border-top:1px solid var(--k-line)}
  .k-row{grid-template-columns:56px 1fr auto}
  .k-row > p{grid-column:2/-1}
}
/* Phone */
@media (max-width:760px){
  body{font-size:16px}
  .k-nav,.k-header .k-btn{display:none}
  .k-menu{display:block}
  .k-header .k-wrap{min-height:66px}
  .k-hero-split .k-wrap,.k-split,.k-visit,.k-faq,.k-cta,.k-head.is-split,.k-hero-type .k-hero-foot{grid-template-columns:1fr}
  .k-split.is-flip > :first-child{order:0}
  .k-hero-media .k-img{aspect-ratio:4/3}
  .k-hero-badge{left:16px;bottom:16px;min-width:0}
  .k-hero-photo{min-height:78vh}
  .k-hero-strip{grid-template-columns:1fr 1fr}
  .k-hero-strip .k-img:first-child{grid-column:1/-1}
  .k-split-media .k-img + .k-img{right:12px;bottom:-20px;width:40%}
  .k-grid-2,.k-grid-3,.k-grid-4,.k-steps,.k-reviews .sg-reviews,.k-ticks{grid-template-columns:1fr}
  .k-gallery{grid-template-columns:1fr 1fr;grid-auto-rows:150px}
  .k-gallery .k-img:nth-child(4){grid-column:auto}
  .k-row{grid-template-columns:40px 1fr;gap:10px 16px}
  .k-row .k-arrow{display:none}
  .k-form .sg-enquiry{grid-template-columns:1fr}
  .k-footer-grid{grid-template-columns:1fr}
  .k-topbar{display:none}
  .k-float{display:inline-flex;position:fixed;right:16px;bottom:16px;z-index:30;box-shadow:var(--k-shadow)}
}
`;
