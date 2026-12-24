import type { UiLocale } from "@/lib/i18n/locales";

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: { lead: string; text: string }[] }
  | { type: "source"; before: string; links: { label: string; href: string }[]; between?: string; after?: string };

export type ArticleSection = {
  id: string;
  heading: string;
  blocks: ArticleBlock[];
};

export type LocalizedArticleContent = {
  seoTitle: string;
  title: string;
  metaDescription: string;
  deck: string;
  readTime: string;
  category: string;
  art: {
    leftLabel: string;
    leftTitle: string;
    leftSub: string;
    rightLabel: string;
    rightTitle: string;
    rightSub: string;
  };
  shortAnswerLabel: string;
  shortAnswer: string;
  sections: ArticleSection[];
  startLinkLabel: string;
  topicsLabel: string;
  topics: string;
};

export type BlogUiText = {
  indexTitle: string;
  indexDescription: string;
  blogName: string;
  kicker: string;
  heroTitle: string;
  heroLead: string;
  ideasEyebrow: string;
  latestHeading: string;
  allResources: string;
  readArticle: string;
  bottomEyebrow: string;
  bottomTitle: string;
  bottomLink: string;
  home: string;
  resources: string;
  blog: string;
  bylinePrefix: string;
  ctaEyebrow: string;
  ctaTitle: string;
  ctaBody: string;
  ctaButton: string;
  relatedQuickstart: string;
  relatedResources: string;
  relatedGbp: string;
  ogTagline: string;
};

export const BLOG_UI: Record<UiLocale, BlogUiText> = {
  en: {
    indexTitle: "Small Business Website Blog | StacksGPT",
    indexDescription: "Practical advice for small businesses building a useful online presence, from Google Business Profile basics to website planning and publishing.",
    blogName: "The StacksGPT Blog",
    kicker: "THE STACKSGPT BLOG",
    heroTitle: "Clear advice for your business online.",
    heroLead: "Practical answers to the questions that come up when you’re building a website for your business.",
    ideasEyebrow: "IDEAS AND GUIDES",
    latestHeading: "Latest articles",
    allResources: "Explore all resources",
    readArticle: "Read the article",
    bottomEyebrow: "START WITH WHAT YOU HAVE",
    bottomTitle: "From your Google listing to a website you can make your own.",
    bottomLink: "Read the quickstart guide",
    home: "Home",
    resources: "Resources",
    blog: "Blog",
    bylinePrefix: "By StacksGPT Editorial",
    ctaEyebrow: "A SIMPLE FIRST STEP",
    ctaTitle: "See what your business could look like online.",
    ctaBody: "Create a free homepage preview from your Google listing, then review it before deciding what to do next.",
    ctaButton: "Build my free preview",
    relatedQuickstart: "How to build your website from a Google listing",
    relatedResources: "More StacksGPT resources",
    relatedGbp: "Google Business Profile vs. Website: Do You Need Both?",
    ogTagline: "Clear advice for building a small-business website.",
  },
  de: {
    indexTitle: "Website-Ratgeber für lokale Unternehmen | StacksGPT",
    indexDescription: "Praxisnahe Antworten für kleine Unternehmen rund um Google Unternehmensprofil, Startseite, Preise und eine klare Website.",
    blogName: "Der StacksGPT-Blog",
    kicker: "DER STACKSGPT-BLOG",
    heroTitle: "Klare Antworten für Ihren Auftritt im Netz.",
    heroLead: "Praktische Hilfestellung zu den Fragen, die beim Aufbau einer Website für Ihren Betrieb aufkommen.",
    ideasEyebrow: "IDEEN UND RATGEBER",
    latestHeading: "Aktuelle Artikel",
    allResources: "Alle Ressourcen ansehen",
    readArticle: "Artikel lesen",
    bottomEyebrow: "MIT DEM STARTEN, WAS SCHON DA IST",
    bottomTitle: "Von Ihrem Google-Eintrag zu einer Website, die zu Ihnen passt.",
    bottomLink: "Kurzanleitung lesen",
    home: "Startseite",
    resources: "Ressourcen",
    blog: "Blog",
    bylinePrefix: "Von StacksGPT Redaktion",
    ctaEyebrow: "EIN EINFACHER ERSTER SCHRITT",
    ctaTitle: "Sehen Sie, wie Ihr Unternehmen online aussehen kann.",
    ctaBody: "Erstellen Sie eine kostenlose Startseiten-Vorschau aus Ihrem Google-Eintrag und prüfen Sie sie in Ruhe, bevor Sie weitergehen.",
    ctaButton: "Kostenlose Vorschau erstellen",
    relatedQuickstart: "So erstellen Sie Ihre Website aus einem Google-Eintrag",
    relatedResources: "Weitere StacksGPT-Ressourcen",
    relatedGbp: "Google Unternehmensprofil vs. Website: Brauchen Sie beides?",
    ogTagline: "Klare Tipps für die Website Ihres lokalen Betriebs.",
  },
  fr: {
    indexTitle: "Blog sites web pour entreprises locales | StacksGPT",
    indexDescription: "Conseils pratiques pour les petites entreprises qui créent leur présence en ligne, de la fiche Google à la page d’accueil.",
    blogName: "Le blog StacksGPT",
    kicker: "LE BLOG STACKSGPT",
    heroTitle: "Des conseils clairs pour votre entreprise en ligne.",
    heroLead: "Des réponses concrètes aux questions qui se posent au moment de créer le site de votre activité.",
    ideasEyebrow: "IDÉES ET GUIDES",
    latestHeading: "Derniers articles",
    allResources: "Explorer toutes les ressources",
    readArticle: "Lire l’article",
    bottomEyebrow: "PARTIR DE CE QUE VOUS AVEZ DÉJÀ",
    bottomTitle: "De votre fiche Google à un site web que vous pouvez personnaliser.",
    bottomLink: "Lire le guide de démarrage",
    home: "Accueil",
    resources: "Ressources",
    blog: "Blog",
    bylinePrefix: "Par la rédaction StacksGPT",
    ctaEyebrow: "UNE PREMIÈRE ÉTAPE SIMPLE",
    ctaTitle: "Voyez à quoi votre entreprise pourrait ressembler en ligne.",
    ctaBody: "Créez un aperçu gratuit de votre page d’accueil à partir de votre fiche Google, puis relisez-le avant de décider la suite.",
    ctaButton: "Créer mon aperçu gratuit",
    relatedQuickstart: "Comment créer votre site web depuis une fiche Google",
    relatedResources: "Plus de ressources StacksGPT",
    relatedGbp: "Fiche d’établissement Google ou site web : faut-il les deux ?",
    ogTagline: "Des conseils clairs pour créer le site d’une petite entreprise.",
  },
  es: {
    indexTitle: "Blog de webs para negocios locales | StacksGPT",
    indexDescription: "Consejos prácticos para pequeños negocios que construyen su presencia en línea, desde la ficha de Google hasta la portada y los precios.",
    blogName: "El blog de StacksGPT",
    kicker: "EL BLOG DE STACKSGPT",
    heroTitle: "Consejos claros para su negocio en línea.",
    heroLead: "Respuestas prácticas a las dudas que surgen al crear una página web para su negocio.",
    ideasEyebrow: "IDEAS Y GUÍAS",
    latestHeading: "Últimos artículos",
    allResources: "Ver todos los recursos",
    readArticle: "Leer el artículo",
    bottomEyebrow: "EMPIECE CON LO QUE YA TIENE",
    bottomTitle: "De su ficha de Google a un sitio web que puede hacer suyo.",
    bottomLink: "Leer la guía rápida",
    home: "Inicio",
    resources: "Recursos",
    blog: "Blog",
    bylinePrefix: "Por el equipo editorial de StacksGPT",
    ctaEyebrow: "UN PRIMER PASO SENCILLO",
    ctaTitle: "Vea cómo podría verse su negocio en línea.",
    ctaBody: "Cree una vista previa gratuita de su portada a partir de su ficha de Google y revísela antes de decidir qué hacer después.",
    ctaButton: "Crear mi vista previa gratis",
    relatedQuickstart: "Cómo crear su sitio web desde una ficha de Google",
    relatedResources: "Más recursos de StacksGPT",
    relatedGbp: "Perfil de Empresa de Google o sitio web: ¿necesita ambos?",
    ogTagline: "Consejos claros para crear la web de un negocio local.",
  },
  it: {
    indexTitle: "Blog siti web per attività locali | StacksGPT",
    indexDescription: "Consigli pratici per piccole imprese che costruiscono la propria presenza online, dalla scheda Google alla homepage e ai prezzi.",
    blogName: "Il blog di StacksGPT",
    kicker: "IL BLOG DI STACKSGPT",
    heroTitle: "Consigli chiari per la Sua attività online.",
    heroLead: "Risposte pratiche alle domande che nascono quando si crea un sito web per la propria impresa.",
    ideasEyebrow: "IDEE E GUIDE",
    latestHeading: "Ultimi articoli",
    allResources: "Esplora tutte le risorse",
    readArticle: "Leggi l’articolo",
    bottomEyebrow: "PARTIRE DA CIÒ CHE HA GIÀ",
    bottomTitle: "Dalla Sua scheda Google a un sito web che può personalizzare.",
    bottomLink: "Leggi la guida rapida",
    home: "Home",
    resources: "Risorse",
    blog: "Blog",
    bylinePrefix: "A cura di StacksGPT",
    ctaEyebrow: "UN PRIMO PASSO SEMPLICE",
    ctaTitle: "Scopra come potrebbe apparire la Sua attività online.",
    ctaBody: "Crei un’anteprima gratuita della homepage dalla Sua scheda Google, poi la riveda prima di decidere cosa fare.",
    ctaButton: "Crea la mia anteprima gratuita",
    relatedQuickstart: "Come creare il Suo sito web da una scheda Google",
    relatedResources: "Altre risorse StacksGPT",
    relatedGbp: "Profilo dell’attività su Google o sito web: servono entrambi?",
    ogTagline: "Consigli chiari per creare il sito di una piccola impresa.",
  },
  nl: {
    indexTitle: "Websiteblog voor lokale bedrijven | StacksGPT",
    indexDescription: "Praktisch advies voor kleine bedrijven die aan een duidelijke online aanwezigheid bouwen, van Google Bedrijfsprofiel tot homepage en prijzen.",
    blogName: "Het StacksGPT-blog",
    kicker: "HET STACKSGPT-BLOG",
    heroTitle: "Helder advies voor uw bedrijf online.",
    heroLead: "Praktische antwoorden op vragen die opkomen wanneer u een website voor uw bedrijf maakt.",
    ideasEyebrow: "IDEEËN EN GIDSEN",
    latestHeading: "Nieuwste artikelen",
    allResources: "Alle bronnen bekijken",
    readArticle: "Artikel lezen",
    bottomEyebrow: "BEGIN MET WAT U AL HEBT",
    bottomTitle: "Van uw Google-vermelding naar een website die u eigen maakt.",
    bottomLink: "Lees de snelstartgids",
    home: "Home",
    resources: "Bronnen",
    blog: "Blog",
    bylinePrefix: "Door StacksGPT Redactie",
    ctaEyebrow: "EEN EENVOUDIGE EERSTE STAP",
    ctaTitle: "Bekijk hoe uw bedrijf er online uit kan zien.",
    ctaBody: "Maak een gratis homepage-voorbeeld van uw Google-vermelding en bekijk het rustig voordat u beslist wat u verder doet.",
    ctaButton: "Gratis voorbeeld maken",
    relatedQuickstart: "Zo maakt u uw website vanuit een Google-vermelding",
    relatedResources: "Meer StacksGPT-bronnen",
    relatedGbp: "Google Bedrijfsprofiel vs. website: hebt u beide nodig?",
    ogTagline: "Helder advies voor het bouwen van een bedrijfswebsite.",
  },
  pt: {
    indexTitle: "Blog de sites para negócios locais | StacksGPT",
    indexDescription: "Conselhos práticos para pequenas empresas que querem uma presença online útil, da ficha do Google à página inicial e aos preços.",
    blogName: "O Blog StacksGPT",
    kicker: "O BLOG STACKSGPT",
    heroTitle: "Conselhos claros para o seu negócio online.",
    heroLead: "Respostas práticas às dúvidas que surgem quando cria um site para a sua empresa.",
    ideasEyebrow: "IDEIAS E GUIAS",
    latestHeading: "Artigos mais recentes",
    allResources: "Explorar todos os recursos",
    readArticle: "Ler o artigo",
    bottomEyebrow: "COMECE COM O QUE JÁ TEM",
    bottomTitle: "Da sua ficha do Google para um site que pode tornar seu.",
    bottomLink: "Ler o guia rápido",
    home: "Início",
    resources: "Recursos",
    blog: "Blog",
    bylinePrefix: "Por StacksGPT Editorial",
    ctaEyebrow: "UM PRIMEIRO PASSO SIMPLES",
    ctaTitle: "Veja como a sua empresa pode aparecer online.",
    ctaBody: "Crie uma pré-visualização gratuita da página inicial a partir da sua ficha Google e reveja-a antes de decidir o passo seguinte.",
    ctaButton: "Criar pré-visualização gratuita",
    relatedQuickstart: "Como criar o seu site a partir de uma ficha do Google",
    relatedResources: "Mais recursos StacksGPT",
    relatedGbp: "Perfil da Empresa no Google vs. site: precisa de ambos?",
    ogTagline: "Conselhos claros para criar o site de uma pequena empresa.",
  },
  pl: {
    indexTitle: "Blog o stronach dla małych firm | StacksGPT",
    indexDescription: "Praktyczne porady dla małych firm budujących obecność w sieci: od wizytówki Google po stronę główną i pokazywanie cen.",
    blogName: "Blog StacksGPT",
    kicker: "BLOG STACKSGPT",
    heroTitle: "Jasne wskazówki dla Twojej firmy w sieci.",
    heroLead: "Praktyczne odpowiedzi na pytania, które pojawiają się przy tworzeniu strony internetowej firmy.",
    ideasEyebrow: "POMYSŁY I PORADNIKI",
    latestHeading: "Najnowsze artykuły",
    allResources: "Zobacz wszystkie zasoby",
    readArticle: "Przeczytaj artykuł",
    bottomEyebrow: "ZACZNIJ OD TEGO, CO JUŻ MASZ",
    bottomTitle: "Od wizytówki Google do strony, którą dopasujesz do siebie.",
    bottomLink: "Przeczytaj szybki start",
    home: "Strona główna",
    resources: "Zasoby",
    blog: "Blog",
    bylinePrefix: "Redakcja StacksGPT",
    ctaEyebrow: "PROSTY PIERWSZY KROK",
    ctaTitle: "Zobacz, jak Twoja firma może wyglądać w sieci.",
    ctaBody: "Stwórz darmowy podgląd strony głównej ze swojej wizytówki Google i sprawdź go przed podjęciem kolejnej decyzji.",
    ctaButton: "Stwórz darmowy podgląd",
    relatedQuickstart: "Jak stworzyć stronę z wizytówki Google",
    relatedResources: "Więcej zasobów StacksGPT",
    relatedGbp: "Profil Firmy w Google czy strona WWW: czy potrzebujesz obu?",
    ogTagline: "Jasne porady przy tworzeniu strony dla małej firmy.",
  },
  ar: {
    indexTitle: "مدونة مواقع الأنشطة التجارية المحلية | StacksGPT",
    indexDescription: "نصائح عملية للأنشطة التجارية الصغيرة التي تبني حضورها على الإنترنت، من أساسيات ملف النشاط التجاري على Google إلى تخطيط الموقع ونشره.",
    blogName: "مدونة StacksGPT",
    kicker: "مدونة StacksGPT",
    heroTitle: "نصائح واضحة لنشاطك التجاري على الإنترنت.",
    heroLead: "إجابات عملية عن الأسئلة التي تظهر عند بناء موقع إلكتروني لنشاطك التجاري.",
    ideasEyebrow: "أفكار وأدلة",
    latestHeading: "أحدث المقالات",
    allResources: "استكشاف كل الموارد",
    readArticle: "قراءة المقال",
    bottomEyebrow: "ابدأ بما لديك",
    bottomTitle: "من صفحة نشاطك على Google إلى موقع إلكتروني يمكنك تخصيصه كما تريد.",
    bottomLink: "قراءة دليل البدء السريع",
    home: "الرئيسية",
    resources: "الموارد",
    blog: "المدونة",
    bylinePrefix: "بقلم فريق تحرير StacksGPT",
    ctaEyebrow: "خطوة أولى بسيطة",
    ctaTitle: "شاهد كيف يمكن أن يبدو نشاطك التجاري على الإنترنت.",
    ctaBody: "أنشئ معاينة مجانية لصفحتك الرئيسية من صفحة نشاطك على Google، ثم راجعها قبل أن تقرر خطوتك التالية.",
    ctaButton: "إنشاء معاينتي المجانية",
    relatedQuickstart: "كيف تبني موقعك الإلكتروني من صفحة نشاطك على Google",
    relatedResources: "المزيد من موارد StacksGPT",
    relatedGbp: "ملف النشاط التجاري على Google أم موقع إلكتروني: هل تحتاج إلى الاثنين؟",
    ogTagline: "نصائح واضحة لبناء موقع إلكتروني لنشاط تجاري صغير.",
  },
};

export const LOCALIZED_ARTICLES = {
  "what-to-put-on-a-small-business-homepage": {
    en: {
      seoTitle: "What to Put on a Small Business Homepage | StacksGPT",
      title: "What Should a Small Business Website Include on Page One?",
      metaDescription: "Learn what customers look for first on a small business homepage, what you can leave out, and how to launch a clear page without starting from scratch.",
      deck: "Customers visiting a local business website rarely want to read ten pages. They want to know what you do, whether you serve their area, and how to reach you.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "WHAT VISITORS LOOK FOR",
        leftTitle: "Clarity first",
        leftSub: "Services · Area · Hours · Contact",
        rightLabel: "WHAT YOU CAN SKIP",
        rightTitle: "Extra clutter",
        rightSub: "Long essays · News feeds · Pop-ups",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "A small business homepage only needs five things: what you do, where you work, your main services, real proof you are active, and one clear way to contact or book you. You do not need a blog, an “Our Story” essay, or multiple pages to look credible. Starting with a focused page makes it easier for customers on a phone to decide and reach out.",
      sections: [
        {
          id: "first-seconds",
          heading: "What visitors check in the first few seconds",
          blocks: [
            { type: "p", text: "Most people who land on a local business website are already looking for a solution. They might have clicked from Google Maps, followed a link from a friend, or typed your business name after seeing your sign or van." },
            { type: "p", text: "Before they scroll far, they are trying to answer three practical questions: Do you offer the specific service they need? Are you open and near enough to them? How do they call, visit, or send an enquiry? If the top of your page hides those answers behind vague slogans or oversized banners, visitors leave and check the next business." },
          ],
        },
        {
          id: "essentials",
          heading: "What a local business homepage actually needs",
          blocks: [
            { type: "p", text: "You can cover everything a customer needs on a single, well-ordered page:" },
            {
              type: "ul",
              items: [
                "A plain-language headline: State what you do and the town or area you serve (for example, “Family dental care in Riverside” or “Residential plumbing across North Austin”).",
                "Your core services in priority order: List the three to six things customers ask for most often, with a short sentence explaining each one.",
                "Real photos and customer reviews: Show your actual space, team, or finished work alongside recent Google reviews so visitors can see you are active.",
                "Hours, location, and service area: Display your opening hours and street address—or, if you travel to customers, the areas you cover without exposing a private home address.",
                "One primary next step: Give visitors a tap-to-call button, directions, or a short enquiry form so they know how to reach you in one tap.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "What you can safely leave out at the start",
          blocks: [
            { type: "p", text: "Many small business websites stay unfinished for months because owners feel they have to write everything at once. In practice, leaving out extra sections makes your site easier to read and easier to keep up to date." },
            { type: "p", text: "You can skip a company blog unless you plan to publish useful articles regularly. You can also skip long founder biographies, stock photos that do not show your real business, and pop-up newsletters that interrupt visitors on a small phone screen." },
          ],
        },
        {
          id: "consistency",
          heading: "How to keep details accurate across your website and Google",
          blocks: [
            { type: "p", text: "Your website works best when it matches the facts customers already see on Google Search and Google Maps. Keeping your business name, phone number, opening hours, and services consistent avoids confusion when someone checks both places." },
            {
              type: "source",
              before: "Google’s ",
              links: [
                { label: "SEO Starter Guide", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en" },
                { label: "LocalBusiness structured data", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=en" },
              ],
              between: " emphasizes organizing pages around clear, helpful information for visitors rather than stuffing keywords, and adding ",
              after: " helps search engines read your hours, address, and contact details reliably.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "A quick check before you publish",
          blocks: [
            { type: "p", text: "Before putting your homepage live, read it on your own phone as if you were a first-time customer:" },
            {
              type: "ol",
              items: [
                { lead: "Can you tell what the business does without scrolling?", text: "Check that your headline and subheading name your service and area plainly." },
                { lead: "Is the most important service easy to spot?", text: "Put your main work near the top rather than burying it under a long introduction." },
                { lead: "Are the hours and phone number current?", text: "Outdated hours are one of the fastest ways to lose a customer’s trust." },
                { lead: "Is every claim something you can stand behind?", text: "Check service descriptions, qualifications, and contact details yourself—especially if you used an automated draft." },
                { lead: "Does the main button work on a phone?", text: "Tap your call, directions, or enquiry button to make sure it opens cleanly." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start with the details you already have",
          blocks: [
            { type: "p", text: "If you already have a Google Business Profile, you do not need to write your homepage from a blank document. Your hours, photos, reviews, and address are already there." },
            { type: "p", text: "StacksGPT turns your Google Maps listing into a draft homepage, lets you adjust the wording in plain language, and lets you preview how it looks on phone and desktop before deciding whether to publish." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "small-business website, homepage checklist, local business",
    },
    de: {
      seoTitle: "Was auf eine Firmen-Startseite gehört | StacksGPT",
      title: "Was gehört auf die Startseite einer kleinen Firmenwebsite?",
      metaDescription: "Erfahren Sie, wonach Kunden auf einer Firmenwebsite zuerst suchen, was Sie weglassen können und wie Sie eine klare Startseite ohne Ballast bauen.",
      deck: "Wer die Website eines lokalen Unternehmens besucht, möchte selten zehn Unterseiten lesen. Besucher wollen wissen, was Sie anbieten, ob Sie in ihrer Nähe arbeiten und wie man Sie erreicht.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "WORAUF BESUCHER ACHTEN",
        leftTitle: "Klarheit zuerst",
        leftSub: "Leistungen · Ort · Zeiten · Kontakt",
        rightLabel: "WAS WEG BLEIBEN KANN",
        rightTitle: "Unnötiger Ballast",
        rightSub: "Lange Texte · Newsfeeds · Pop-ups",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Eine gute Startseite braucht nur fünf Dinge: was Sie tun, wo Sie tätig sind, Ihre wichtigsten Leistungen, echte Nachweise Ihrer Arbeit und eine klare Kontaktmöglichkeit. Sie brauchen weder ein Blog noch lange Firmentexte, um seriös zu wirken. Eine aufgeräumte Seite hilft Kunden auf dem Smartphone, sich schnell zu entscheiden.",
      sections: [
        {
          id: "first-seconds",
          heading: "Worauf Besucher in den ersten Sekunden achten",
          blocks: [
            { type: "p", text: "Die meisten Menschen, die Ihre Website öffnen, suchen bereits nach einer konkreten Lösung. Sie kommen über Google Maps, eine Empfehlung oder haben Ihren Firmennamen auf einem Fahrzeug oder Schild gesehen." },
            { type: "p", text: "Bevor sie weiterscrollen, prüfen sie drei Fragen: Bieten Sie genau die gesuchte Leistung an? Sind Sie geöffnet und in Reichweite? Wie kann man Sie anrufen, besuchen oder anschreiben? Wenn der obere Bereich der Seite diese Fragen hinter allgemeinen Slogans versteckt, springen viele Besucher ab." },
          ],
        },
        {
          id: "essentials",
          heading: "Was auf der Startseite wirklich stehen sollte",
          blocks: [
            { type: "p", text: "Auf einer einzigen, klar gegliederten Seite können Sie alles Wichtige unterbringen:" },
            {
              type: "ul",
              items: [
                "Eine klare Überschrift: Nennen Sie Ihre Tätigkeit und Ihren Ort oder Ihr Einsatzgebiet (zum Beispiel „Zahnarztpraxis in Altona“ oder „Sanitär und Heizung im Raum München“).",
                "Ihre wichtigsten Leistungen in sinnvoller Reihenfolge: Führen Sie die drei bis sechs häufigsten Anfragen mit je ein bis zwei verständlichen Sätzen auf.",
                "Echte Fotos und Kundenbewertungen: Zeigen Sie Ihre Räume, Ihr Team oder abgeschlossene Arbeiten zusammen mit aktuellen Google-Bewertungen.",
                "Öffnungszeiten, Adresse und Einsatzgebiet: Zeigen Sie Ihre Geschäftsadresse – oder bei mobilen Betrieben die bedienten Orte, ohne Ihre Privatadresse preiszugeben.",
                "Ein klarer nächster Schritt: Bieten Sie eine Taste zum Anrufen, für die Wegbeschreibung oder für eine kurze Anfrage an.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Was Sie am Anfang ruhig weglassen können",
          blocks: [
            { type: "p", text: "Viele Unternehmenswebsites werden monatelang nicht fertig, weil Inhaber das Gefühl haben, alles sofort aufschreiben zu müssen. In der Praxis macht weniger Text Ihre Seite übersichtlicher und leichter aktuell zu halten." },
            { type: "p", text: "Verzichten Sie am Anfang auf ein Firmenblog, wenn Sie nicht regelmäßig schreiben möchten. Auch lange Gründungsgeschichten, austauschbare Stockfotos und störende Newsletter-Pop-ups auf dem Handy brauchen Sie nicht." },
          ],
        },
        {
          id: "consistency",
          heading: "So bleiben Website und Google-Eintrag stimmig",
          blocks: [
            { type: "p", text: "Ihre Website wirkt am besten, wenn sie zu den Angaben passt, die Kunden bereits bei Google und in Google Maps sehen. Einheitliche Angaben zu Firmenname, Telefonnummer, Öffnungszeiten und Leistungen vermeiden Missverständnisse." },
            {
              type: "source",
              before: "Der ",
              links: [
                { label: "SEO-Startleitfaden von Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=de" },
                { label: "strukturierten Daten für lokale Unternehmen (LocalBusiness)", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=de" },
              ],
              between: " empfiehlt, Inhalte klar für Besucher zu strukturieren, statt Texte mit Suchbegriffen zu überladen. Mit ",
              after: " können Suchmaschinen zudem Öffnungszeiten und Adresse zuverlässig auslesen.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Kurze Prüfung vor der Veröffentlichung",
          blocks: [
            { type: "p", text: "Lesen Sie Ihre Startseite vor dem Livegang einmal auf dem eigenen Smartphone, als würden Sie Ihren Betrieb zum ersten Mal suchen:" },
            {
              type: "ol",
              items: [
                { lead: "Erkennt man sofort, was Sie anbieten?", text: "Prüfen Sie, ob Überschrift und Unterzeile Leistung und Region klar nennen." },
                { lead: "Steht die wichtigste Leistung weit oben?", text: "Verstecken Sie Ihr Kerngeschäft nicht unter langen Einleitungen." },
                { lead: "Sind Öffnungszeiten und Telefonnummer aktuell?", text: "Veraltete Zeiten kosten schnell Vertrauen." },
                { lead: "Stimmt jede Aussage auf der Seite?", text: "Kontrollieren Sie Leistungsbeschreibungen und Qualifikationen selbst – besonders bei automatisch erstellten Entwürfen." },
                { lead: "Funktioniert die Haupttaste auf dem Handy?", text: "Tippen Sie auf Anrufen, Route oder Anfrage, um den Ablauf zu testen." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Mit den Angaben starten, die Sie schon haben",
          blocks: [
            { type: "p", text: "Wenn Sie bereits ein Google Unternehmensprofil nutzen, müssen Sie Ihre Startseite nicht auf einem leeren Blatt beginnen. Öffnungszeiten, Fotos, Bewertungen und Adresse liegen dort schon vor." },
            { type: "p", text: "StacksGPT erstellt aus Ihrem Google-Maps-Eintrag einen Startseiten-Entwurf, lässt Sie Texte in eigenen Worten anpassen und zeigt das Ergebnis auf Handy und Computer, bevor Sie veröffentlichen." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Firmenwebsite, Startseite, lokales Unternehmen",
    },
    fr: {
      seoTitle: "Que mettre sur une page d’accueil pro ? | StacksGPT",
      title: "Que faut-il mettre sur la page d’accueil d’une petite entreprise ?",
      metaDescription: "Découvrez ce que vos clients cherchent en premier sur la page d’accueil d’une entreprise locale, ce que vous pouvez omettre et quoi vérifier avant.",
      deck: "Les personnes qui visitent le site d’une entreprise locale cherchent rarement à lire dix pages. Elles veulent savoir ce que vous faites, si vous intervenez près de chez elles et comment vous joindre.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "CE QUE CHERCHENT LES CLIENTS",
        leftTitle: "La clarté d’abord",
        leftSub: "Services · Zone · Horaires · Contact",
        rightLabel: "CE QUE VOUS POUVEZ OMETTRE",
        rightTitle: "Le superflu",
        rightSub: "Longs récits · Actualités · Pop-ups",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Une page d’accueil efficace n’a besoin que de cinq éléments : votre activité, votre zone, vos principaux services, des preuves concrètes de votre travail et un moyen simple de vous contacter. Inutile d’écrire un blog ou de longs récits pour inspirer confiance. Une page claire facilite la prise de contact sur téléphone.",
      sections: [
        {
          id: "first-seconds",
          heading: "Ce que les visiteurs vérifient dès les premières secondes",
          blocks: [
            { type: "p", text: "La plupart des personnes qui arrivent sur votre site ont déjà un besoin précis. Elles viennent de Google Maps, d’une recommandation, ou ont vu votre enseigne ou votre véhicule." },
            { type: "p", text: "Avant même de faire défiler la page, elles cherchent trois réponses : proposez-vous le service qu’il leur faut ? Êtes-vous ouvert et proche ? Comment vous appeler, vous rendre visite ou envoyer une demande ? Si le haut de la page cache ces informations derrière des slogans vagues, le visiteur repart." },
          ],
        },
        {
          id: "essentials",
          heading: "Ce dont votre page d’accueil a vraiment besoin",
          blocks: [
            { type: "p", text: "Une seule page bien structurée suffit pour couvrir l’essentiel :" },
            {
              type: "ul",
              items: [
                "Un titre simple et direct : Indiquez votre métier et votre ville ou secteur (par exemple « Cabinet dentaire à Lyon » ou « Plomberie et chauffage en Île-de-France »).",
                "Vos services principaux par ordre d’importance : Présentez les trois à six demandes les plus fréquentes avec une courte explication pour chacune.",
                "Des photos réelles et des avis clients : Montrez votre établissement, votre équipe ou vos réalisations avec de vrais avis Google.",
                "Horaires, adresse et zone desservie : Affichez votre adresse — ou, si vous vous déplacez chez vos clients, les zones couvertes sans exposer votre adresse personnelle.",
                "Une action claire : Proposez un bouton pour appeler, ouvrir l’itinéraire ou envoyer une demande en un clic.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Ce que vous pouvez laisser de côté au départ",
          blocks: [
            { type: "p", text: "Beaucoup de sites restent à l’état de brouillon pendant des mois parce que les dirigeants pensent devoir tout rédiger d’un coup. En réalité, une page sobre est plus facile à lire et à maintenir à jour." },
            { type: "p", text: "Vous pouvez vous passer d’un blog si vous n’avez pas le temps de publier régulièrement. Vous pouvez aussi éviter les longues biographies, les photos génériques de banques d’images et les fenêtres pop-up qui gênent la lecture sur mobile." },
          ],
        },
        {
          id: "consistency",
          heading: "Garder vos informations cohérentes avec Google",
          blocks: [
            { type: "p", text: "Votre site est plus utile lorsqu’il correspond exactement aux informations affichées sur Google et Google Maps. Un nom, un numéro de téléphone, des horaires et des services cohérents évitent toute hésitation." },
            {
              type: "source",
              before: "Le ",
              links: [
                { label: "guide de démarrage SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=fr" },
                { label: "données structurées LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=fr" },
              ],
              between: " conseille d’organiser le contenu pour les visiteurs plutôt que d’accumuler des mots-clés. L’ajout de ",
              after: " aide également les moteurs de recherche à lire vos horaires et coordonnées.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Vérification rapide avant de publier",
          blocks: [
            { type: "p", text: "Avant de mettre votre page en ligne, relisez-la sur votre téléphone comme si vous découvriez l’entreprise pour la première fois :" },
            {
              type: "ol",
              items: [
                { lead: "Comprend-on votre activité sans faire défiler ?", text: "Vérifiez que le titre nomme clairement votre métier et votre secteur." },
                { lead: "Le service principal est-il visible tout de suite ?", text: "Placez votre offre essentielle en haut de page." },
                { lead: "Vos horaires et votre téléphone sont-ils exacts ?", text: "Des horaires périmés font perdre confiance immédiatement." },
                { lead: "Chaque information est-elle vérifiée ?", text: "Relisez vos textes et qualifications, surtout si vous partez d’un premier jet généré automatiquement." },
                { lead: "Le bouton principal fonctionne-t-il sur mobile ?", text: "Testez l’appel, l’itinéraire ou le formulaire de demande." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partir des informations que vous avez déjà",
          blocks: [
            { type: "p", text: "Si vous avez déjà une fiche d’établissement Google, vous n’avez pas besoin de partir d’une page blanche. Vos horaires, photos, avis et coordonnées y figurent déjà." },
            { type: "p", text: "StacksGPT transforme votre fiche Google Maps en aperçu de site web, vous permet de demander des modifications dans vos propres mots et de vérifier le rendu sur mobile et ordinateur avant de publier." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "site web d’entreprise, page d’accueil, entreprise locale",
    },
    es: {
      seoTitle: "Qué incluir en la portada de tu web | StacksGPT",
      title: "¿Qué debe incluir la página de inicio de un negocio pequeño?",
      metaDescription: "Descubra qué buscan primero los clientes en la página de inicio de un negocio local, qué puede omitir al empezar y cómo publicar una web clara.",
      deck: "Quien visita la web de un negocio local rara vez quiere leer diez páginas. Busca saber qué hace, si atiende en su zona y cómo contactar.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "QUÉ BUSCA EL VISITANTE",
        leftTitle: "Claridad primero",
        leftSub: "Servicios · Zona · Horario · Contacto",
        rightLabel: "QUÉ PUEDE OMITIR",
        rightTitle: "Relleno innecesario",
        rightSub: "Textos largos · Noticias · Ventanas",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "La portada de un negocio pequeño solo necesita cinco elementos: qué ofrece, dónde trabaja, sus servicios principales, pruebas reales de su actividad y una forma clara de contactar. No hace falta un blog ni textos largos para transmitir confianza. Una página directa facilita que el cliente llame o escriba desde el móvil.",
      sections: [
        {
          id: "first-seconds",
          heading: "Qué comprueba el visitante en los primeros segundos",
          blocks: [
            { type: "p", text: "La mayoría de quienes llegan a la web de un negocio local ya tienen una necesidad concreta. Pueden venir de Google Maps, de una recomendación o de haber visto su rótulo o furgoneta." },
            { type: "p", text: "Antes de desplazarse hacia abajo, buscan respuesta a tres preguntas: ¿Ofrece el servicio que necesito? ¿Está abierto y cerca de mí? ¿Cómo puedo llamar, ir o pedir cita? Si la parte superior oculta esos datos tras frases genéricas, el visitante se marcha." },
          ],
        },
        {
          id: "essentials",
          heading: "Lo que realmente necesita la página de inicio",
          blocks: [
            { type: "p", text: "Una sola página bien ordenada basta para cubrir lo importante:" },
            {
              type: "ul",
              items: [
                "Un titular claro: Indique qué hace y en qué ciudad o zona trabaja (por ejemplo, «Clínica dental familiar en Chamberí» o «Fontanería y reformas en Valencia»).",
                "Sus servicios principales por orden de prioridad: Enumere los tres a seis servicios más solicitados con una frase breve para cada uno.",
                "Fotos reales y reseñas de clientes: Muestre su local, equipo o trabajos terminados junto con reseñas reales de Google.",
                "Horario, dirección o zona de servicio: Publique su dirección física o, si se desplaza a domicilio, las zonas que cubre sin mostrar su dirección particular.",
                "Un siguiente paso claro: Incluya un botón para llamar, abrir indicaciones o enviar una consulta rápida.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Qué puede dejar fuera al principio",
          blocks: [
            { type: "p", text: "Muchas webs de negocios tardan meses en publicarse porque sus dueños sienten que deben redactar todo desde cero. En la práctica, menos contenido hace que la página sea más fácil de leer y mantener." },
            { type: "p", text: "Puede prescindir de un blog si no va a publicar artículos con regularidad. También puede evitar biografías extensas, fotos genéricas de archivo y ventanas emergentes que estorban en la pantalla del teléfono." },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenga la coherencia entre su web y Google",
          blocks: [
            { type: "p", text: "Su sitio web funciona mejor cuando coincide con los datos que los clientes ya ven en la Búsqueda de Google y en Maps. Mantener el nombre, teléfono, horario y servicios alineados evita dudas." },
            {
              type: "source",
              before: "La ",
              links: [
                { label: "guía de iniciación al SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=es" },
                { label: "datos estructurados LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=es" },
              ],
              between: " recomienda estructurar la información con claridad para las personas en lugar de repetir palabras clave. Añadir ",
              after: " también ayuda a los buscadores a leer su horario y ubicación con precisión.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Comprobación rápida antes de publicar",
          blocks: [
            { type: "p", text: "Antes de poner su portada en línea, revísela en su propio teléfono como si fuera un cliente nuevo:" },
            {
              type: "ol",
              items: [
                { lead: "¿Se entiende a qué se dedica sin hacer scroll?", text: "Compruebe que el titular nombre su servicio y zona con claridad." },
                { lead: "¿Está arriba su servicio más solicitado?", text: "No esconda su actividad principal bajo introducciones largas." },
                { lead: "¿Son correctos el horario y el teléfono?", text: "Un horario desactualizado resta confianza al instante." },
                { lead: "¿Es verificable todo lo que dice la página?", text: "Revise descripciones y acreditaciones, sobre todo si parte de un borrador automático." },
                { lead: "¿Funciona el botón principal en el móvil?", text: "Pulse llamar, cómo llegar o enviar consulta para comprobarlo." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Empiece con los datos que ya tiene",
          blocks: [
            { type: "p", text: "Si ya cuenta con un Perfil de Empresa de Google, no necesita empezar desde una hoja en blanco. Su horario, fotos, reseñas y dirección ya están ahí." },
            { type: "p", text: "StacksGPT convierte su ficha de Google Maps en un borrador de página de inicio, le permite pedir cambios con sus propias palabras y revisar cómo se ve en móvil y ordenador antes de decidir si publica." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "web para negocios, página de inicio, negocio local",
    },
    it: {
      seoTitle: "Cosa mettere in homepage aziendale | StacksGPT",
      title: "Cosa dovrebbe includere la homepage di una piccola impresa?",
      metaDescription: "Scopra cosa cercano per prima cosa i clienti nella homepage di un’attività locale, cosa può tralasciare all’inizio e come pubblicare una pagina chiara.",
      deck: "Chi visita il sito di un’attività locale raramente vuole leggere dieci pagine. Vuole capire cosa fa, se lavora nella sua zona e come contattarLa.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "COSA CERCANO I CLIENTI",
        leftTitle: "Chiarezza subito",
        leftSub: "Servizi · Zona · Orari · Contatti",
        rightLabel: "COSA PUÒ SALTARE",
        rightTitle: "Contenuti superflui",
        rightSub: "Testi lunghi · News · Pop-up",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "La homepage di una piccola impresa ha bisogno solo di cinque cose: cosa fa, dove opera, i servizi principali, prove concrete della Sua attività e un modo chiaro per contattarLa. Non servono un blog o lunghi testi per sembrare affidabili. Una pagina essenziale aiuta chi naviga da smartphone a decidere subito.",
      sections: [
        {
          id: "first-seconds",
          heading: "Cosa controllano i visitatori nei primi secondi",
          blocks: [
            { type: "p", text: "La maggior parte delle persone che apre il Suo sito ha già un’esigenza precisa. Può arrivare da Google Maps, dal passaparola oppure dopo aver visto la Sua insegna o il Suo furgone." },
            { type: "p", text: "Prima ancora di scorrere la pagina, cerca risposta a tre domande: offre il servizio di cui ha bisogno? È aperto e vicino? Come può chiamarLa, raggiungerLa o inviare una richiesta? Se la parte alta della pagina nasconde queste risposte dietro frasi generiche, il visitatore esce." },
          ],
        },
        {
          id: "essentials",
          heading: "Cosa serve davvero nella homepage",
          blocks: [
            { type: "p", text: "Una sola pagina ben organizzata è sufficiente per coprire l’essenziale:" },
            {
              type: "ul",
              items: [
                "Un titolo chiaro: Indichi cosa fa e la città o zona che serve (ad esempio «Studio dentistico a Milano» o «Idraulico e caldaie a Torino e provincia»).",
                "I servizi principali in ordine di priorità: Elenchi i tre-sei servizi più richiesti con una breve frase che spieghi ciascuno.",
                "Foto reali e recensioni dei clienti: Mostri il Suo locale, il team o i lavori svolti insieme alle recensioni reali di Google.",
                "Orari, indirizzo o area servita: Inserisca l’indirizzo della sede oppure, se va dai clienti, le zone coperte senza esporre l’indirizzo di casa.",
                "Un passo successivo chiaro: Metta un pulsante per chiamare, aprire le indicazioni o inviare una richiesta rapida.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Cosa può tralasciare all’inizio",
          blocks: [
            { type: "p", text: "Molti siti aziendali restano fermi per mesi perché i titolari pensano di dover scrivere tutto subito. In realtà, meno testo rende la pagina più leggibile e più facile da aggiornare." },
            { type: "p", text: "Può evitare un blog se non ha tempo di pubblicare con costanza. Può anche fare a meno di lunghe biografie, foto generiche d’archivio e finestre pop-up che disturbano la lettura su telefono." },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenere i dati coerenti tra sito e Google",
          blocks: [
            { type: "p", text: "Il sito funziona al meglio quando corrisponde alle informazioni che i clienti vedono già su Google e Google Maps. Nome, numero di telefono, orari e servizi coerenti evitano dubbi." },
            {
              type: "source",
              before: "La ",
              links: [
                { label: "guida introduttiva alla SEO di Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=it" },
                { label: "dati strutturati LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=it" },
              ],
              between: " consiglia di organizzare i contenuti in modo chiaro per le persone anziché riempire le frasi di parole chiave. Anche i ",
              after: " aiutano i motori di ricerca a leggere correttamente orari e sede.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Un controllo rapido prima di pubblicare",
          blocks: [
            { type: "p", text: "Prima di mettere online la homepage, la rilegga dal Suo smartphone come farebbe un nuovo cliente:" },
            {
              type: "ol",
              items: [
                { lead: "Si capisce cosa fa senza scorrere?", text: "Verifichi che titolo e sottotitolo indichino chiaramente attività e zona." },
                { lead: "Il servizio principale è ben visibile?", text: "Non lo nasconda sotto lunghe introduzioni." },
                { lead: "Orari e telefono sono aggiornati?", text: "Orari sbagliati fanno perdere fiducia subito." },
                { lead: "Ogni affermazione è verificabile?", text: "Controlli descrizioni e qualifiche, soprattutto se parte da una bozza automatica." },
                { lead: "Il pulsante principale funziona su mobile?", text: "Provi a toccare chiama, indicazioni o richiesta." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partire dai dettagli che ha già",
          blocks: [
            { type: "p", text: "Se ha già un Profilo dell’attività su Google, non deve iniziare da una pagina vuota. Orari, foto, recensioni e indirizzo sono già lì." },
            { type: "p", text: "StacksGPT trasforma la Sua scheda di Google Maps in un’anteprima del sito, Le permette di chiedere modifiche con parole Sue e di controllare il risultato su telefono e computer prima di decidere se pubblicare." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "sito web aziendale, homepage, attività locale",
    },
    nl: {
      seoTitle: "Wat zet je op een zakelijke homepage? | StacksGPT",
      title: "Wat moet er op de homepage van een klein bedrijf staan?",
      metaDescription: "Lees wat bezoekers als eerste zoeken op de homepage van een lokaal bedrijf, wat u weg kunt laten en hoe u zonder omwegen een duidelijke pagina maakt.",
      deck: "Wie de website van een lokaal bedrijf bezoekt, wil zelden tien pagina’s lezen. Bezoekers willen weten wat u doet, of u in de buurt werkt en hoe ze contact opnemen.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "WAT BEZOEKERS ZOEKEN",
        leftTitle: "Eerst duidelijkheid",
        leftSub: "Diensten · Regio · Tijden · Contact",
        rightLabel: "WAT WEG KAN BLIJVEN",
        rightTitle: "Overbodige ruis",
        rightSub: "Lange verhalen · Nieuws · Pop-ups",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Een zakelijke homepage heeft maar vijf dingen nodig: wat u doet, waar u werkt, uw belangrijkste diensten, echt bewijs dat u actief bent en één duidelijke manier om contact op te nemen. U hebt geen blog of lang bedrijfsverhaal nodig om betrouwbaar over te komen. Een overzichtelijke pagina helpt mobiele bezoekers snel kiezen.",
      sections: [
        {
          id: "first-seconds",
          heading: "Waar bezoekers in de eerste seconden op letten",
          blocks: [
            { type: "p", text: "De meeste mensen die uw website openen, hebben al een concrete vraag. Ze komen via Google Maps, via een tip van iemand anders, of ze zagen uw bedrijfsnaam op een bus of gevel." },
            { type: "p", text: "Voordat ze verder scrollen, zoeken ze antwoord op drie vragen: biedt u de dienst die ze nodig hebben? Bent u open en in de buurt? Hoe kunnen ze bellen, langskomen of een aanvraag sturen? Als de bovenkant van uw pagina die antwoorden verstopt achter vage slogans, haken bezoekers af." },
          ],
        },
        {
          id: "essentials",
          heading: "Wat een lokale homepage echt nodig heeft",
          blocks: [
            { type: "p", text: "Met één goed opgebouwde pagina dekt u alles wat belangrijk is:" },
            {
              type: "ul",
              items: [
                "Een duidelijke kop: Noem uw vak en uw plaats of regio (bijvoorbeeld „Tandartspraktijk in Utrecht“ of „Loodgieter en cv-onderhoud in regio Haarlem“).",
                "Uw belangrijkste diensten op volgorde: Zet de drie tot zes meest gevraagde diensten bovenaan, met bij elke dienst een korte uitleg.",
                "Echte foto’s en reviews: Laat uw pand, team of afgerond werk zien naast recente Google-reviews.",
                "Openingstijden, adres of werkgebied: Toon uw bezoekadres, of noem uw werkgebied als u bij klanten langsgaat zonder uw privéadres te tonen.",
                "Eén duidelijke vervolgstap: Geef een knop om direct te bellen, de route te openen of een korte aanvraag te sturen.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Wat u aan het begin gerust weg kunt laten",
          blocks: [
            { type: "p", text: "Veel bedrijfswebsites blijven maanden liggen omdat ondernemers denken dat ze alles tegelijk moeten schrijven. In de praktijk leest een compacte pagina prettiger en blijft hij makkelijker actueel." },
            { type: "p", text: "Sla een blog over als u niet van plan bent regelmatig te schrijven. Ook lange achtergrondverhalen, algemene stockfoto’s en pop-ups die op een telefoonscherm in de weg zitten kunt u weglaten." },
          ],
        },
        {
          id: "consistency",
          heading: "Houd uw website en Google-vermelding gelijk",
          blocks: [
            { type: "p", text: "Uw website werkt het best als de gegevens overeenkomen met wat klanten op Google Zoeken en Google Maps zien. Gelijke namen, telefoonnummers, openingstijden en diensten voorkomen verwarring." },
            {
              type: "source",
              before: "De ",
              links: [
                { label: "SEO-startersgids van Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=nl" },
                { label: "LocalBusiness gestructureerde gegevens", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=nl" },
              ],
              between: " raadt aan pagina’s logisch in te delen voor bezoekers in plaats van zinnen vol te proppen met zoekwoorden. Met ",
              after: " kunnen zoekmachines uw tijden en adres bovendien betrouwbaar uitlezen.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Snelle controle voordat u publiceert",
          blocks: [
            { type: "p", text: "Bekijk uw homepage voor publicatie op uw eigen telefoon alsof u een nieuwe klant bent:" },
            {
              type: "ol",
              items: [
                { lead: "Ziet u zonder scrollen wat het bedrijf doet?", text: "Controleer of de kop uw dienst en regio duidelijk noemt." },
                { lead: "Staat uw belangrijkste dienst bovenaan?", text: "Verstop uw kernwerk niet onder een lange inleiding." },
                { lead: "Kloppen openingstijden en telefoonnummer?", text: "Verouderde tijden schaden direct het vertrouwen." },
                { lead: "Is elke bewering op de pagina juist?", text: "Controleer tekst en kwalificaties zelf, zeker bij een automatisch opgesteld ontwerp." },
                { lead: "Werkt de hoofdknop op uw telefoon?", text: "Tik op bellen, route of aanvraag om te testen." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Begin met de gegevens die u al hebt",
          blocks: [
            { type: "p", text: "Hebt u al een Google Bedrijfsprofiel, dan hoeft u uw homepage niet vanaf een leeg scherm op te bouwen. Uw tijden, foto’s, reviews en adres staan er al." },
            { type: "p", text: "StacksGPT zet uw Google Maps-vermelding om in een concept-homepage, laat u de tekst in uw eigen woorden aanpassen en toont het resultaat op telefoon en desktop voordat u publiceert." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "zakelijke website, homepage, lokaal bedrijf",
    },
    pt: {
      seoTitle: "O que pôr na página inicial do negócio | StacksGPT",
      title: "O que deve incluir a página inicial de uma pequena empresa?",
      metaDescription: "Saiba o que os clientes procuram primeiro na página inicial de um negócio local, o que pode deixar de fora e como publicar um site claro sem demoras.",
      deck: "Quem visita o site de um negócio local raramente quer ler dez páginas. Quer saber o que faz, se atende na sua zona e como entrar em contacto.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "O QUE OS CLIENTES PROCURAM",
        leftTitle: "Clareza primeiro",
        leftSub: "Serviços · Zona · Horário · Contacto",
        rightLabel: "O QUE PODE DEIXAR DE FORA",
        rightTitle: "Excesso de texto",
        rightSub: "Textos longos · Notícias · Pop-ups",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "A página inicial de uma pequena empresa precisa apenas de cinco elementos: o que faz, onde trabalha, os serviços principais, provas reais de atividade e uma forma clara de contacto. Não precisa de um blogue nem de textos longos para parecer credível. Uma página focada facilita a decisão no telemóvel.",
      sections: [
        {
          id: "first-seconds",
          heading: "O que os visitantes verificam nos primeiros segundos",
          blocks: [
            { type: "p", text: "A maioria das pessoas que chega ao site de um negócio local já tem uma necessidade concreta. Pode vir do Google Maps, de uma recomendação ou de ter visto a sua montra ou carrinha." },
            { type: "p", text: "Antes de deslizar a página, procura resposta a três perguntas: oferece o serviço necessário? Está aberto e perto? Como ligar, visitar ou enviar um pedido? Se o topo da página esconder essas respostas atrás de frases vagas, o visitante sai." },
          ],
        },
        {
          id: "essentials",
          heading: "O que a página inicial precisa mesmo de ter",
          blocks: [
            { type: "p", text: "Uma única página bem organizada chega para cobrir o essencial:" },
            {
              type: "ul",
              items: [
                "Um título direto: Indique o que faz e a cidade ou zona onde trabalha (por exemplo, «Clínica dentária no Porto» ou «Canalização e reparações em Lisboa»).",
                "Os serviços principais por ordem de prioridade: Liste os três a seis serviços mais procurados com uma frase simples para cada um.",
                "Fotos reais e avaliações de clientes: Mostre o espaço, a equipa ou trabalhos concluídos junto com avaliações reais do Google.",
                "Horário, morada ou área de serviço: Indique a morada onde recebe clientes ou, se se desloca, as zonas que cobre sem expor a morada de casa.",
                "Um próximo passo claro: Disponibilize um botão para ligar, abrir direções ou enviar um pedido rápido.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "O que pode deixar de fora no início",
          blocks: [
            { type: "p", text: "Muitos sites ficam meses por publicar porque os proprietários sentem que têm de escrever tudo de uma vez. Na prática, menos texto torna a página mais fácil de ler e de manter atualizada." },
            { type: "p", text: "Pode dispensar um blogue se não planeia publicar com regularidade. Também pode evitar biografias longas, fotografias genéricas de banco de imagens e janelas pop-up que atrapalham no ecrã do telemóvel." },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenha os dados alinhados entre o site e o Google",
          blocks: [
            { type: "p", text: "O site funciona melhor quando corresponde aos detalhes que os clientes já veem na Pesquisa Google e no Maps. Manter nome, telefone, horário e serviços consistentes evita dúvidas." },
            {
              type: "source",
              before: "O ",
              links: [
                { label: "Guia inicial de SEO da Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pt-PT" },
                { label: "dados estruturados LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=pt-PT" },
              ],
              between: " recomenda organizar o conteúdo para ajudar o utilizador em vez de repetir palavras-chave. Adicionar ",
              after: " também ajuda os motores de busca a ler o horário e a localização corretamente.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Verificação rápida antes de publicar",
          blocks: [
            { type: "p", text: "Antes de colocar a página online, leia-a no seu telemóvel como se fosse um cliente novo:" },
            {
              type: "ol",
              items: [
                { lead: "Percebe-se o que a empresa faz sem deslizar?", text: "Confirme se o título indica claramente o serviço e a zona." },
                { lead: "O serviço principal aparece logo no início?", text: "Não esconda o essencial debaixo de introduções longas." },
                { lead: "O horário e o telefone estão atualizados?", text: "Horários errados fazem perder confiança de imediato." },
                { lead: "Tudo o que está escrito é exato?", text: "Confirme descrições e qualificações, sobretudo se partiu de um rascunho automático." },
                { lead: "O botão principal funciona no telemóvel?", text: "Teste ligar, direções ou pedido de contacto." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Comece com os dados que já tem",
          blocks: [
            { type: "p", text: "Se já tem um Perfil da Empresa no Google, não precisa de começar de uma página em branco. O horário, as fotos, as avaliações e a morada já lá estão." },
            { type: "p", text: "O StacksGPT transforma a ficha do Google Maps num rascunho de página inicial, permite pedir alterações por palavras suas e rever o aspeto no telemóvel e no computador antes de decidir publicar." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "site empresarial, página inicial, negócio local",
    },
    pl: {
      seoTitle: "Co umieścić na stronie głównej firmy? | StacksGPT",
      title: "Co powinna zawierać strona główna małej firmy?",
      metaDescription: "Sprawdź, czego klienci szukają na stronie głównej lokalnej firmy w pierwszych sekundach, co można pominąć na starcie i jak opublikować prostą stronę.",
      deck: "Kto odwiedza stronę lokalnej firmy, rzadko chce czytać dziesięć podstron. Chce wiedzieć, czym się zajmujesz, gdzie działasz i jak się skontaktować.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "CZEGO SZUKAJĄ KLIENCI",
        leftTitle: "Najpierw konkrety",
        leftSub: "Usługi · Okolica · Godziny · Kontakt",
        rightLabel: "CO MOŻNA POMINĄĆ",
        rightTitle: "Zbędny szum",
        rightSub: "Długie eseje · Aktualności · Okienka",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Strona główna małej firmy potrzebuje tylko pięciu rzeczy: czym się zajmujesz, gdzie działasz, głównych usług, prawdziwych dowodów z pracy oraz jednego jasnego sposobu kontaktu. Nie potrzebujesz bloga ani długiej historii firmy, żeby wyglądać wiarygodnie. Przejrzysta strona ułatwia decyzję na telefonie.",
      sections: [
        {
          id: "first-seconds",
          heading: "Co odwiedzający sprawdzają w pierwszych sekundach",
          blocks: [
            { type: "p", text: "Większość osób, które trafiają na stronę lokalnej firmy, ma już konkretny problem do rozwiązania. Przychodzą z Map Google, z polecenia albo po zobaczeniu szyldu czy samochodu firmowego." },
            { type: "p", text: "Zanim przewiną stronę, szukają odpowiedzi na trzy pytania: czy oferujesz potrzebną usługę? Czy masz otwarte i działasz w okolicy? Jak zadzwonić, dojechać albo wysłać zapytanie? Jeśli góra strony chowa te informacje za ogólnymi hasłami, użytkownik wychodzi." },
          ],
        },
        {
          id: "essentials",
          heading: "Czego naprawdę potrzebuje strona główna",
          blocks: [
            { type: "p", text: "Jedna dobrze ułożona strona wystarczy, aby pokazać to, co najważniejsze:" },
            {
              type: "ul",
              items: [
                "Prosty nagłówek: Podaj nazwę usługi oraz miasto lub okolicę (na przykład „Gabinet stomatologiczny na Mokotowie” albo „Usługi hydrauliczne we Wrocławiu”).",
                "Główne usługi w kolejności od najważniejszych: Wymień trzy do sześciu najczęstszych zleceń i opisz każde jednym krótkim zdaniem.",
                "Prawdziwe zdjęcia i opinie klientów: Pokaż lokal, zespół lub wykonane prace obok aktualnych opinii z Google.",
                "Godziny otwarcia, adres lub obszar działania: Podaj adres punktu albo miejscowości, do których dojeżdżasz, bez ujawniania adresu domowego.",
                "Jeden wyraźny krok dalej: Dodaj przycisk do połączenia telefonicznego, trasy dojazdu albo krótkiego zapytania.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "Co można spokojnie pominąć na początku",
          blocks: [
            { type: "p", text: "Wiele firmowych stron miesiącami nie trafia do sieci, bo właściciele czują, że muszą napisać wszystko naraz. W praktyce krótsza strona jest wygodniejsza w czytaniu i łatwiejsza do aktualizowania." },
            { type: "p", text: "Pomiń bloga, jeśli nie planujesz regularnie pisać. Możesz też zrezygnować z długich życiorysów, przypadkowych zdjęć stockowych oraz wyskakujących okienek, które przeszkadzają na ekranie telefonu." },
          ],
        },
        {
          id: "consistency",
          heading: "Zadbaj o spójność między stroną a Google",
          blocks: [
            { type: "p", text: "Strona działa najlepiej wtedy, gdy zgadza się z informacjami widocznymi w wyszukiwarce i Mapach Google. Spójna nazwa firmy, numer telefonu, godziny i lista usług eliminują wątpliwości." },
            {
              type: "source",
              before: "",
              links: [
                { label: "Przewodnik Google dla początkujących o SEO", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pl" },
                { label: "danych strukturalnych LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=pl" },
              ],
              between: " zaleca układanie treści z myślą o użytkownikach zamiast upychania słów kluczowych. Dodanie ",
              after: " pomaga też wyszukiwarkom poprawnie odczytać godziny otwarcia i adres.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Szybkie sprawdzenie przed publikacją",
          blocks: [
            { type: "p", text: "Zanim opublikujesz stronę, przejrzyj ją na własnym telefonie jak nowy klient:" },
            {
              type: "ol",
              items: [
                { lead: "Czy bez przewijania widać, czym zajmuje się firma?", text: "Sprawdź, czy nagłówek jasno nazywa usługę i miasto." },
                { lead: "Czy najważniejsza usługa jest na górze?", text: "Nie ukrywaj głównej oferty pod długim wstępem." },
                { lead: "Czy godziny i telefon są aktualne?", text: "Nieaktualne godziny szybko podważają zaufanie." },
                { lead: "Czy każda informacja na stronie jest prawdziwa?", text: "Sprawdź opisy i uprawnienia samodzielnie, zwłaszcza gdy korzystasz z automatycznego szkicu." },
                { lead: "Czy główny przycisk działa na telefonie?", text: "Kliknij połączenie, trasę lub formularz zapytania." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Zacznij od danych, które już masz",
          blocks: [
            { type: "p", text: "Jeśli masz już Profil Firmy w Google, nie musisz zaczynać od pustej kartki. Godziny otwarcia, zdjęcia, opinie i adres już tam są." },
            { type: "p", text: "StacksGPT zamienia wizytówkę z Map Google w szkic strony głównej, pozwala poprawić tekst własnymi słowami i sprawdzić wygląd na telefonie oraz komputerze przed publikacją." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "strona firmowa, strona główna, lokalna firma",
    },
    ar: {
      seoTitle: "ماذا تضع في الصفحة الرئيسية لنشاطك؟ | StacksGPT",
      title: "ماذا يجب أن تتضمن الصفحة الرئيسية لموقع نشاط تجاري صغير؟",
      metaDescription: "ما الذي يبحث عنه العملاء أولًا في الصفحة الرئيسية لنشاط تجاري صغير، وما الذي يمكن الاستغناء عنه، وكيف تطلق صفحة واضحة دون البدء من الصفر.",
      deck: "نادرًا ما يرغب زوار موقع نشاط تجاري محلي في قراءة عشر صفحات. كل ما يريدونه هو معرفة الخدمات المقدَّمة، وهل تصل إلى منطقتهم، وكيف يتواصلون معك.",
      readTime: "قراءة في 5 دقائق",
      category: "مواقع الأنشطة التجارية المحلية",
      art: {
        leftLabel: "ما يبحث عنه الزوار",
        leftTitle: "الوضوح أولًا",
        leftSub: "الخدمات · المنطقة · الساعات · التواصل",
        rightLabel: "ما يمكن تجاوزه",
        rightTitle: "حشو زائد",
        rightSub: "نصوص طويلة · أخبار · نوافذ منبثقة",
      },
      shortAnswerLabel: "الإجابة المختصرة:",
      shortAnswer: "تحتاج الصفحة الرئيسية لنشاط تجاري صغير إلى خمسة أشياء فقط: ما يقدّمه نشاطك، والمنطقة التي يعمل فيها، وخدماته الأساسية، ودليل حقيقي على أنه نشِط، وطريقة واحدة واضحة للتواصل أو الحجز. لا حاجة إلى مدونة أو مقال طويل بعنوان «قصتنا» أو عدة صفحات حتى يبدو نشاطك موثوقًا. والبدء بصفحة مركّزة يسهّل على من يتصفح من هاتفه أن يقرر ويتواصل معك.",
      sections: [
        {
          id: "first-seconds",
          heading: "ما الذي يتحقق منه الزوار في الثواني الأولى",
          blocks: [
            { type: "p", text: "معظم من يصلون إلى موقع نشاط تجاري محلي يبحثون بالفعل عن حل. ربما نقروا على رابط من خرائط Google، أو أرسل لهم صديق رابطًا، أو كتبوا اسم نشاطك بعد أن رأوا لافتة المحل أو سيارة العمل." },
            { type: "p", text: "وقبل أن يمرّروا الصفحة كثيرًا، يحاولون الإجابة عن ثلاثة أسئلة عملية: هل تقدّمون الخدمة التي يحتاجونها تحديدًا؟ هل أنتم مفتوحون وقريبون منهم بما يكفي؟ كيف يتصلون بكم أو يزورونكم أو يرسلون استفسارًا؟ إذا أخفى أعلى الصفحة هذه الإجابات خلف شعارات مبهمة أو صور ضخمة، يغادر الزوار ويتجهون إلى النشاط التالي." },
          ],
        },
        {
          id: "essentials",
          heading: "ما تحتاجه الصفحة الرئيسية لنشاط محلي فعلًا",
          blocks: [
            { type: "p", text: "يمكنك تغطية كل ما يحتاجه العميل في صفحة واحدة مرتبة جيدًا:" },
            {
              type: "ul",
              items: [
                "عنوان رئيسي بلغة بسيطة: يذكر ما يقدّمه نشاطك والمدينة أو المنطقة التي يخدمها (مثل «عيادة أسنان للعائلة في جدة» أو «خدمات سباكة منزلية في شمال الرياض»).",
                "خدماتك الأساسية حسب الأولوية: من ثلاث إلى ست خدمات هي الأكثر طلبًا من العملاء، مع جملة قصيرة تشرح كل واحدة منها.",
                "صور حقيقية وآراء العملاء: صور لمكانك الفعلي أو فريقك أو أعمالك المنجزة، إلى جانب مراجعات حديثة على Google، ليرى الزوار أن نشاطك قائم ونشِط.",
                "ساعات العمل والموقع ومنطقة الخدمة: ساعات العمل وعنوان المحل، أو المناطق التي تغطيها إن كانت خدمتك تصل إلى العملاء في أماكنهم، دون كشف عنوان منزلك الخاص.",
                "خطوة تالية واحدة واضحة: زر اتصال مباشر، أو الاتجاهات، أو نموذج استفسار قصير، ليعرف الزوار كيف يصلون إليك بلمسة واحدة.",
              ],
            },
          ],
        },
        {
          id: "leave-out",
          heading: "ما يمكنك الاستغناء عنه في البداية",
          blocks: [
            { type: "p", text: "تبقى مواقع كثيرة لأنشطة صغيرة غير مكتملة لشهور، لأن أصحابها يشعرون أن عليهم كتابة كل شيء دفعة واحدة. والواقع أن ترك الأقسام الإضافية يجعل موقعك أسهل في القراءة وأسهل في التحديث." },
            { type: "p", text: "يمكنك الاستغناء عن مدونة للنشاط ما لم تكن هناك نية لنشر مقالات مفيدة بانتظام. ويمكنك أيضًا تجاوز السِّيَر الطويلة للمؤسسين، والصور الجاهزة التي لا تُظهر نشاطك الحقيقي، والنوافذ المنبثقة للاشتراك في النشرات البريدية التي تقاطع الزوار على شاشة الهاتف الصغيرة." },
          ],
        },
        {
          id: "consistency",
          heading: "الحفاظ على دقة بياناتك بين موقعك وGoogle",
          blocks: [
            { type: "p", text: "يحقق موقعك أفضل نتيجة عندما يطابق المعلومات التي يراها العملاء بالفعل في بحث Google وخرائط Google. فتوحيد اسم النشاط ورقم الهاتف وساعات العمل والخدمات يمنع الالتباس عندما يتحقق أحدهم من المكانين." },
            {
              type: "source",
              before: "يركّز ",
              links: [
                { label: "دليل Google لتحسين محركات البحث (SEO) للمبتدئين", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en" },
                { label: "البيانات المنظَّمة LocalBusiness", href: "https://developers.google.com/search/docs/appearance/structured-data/local-business?hl=en" },
              ],
              between: " على تنظيم الصفحات حول معلومات واضحة ومفيدة للزوار بدلًا من حشو الكلمات المفتاحية، كما أن إضافة ",
              after: " تساعد محركات البحث على قراءة ساعات العمل والعنوان وبيانات التواصل بشكل موثوق.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "مراجعة سريعة قبل النشر",
          blocks: [
            { type: "p", text: "قبل نشر الصفحة الرئيسية، اقرأها على هاتفك بعين عميل يزورها لأول مرة:" },
            {
              type: "ol",
              items: [
                { lead: "هل يتضح ما يقدّمه النشاط دون تمرير الصفحة؟", text: "يجب أن يذكر العنوان الرئيسي والعنوان الفرعي الخدمة والمنطقة بوضوح." },
                { lead: "هل من السهل رؤية الخدمة الأهم؟", text: "مكان عملك الأساسي قرب أعلى الصفحة، لا تحت مقدمة طويلة." },
                { lead: "هل ساعات العمل ورقم الهاتف محدَّثة؟", text: "الساعات القديمة من أسرع الطرق لفقدان ثقة العميل." },
                { lead: "هل كل معلومة في الصفحة صحيحة ويمكنك الالتزام بها؟", text: "من المهم مراجعة أوصاف الخدمات والمؤهلات وبيانات التواصل بنفسك، خاصة إذا كانت البداية من مسودة مُنشأة تلقائيًا." },
                { lead: "هل يعمل الزر الرئيسي على الهاتف؟", text: "جرّب زر الاتصال أو الاتجاهات أو الاستفسار بنفسك للتأكد من أنه يفتح بشكل سليم." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "البداية من البيانات المتوفرة لديك",
          blocks: [
            { type: "p", text: "إذا كان لديك ملف نشاط تجاري على Google، فلا حاجة إلى كتابة صفحتك الرئيسية من صفحة فارغة. ساعات عملك وصورك ومراجعاتك وعنوانك موجودة هناك بالفعل." },
            { type: "p", text: "يحوّل StacksGPT صفحة نشاطك على خرائط Google إلى مسودة صفحة رئيسية، ويتيح لك تعديل النص بلغة بسيطة، ومعاينة شكلها على الهاتف والكمبيوتر قبل اتخاذ قرار النشر." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "موقع نشاط تجاري صغير، مراجعة الصفحة الرئيسية، نشاط تجاري محلي",
    },
  },

  "should-you-show-prices-on-your-website": {
    en: {
      seoTitle: "Should You Show Prices on Your Website? | StacksGPT",
      title: "Should You Show Prices on Your Small Business Website?",
      metaDescription: "See when showing prices helps small service businesses, when starting rates or ranges work better, and how to avoid wasting time on the wrong enquiries.",
      deck: "Many service businesses leave prices off their website because every job is slightly different. Here is when showing numbers helps, and what to write when you cannot quote a flat rate.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "FIXED SERVICES",
        leftTitle: "Clear flat prices",
        leftSub: "Check-ups · Haircuts · Standard visits",
        rightLabel: "CUSTOM WORK",
        rightTitle: "Ranges & starting rates",
        rightSub: "From $X · Typical range · Cost drivers",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "For most local service businesses, showing at least a starting price or typical range is better than hiding prices completely. When visitors see no numbers at all, they often assume you are out of their budget or call just to ask what you charge. If your work varies by job, explain what affects the final quote so expectations are clear before anyone books.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Why hiding prices often backfires",
          blocks: [
            { type: "p", text: "Many owners leave prices off their site because they do not want to scare people away or lock themselves into a number before seeing the job. In practice, saying “Call for a quote” for everything creates two common headaches." },
            { type: "p", text: "First, you spend time answering phone calls and emails from people whose budget is nowhere near what the job costs. Second, visitors comparing two local providers on their phone often choose the one that gives them a clear ballpark, because it feels more straightforward and saves them a phone call." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "When fixed prices make sense—and when they do not",
          blocks: [
            { type: "p", text: "Fixed prices work best when the time and materials are predictable. A standard dental check-up, a 50-minute therapy session, a haircut, or a routine boiler service can usually be listed with a clear fee." },
            { type: "p", text: "Fixed prices do not work well when the scope changes dramatically from one customer to the next—such as home renovations, interior design projects, emergency plumbing repairs, or multi-stage legal work. Publishing a single flat price on custom work risks either underquoting yourself or frustrating a customer when the real estimate comes back higher." },
          ],
        },
        {
          id: "alternatives",
          heading: "Practical ways to show pricing for custom work",
          blocks: [
            { type: "p", text: "You do not have to choose between an exact price list and total silence. Three middle-ground options work well for custom local services:" },
            {
              type: "ul",
              items: [
                "“Starting from” prices: Give a clear floor for a standard service (for example, “Initial consultation from £80” or “Full-room design starting at $1,200”), so visitors know your baseline before enquiring.",
                "Typical price ranges: Share what most customers end up paying for a common job, along with one sentence explaining why a project lands at the lower or higher end.",
                "What is included in a quote: If you genuinely cannot list numbers, state clearly what your estimate covers—such as an on-site visit, call-out fee, or free initial 15-minute call—so visitors know what happens next.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Keep prices consistent across your website and Google",
          blocks: [
            { type: "p", text: "If you list prices on your website, make sure they match any service prices you add to your Google Business Profile, and review them whenever your rates change." },
            {
              type: "source",
              before: "Google’s ",
              links: [{ label: "guidelines for representing your business", href: "https://support.google.com/business/answer/3038177?hl=en" }],
              after: " require business information to stay accurate and reflect your real-world offering. If you are not ready to maintain detailed pricing in two places, keep your Google profile focused on your core services and use your website to explain ranges and how quotes work.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "How to decide for your business",
          blocks: [
            { type: "p", text: "Use this quick checklist to pick the right approach for your homepage:" },
            {
              type: "ol",
              items: [
                { lead: "Do you offer repeatable, fixed-length services?", text: "List the exact price next to each one." },
                { lead: "Do jobs share a common starting point?", text: "Use “Starting from” pricing for your main packages." },
                { lead: "Does every job depend on size, materials, or urgency?", text: "Give a typical range and list the two or three factors that change the cost." },
                { lead: "Is a site visit or diagnosis required first?", text: "State whether the initial visit or quote is free or carries a fixed call-out fee." },
                { lead: "Can you keep the numbers updated?", text: "Only publish prices you are willing to review when your costs change." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start with clear service copy you control",
          blocks: [
            { type: "p", text: "Deciding what to share about pricing is really about saving time—both for your customers and for yourself. Clear expectations lead to better-informed calls and fewer dead-end enquiries." },
            { type: "p", text: "If you want a simple place to test your service descriptions and pricing notes, StacksGPT turns your Google Maps listing into an editable website preview where you can adjust your wording in plain language and review it before publishing." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "small-business website, service pricing, local business",
    },
    de: {
      seoTitle: "Preise auf der Website zeigen oder nicht? | StacksGPT",
      title: "Sollten Sie Preise auf Ihrer Firmenwebsite zeigen?",
      metaDescription: "Wann feste Preise lokalen Dienstleistern helfen, wann Preisspannen oder „ab“-Preise besser passen und wie Sie unpassende Anfragen im Alltag vermeiden.",
      deck: "Viele Dienstleister lassen Preise auf ihrer Website weg, weil jeder Auftrag etwas anders ist. Wann konkrete Zahlen helfen – und was Sie schreiben können, wenn ein Festpreis nicht passt.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "FESTE LEISTUNGEN",
        leftTitle: "Klare Festpreise",
        leftSub: "Kontrolle · Haarschnitt · Standardtermin",
        rightLabel: "INDIVIDUELLE PROJEKTE",
        rightTitle: "Spannen & Ab-Preise",
        rightSub: "Ab X € · Typische Spanne · Faktoren",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Für die meisten lokalen Dienstleister ist ein Startpreis oder eine typische Preisspanne besser, als gar keine Zahlen zu nennen. Sehen Besucher überhaupt keinen Preis, vermuten sie oft höhere Kosten oder rufen nur an, um nach dem Tarif zu fragen. Bei individuellen Aufträgen reicht ein kurzer Hinweis darauf, wovon der Endpreis abhängt.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Warum fehlende Preise oft nach hinten losgehen",
          blocks: [
            { type: "p", text: "Viele Inhaber verzichten auf Preisangaben, weil sie niemanden abschrecken oder sich vor einer Besichtigung nicht festlegen wollen. In der Praxis führt ein pauschales „Preis auf Anfrage“ oft zu zwei Problemen." },
            { type: "p", text: "Erstens kostet es Zeit, Anfragen von Interessenten zu beantworten, deren Budget weit unter Ihren Kosten liegt. Zweitens entscheiden sich Besucher auf dem Smartphone häufig für den Anbieter, der zumindest eine grobe Orientierung gibt – weil das verlässlicher wirkt und einen Anruf spart." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Wann Festpreise sinnvoll sind – und wann nicht",
          blocks: [
            { type: "p", text: "Feste Preise passen immer dann, wenn Zeitaufwand und Material gut planbar sind. Eine Standard-Kontrolluntersuchung, eine 50-minütige Beratungssitzung, ein Haarschnitt oder eine jährliche Wartung lassen sich meist klar auspreisen." },
            { type: "p", text: "Weniger geeignet sind Festpreise, wenn der Umfang stark schwankt – etwa bei Renovierungen, Innenarchitektur, akuten Reparaturen oder komplexer Beratung. Ein fester Pauschalpreis führt bei individuellen Projekten schnell zu Missverständnissen, wenn der tatsächliche Aufwand höher liegt." },
          ],
        },
        {
          id: "alternatives",
          heading: "Praktische Alternativen für individuelle Leistungen",
          blocks: [
            { type: "p", text: "Sie müssen sich nicht zwischen einer starren Preisliste und völligem Schweigen entscheiden. Drei Zwischenlösungen funktionieren im Alltag gut:" },
            {
              type: "ul",
              items: [
                "„Ab“-Preise: Nennen Sie einen klaren Einstieg für eine Standardleistung (zum Beispiel „Erstberatung ab 80 €“ oder „Raumkonzept ab 1.200 €“), damit Besucher Ihren Rahmen kennen.",
                "Typische Preisspannen: Geben Sie an, was die meisten Kunden für einen gängigen Auftrag zahlen, und erklären Sie in einem Satz, wodurch der Preis steigt oder sinkt.",
                "Was ein Angebot umfasst: Wenn sich wirklich keine Zahlen nennen lassen, beschreiben Sie klar, was der erste Schritt beinhaltet – etwa ein kostenloses 15-Minuten-Gespräch oder eine kostenpflichtige Anfahrt zur Einschätzung vor Ort.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Preise zwischen Website und Google stimmig halten",
          blocks: [
            { type: "p", text: "Wenn Sie Preise auf Ihrer Website nennen, sollten sie mit etwaigen Leistungsangaben in Ihrem Google Unternehmensprofil übereinstimmen." },
            {
              type: "source",
              before: "Die ",
              links: [{ label: "Richtlinien zur Unternehmensdarstellung von Google", href: "https://support.google.com/business/answer/3038177?hl=de" }],
              after: " verlangen, dass hinterlegte Informationen aktuell und zutreffend bleiben. Wenn Sie keine detaillierten Preise an zwei Stellen pflegen möchten, halten Sie Ihr Google-Profil auf die Hauptleistungen beschränkt und erklären Sie Preisspannen auf Ihrer Website.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "So treffen Sie die Entscheidung für Ihren Betrieb",
          blocks: [
            { type: "p", text: "Mit dieser kurzen Checkliste wählen Sie das passende Modell:" },
            {
              type: "ol",
              items: [
                { lead: "Bieten Sie wiederkehrende Leistungen mit festem Ablauf an?", text: "Zeigen Sie den genauen Preis direkt daneben." },
                { lead: "Haben Ihre Aufträge einen gemeinsamen Einstieg?", text: "Nutzen Sie „Ab“-Preise für Ihre wichtigsten Pakete." },
                { lead: "Hängt jeder Auftrag von Fläche, Material oder Dringlichkeit ab?", text: "Nennen Sie eine übliche Spanne und zwei bis drei Einflussfaktoren." },
                { lead: "Ist zuerst ein Termin vor Ort nötig?", text: "Schreiben Sie klar, ob die Ersteinschätzung kostenlos ist oder eine Pauschale kostet." },
                { lead: "Können Sie die Zahlen aktuell halten?", text: "Veröffentlichen Sie nur Preise, die Sie bei Kostenänderungen auch anpassen." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Mit klaren Leistungstexten starten, die Sie selbst steuern",
          blocks: [
            { type: "p", text: "Bei der Frage nach Preisen geht es vor allem darum, Zeit zu sparen – für Ihre Kunden und für Sie selbst. Klare Erwartungen führen zu passenderen Anfragen." },
            { type: "p", text: "Wenn Sie Ihre Leistungsbeschreibungen und Preishinweise einfach ausprobieren möchten, erstellt StacksGPT aus Ihrem Google-Maps-Eintrag eine bearbeitbare Website-Vorschau, deren Texte Sie in eigenen Worten anpassen können, bevor Sie veröffentlichen." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Firmenwebsite, Preisangaben, lokales Unternehmen",
    },
    fr: {
      seoTitle: "Afficher ses prix sur son site web ? | StacksGPT",
      title: "Faut-il afficher vos prix sur le site web de votre entreprise ?",
      metaDescription: "Découvrez quand l’affichage des prix aide une entreprise de services, quand privilégier des tarifs de départ ou fourchettes et comment éviter les malentendus.",
      deck: "Beaucoup d’entreprises de services n’affichent aucun tarif parce que chaque intervention est différente. Voici quand donner des chiffres aide vraiment — et quoi écrire lorsque le sur-mesure s’impose.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "PRESTATIONS FIXES",
        leftTitle: "Tarifs clairs",
        leftSub: "Bilan · Coupe · Séance standard",
        rightLabel: "SUR MESURE",
        rightTitle: "Fourchettes & dès X €",
        rightSub: "À partir de · Ordre de prix · Critères",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Pour la plupart des services locaux, afficher au moins un tarif de départ ou une fourchette indicative vaut mieux que de ne rien indiquer du tout. Sans repère, les visiteurs supposent souvent que c’est hors budget ou appellent uniquement pour connaître vos tarifs. Si le coût varie, expliquez simplement ce qui fait évoluer le devis.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Pourquoi cacher ses prix se retourne souvent contre vous",
          blocks: [
            { type: "p", text: "Beaucoup de dirigeants évitent d’afficher leurs tarifs par crainte de faire fuir des clients ou de s’engager avant d’avoir vu la demande. En pratique, la mention « Sur devis uniquement » crée deux problèmes fréquents." },
            { type: "p", text: "D’abord, vous passez du temps à répondre à des personnes dont le budget ne correspond pas du tout à la prestation. Ensuite, sur téléphone, un visiteur qui compare deux professionnels choisit souvent celui qui donne un ordre de grandeur clair, car cela évite un appel inutile." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Quand le prix fixe fonctionne — et quand il ne convient pas",
          blocks: [
            { type: "p", text: "Un tarif fixe est adapté lorsque le temps et les fournitures sont prévisibles. Un contrôle dentaire standard, une séance de 50 minutes, une coupe de cheveux ou un entretien courant peuvent afficher un prix clair." },
            { type: "p", text: "À l’inverse, le prix fixe ne convient pas lorsque l’ampleur varie fortement d’un client à l’autre — comme une rénovation, un projet d’architecture d’intérieur, un dépannage complexe ou un accompagnement juridique. Donner un montant unique dans ce cas risque de créer de fausses attentes." },
          ],
        },
        {
          id: "alternatives",
          heading: "Des solutions pratiques pour les prestations sur mesure",
          blocks: [
            { type: "p", text: "Vous n’avez pas à choisir entre une grille rigide et le silence complet. Trois approches simples fonctionnent bien pour les services locaux :" },
            {
              type: "ul",
              items: [
                "Le tarif « à partir de » : Indiquez un seuil clair pour une prestation type (par exemple « Première consultation à partir de 80 € » ou « Étude d’une pièce à partir de 1 200 € »), afin de situer votre niveau de prix.",
                "Des fourchettes habituelles : Donnez l’ordre de prix constaté pour un chantier courant, suivi d’une phrase expliquant ce qui fait varier le montant.",
                "Ce que comprend le devis : Si aucun chiffre n’est réaliste à l’avance, précisez comment démarre la demande — par exemple un appel de 15 minutes gratuit ou un déplacement facturé pour diagnostic.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Garder vos tarifs cohérents entre votre site et Google",
          blocks: [
            { type: "p", text: "Si vous publiez des prix sur votre site, veillez à ce qu’ils correspondent aux tarifs éventuellement renseignés sur votre fiche d’établissement Google." },
            {
              type: "source",
              before: "Les ",
              links: [{ label: "règles de présentation de Google", href: "https://support.google.com/business/answer/3038177?hl=fr" }],
              after: " exigent des informations exactes et à jour. Si vous préférez éviter de mettre à jour des montants à deux endroits, gardez votre fiche Google centrée sur vos services principaux et détaillez vos fourchettes sur votre site.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Comment choisir pour votre activité",
          blocks: [
            { type: "p", text: "Utilisez cette liste rapide pour trancher :" },
            {
              type: "ol",
              items: [
                { lead: "Vos prestations ont-elles une durée et un contenu fixes ?", text: "Affichez le tarif exact en face de chaque service." },
                { lead: "Vos projets partent-ils d’une base commune ?", text: "Utilisez la mention « À partir de » pour vos formules principales." },
                { lead: "Chaque intervention dépend-elle de la surface, des matériaux ou de l’urgence ?", text: "Indiquez une fourchette réaliste et deux ou trois facteurs qui influencent le prix." },
                { lead: "Une visite sur place est-elle indispensable ?", text: "Précisez si le déplacement ou le devis initial est gratuit ou facturé." },
                { lead: "Pouvez-vous tenir ces chiffres à jour ?", text: "Ne publiez que les tarifs que vous pensez actualiser lorsque vos coûts évoluent." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partir d’une présentation claire de vos services",
          blocks: [
            { type: "p", text: "Choisir quoi afficher côté tarifs sert avant tout à faire gagner du temps à vos clients et à vous-même. Des attentes claires mènent à des demandes plus pertinentes." },
            { type: "p", text: "Si vous souhaitez tester la présentation de vos services et de vos tarifs, StacksGPT transforme votre fiche Google Maps en aperçu de site modifiable dans vos propres mots avant toute publication." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "site web d’entreprise, tarification, entreprise locale",
    },
    es: {
      seoTitle: "¿Mostrar precios en la web del negocio? | StacksGPT",
      title: "¿Conviene mostrar precios en la web de su pequeño negocio?",
      metaDescription: "Sepa cuándo conviene mostrar precios en la web de un negocio de servicios, cuándo usar tarifas orientativas y cómo evitar consultas que no encajan.",
      deck: "Muchos negocios de servicios omiten los precios en su web porque cada trabajo es distinto. Aquí verá cuándo ayuda mostrar cifras y qué escribir cuando no puede dar una tarifa cerrada.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "SERVICIOS FIJOS",
        leftTitle: "Tarifas claras",
        leftSub: "Revisión · Corte · Sesión estándar",
        rightLabel: "TRABAJOS A MEDIDA",
        rightTitle: "Rangos y desde X €",
        rightSub: "Desde · Rango habitual · Factores",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Para la mayoría de los negocios locales de servicios, mostrar al menos un precio inicial o un rango orientativo funciona mejor que ocultar cualquier cifra. Cuando no ven ningún precio, muchos visitantes asumen que será más caro o llaman solo para preguntar cuánto cuesta. Si cada trabajo varía, explique qué factores determinan el presupuesto final.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Por qué ocultar los precios suele jugar en contra",
          blocks: [
            { type: "p", text: "Muchos propietarios prefieren no publicar tarifas para no ahuyentar a posibles clientes ni comprometerse antes de ver el encargo. En la práctica, poner «Consultar precio» en todo suele generar dos inconvenientes." },
            { type: "p", text: "Por un lado, dedica tiempo a responder llamadas y correos de personas cuyo presupuesto está lejos de su tarifa real. Por otro, quien compara dos negocios desde el móvil suele contactar primero con el que da una referencia clara, porque transmite transparencia y ahorra una llamada." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Cuándo funcionan los precios cerrados y cuándo no",
          blocks: [
            { type: "p", text: "Un precio fijo tiene sentido cuando el tiempo y los materiales son previsibles. Una revisión dental básica, una sesión de 50 minutos, un corte de pelo o un mantenimiento estándar pueden llevar una tarifa concreta." },
            { type: "p", text: "En cambio, el precio cerrado no funciona bien cuando el alcance cambia mucho de un cliente a otro —como reformas, diseño de interiores, averías urgentes o asuntos legales complejos. Dar una cifra única en trabajos a medida puede generar malentendidos si luego el presupuesto real es mayor." },
          ],
        },
        {
          id: "alternatives",
          heading: "Alternativas prácticas para trabajos a medida",
          blocks: [
            { type: "p", text: "No tiene por qué elegir entre una lista rígida y el silencio total. Tres fórmulas intermedias funcionan muy bien en servicios locales:" },
            {
              type: "ul",
              items: [
                "Precios «desde»: Indique una base clara para un servicio habitual (por ejemplo, «Primera consulta desde 80 €» o «Diseño de estancia desde 1.200 €»), para situar al cliente antes de escribirle.",
                "Rangos orientativos: Muestre lo que suelen costar la mayoría de los encargos similares y añada una frase explicando qué encarece o abarata el trabajo.",
                "Qué incluye el presupuesto: Si es imposible dar cifras previas, explique cómo funciona el primer paso —por ejemplo, si la visita técnica tiene coste o si ofrece una llamada inicial gratuita de 15 minutos.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenga la coherencia entre su web y Google",
          blocks: [
            { type: "p", text: "Si publica precios en su sitio web, asegúrese de que coincidan con los importes que haya añadido en su Perfil de Empresa de Google." },
            {
              type: "source",
              before: "Las ",
              links: [{ label: "directrices de representación de Google", href: "https://support.google.com/business/answer/3038177?hl=es" }],
              after: " exigen que la información sea veraz y esté actualizada. Si no quiere mantener precios detallados en dos sitios, deje su ficha de Google centrada en sus servicios principales y utilice la web para explicar rangos y condiciones.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Cómo decidir para su negocio",
          blocks: [
            { type: "p", text: "Use esta lista breve para elegir el enfoque adecuado:" },
            {
              type: "ol",
              items: [
                { lead: "¿Ofrece servicios repetibles con duración fija?", text: "Muestre el precio exacto junto a cada uno." },
                { lead: "¿Sus proyectos parten de una base común?", text: "Use precios «Desde» en sus opciones principales." },
                { lead: "¿Depende cada trabajo de metros, materiales o urgencia?", text: "Dé un rango orientativo y mencione dos o tres factores que influyen en el coste." },
                { lead: "¿Hace falta revisar el caso antes?", text: "Indique si la visita o valoración inicial es gratuita o tiene tarifa fija." },
                { lead: "¿Podrá mantener las cifras al día?", text: "Publique solo precios que esté dispuesto a revisar cuando cambien sus costes." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Empiece con textos de servicios claros bajo su control",
          blocks: [
            { type: "p", text: "Decidir qué mostrar sobre precios consiste en ahorrar tiempo, tanto a sus clientes como a usted. Unas expectativas claras generan consultas mejor informadas." },
            { type: "p", text: "Si quiere probar cómo presentar sus servicios y notas de tarifas, StacksGPT convierte su ficha de Google Maps en una vista previa editable donde puede ajustar el texto con sus propias palabras antes de publicar." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "web para negocios, precios, negocio local",
    },
    it: {
      seoTitle: "Mostrare i prezzi sul sito aziendale? | StacksGPT",
      title: "Conviene mostrare i prezzi sul sito di una piccola impresa?",
      metaDescription: "Scopra quando indicare i prezzi aiuta una piccola impresa di servizi, quando usare tariffe di partenza o fasce di costo e come evitare richieste fuori budget.",
      deck: "Molte attività di servizi non mostrano i prezzi sul sito perché ogni lavoro è diverso. Ecco quando indicare le cifre aiuta davvero e cosa scrivere quando un preventivo fisso non è possibile.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "SERVIZI STANDARD",
        leftTitle: "Prezzi fissi chiari",
        leftSub: "Controllo · Taglio · Seduta standard",
        rightLabel: "LAVORI SU MISURA",
        rightTitle: "Fasce e «a partire da»",
        rightSub: "Da X € · Fascia media · Fattori",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Per la maggior parte delle attività locali, mostrare almeno un prezzo di partenza o una fascia indicativa è meglio che nascondere tutto. Senza riferimenti, molti visitatori pensano che il costo sia troppo alto o chiamano solo per chiedere il prezzo. Se ogni lavoro varia, spieghi in breve cosa incide sul preventivo finale.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Perché nascondere i prezzi spesso si ritorce contro",
          blocks: [
            { type: "p", text: "Molti titolari evitano di indicare le tariffe per timore di spaventare i clienti o di vincolarsi prima di vedere il lavoro. In pratica, scrivere «Prezzo su richiesta» ovunque crea spesso due problemi." },
            { type: "p", text: "Primo, fa perdere tempo a rispondere a richieste con un budget molto lontano dai Suoi costi reali. Secondo, chi confronta due attività dallo smartphone sceglie spesso chi dà almeno un’idea di spesa, perché appare più trasparente ed evita una telefonata." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Quando funzionano i prezzi fissi e quando no",
          blocks: [
            { type: "p", text: "Un prezzo fisso è adatto quando tempo e materiali sono prevedibili. Una visita dentistica di controllo, una seduta da 50 minuti, un taglio di capelli o una manutenzione standard possono avere una tariffa chiara." },
            { type: "p", text: "Non funziona invece quando l’impegno cambia molto da un caso all’altro — come ristrutturazioni, interior design, riparazioni urgenti o consulenze articolate. Mettere un prezzo unico su lavori su misura rischia di creare aspettative sbagliate." },
          ],
        },
        {
          id: "alternatives",
          heading: "Soluzioni pratiche per lavori su misura",
          blocks: [
            { type: "p", text: "Non deve scegliere tra un listino rigido e il silenzio totale. Tre soluzioni intermedie funzionano bene per i servizi locali:" },
            {
              type: "ul",
              items: [
                "Prezzi «a partire da»: Indichi una soglia chiara per un servizio base (ad esempio «Prima consulenza a partire da 80 €» o «Progetto stanza a partire da 1.200 €»), così chi legge conosce il punto di partenza.",
                "Fasce di prezzo tipiche: Indichi quanto spendono in media i clienti per un intervento comune, aggiungendo una frase sui fattori che fanno salire o scendere la cifra.",
                "Cosa include il preventivo: Se non può indicare numeri in anticipo, spieghi chiaramente come funziona il primo contatto — ad esempio se il sopralluogo è gratuito o prevede un diritto di chiamata.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenere i prezzi coerenti tra sito e Google",
          blocks: [
            { type: "p", text: "Se pubblica dei prezzi sul sito, si assicuri che corrispondano a quelli eventualmente inseriti nel Profilo dell’attività su Google." },
            {
              type: "source",
              before: "Le ",
              links: [{ label: "norme di Google sulla rappresentazione dell’attività", href: "https://support.google.com/business/answer/3038177?hl=it" }],
              after: " richiedono dati corretti e aggiornati. Se preferisce non aggiornare i prezzi in due posti diversi, lasci sulla scheda Google i servizi principali e usi il sito per spiegare fasce di costo e modalità di preventivo.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Come decidere per la Sua attività",
          blocks: [
            { type: "p", text: "Usi questa breve lista per scegliere l’approccio giusto:" },
            {
              type: "ol",
              items: [
                { lead: "Offre servizi ripetibili e di durata fissa?", text: "Indichi il prezzo esatto accanto a ciascuno." },
                { lead: "I lavori hanno una base comune?", text: "Usi formule «A partire da» per i pacchetti principali." },
                { lead: "Ogni incarico dipende da dimensioni, materiali o urgenza?", text: "Indichi una fascia orientativa e due o tre elementi che cambiano il costo." },
                { lead: "Serve prima un sopralluogo o una diagnosi?", text: "Specifichi se la prima uscita è gratuita o a tariffa fissa." },
                { lead: "Riesce a tenere i numeri aggiornati?", text: "Pubblichi solo prezzi che intende rivedere quando cambiano i costi." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partire da testi chiari che controlla Lei",
          blocks: [
            { type: "p", text: "Decidere cosa mostrare sui prezzi serve soprattutto a risparmiare tempo, sia ai clienti sia a Lei. Aspettative chiare portano richieste più adatte." },
            { type: "p", text: "Se vuole provare come presentare i Suoi servizi e le note sui prezzi, StacksGPT trasforma la Sua scheda di Google Maps in un’anteprima modificabile con parole Sue prima di decidere se pubblicare." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "sito web aziendale, prezzi servizi, attività locale",
    },
    nl: {
      seoTitle: "Prijzen tonen op je zakelijke website? | StacksGPT",
      title: "Moet u prijzen tonen op de website van uw bedrijf?",
      metaDescription: "Lees wanneer vaste prijzen lokale dienstverleners helpen, wanneer vanaf-prijzen of richtprijzen beter werken en hoe u onnodige aanvragen voorkomt.",
      deck: "Veel dienstverleners zetten geen prijzen op hun website omdat elke klus anders is. Wanneer bedragen juist helpen — en wat u kunt schrijven als een vaste prijs niet past.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "STANDAARDDIENSTEN",
        leftTitle: "Duidelijke vaste prijs",
        leftSub: "Controle · Knipbeurt · Sessie",
        rightLabel: "MAATWERK",
        rightTitle: "Richt- en vanaf-prijzen",
        rightSub: "Vanaf € X · Bandbreedte · Factoren",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Voor de meeste lokale dienstverleners werkt het beter om minstens een vanaf-prijs of richtprijs te noemen dan om helemaal niets te tonen. Zien bezoekers geen enkel bedrag, dan schatten ze de kosten vaak hoger in of bellen ze alleen om naar de prijs te vragen. Varieert het werk per klant, leg dan kort uit wat de uiteindelijke offerte bepaalt.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Waarom prijzen verbergen vaak tegen u werkt",
          blocks: [
            { type: "p", text: "Veel ondernemers laten prijzen weg omdat ze niemand willen afschrikken of zich niet vooraf willen vastleggen. In de praktijk zorgt „Prijs op aanvraag“ vaak voor twee nadelen." },
            { type: "p", text: "Ten eerste kost het tijd om aanvragen te beantwoorden van mensen met een budget dat niet aansluit. Ten tweede kiezen mobiele bezoekers die twee bedrijven vergelijken vaak voor degene die wél een richtlijn geeft, omdat dat duidelijker voelt en een telefoontje scheelt." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Wanneer vaste prijzen werken — en wanneer niet",
          blocks: [
            { type: "p", text: "Een vaste prijs werkt goed als tijd en materiaal voorspelbaar zijn. Een standaard controle, een sessie van 50 minuten, een knipbeurt of regulier onderhoud kunt u prima met een vast tarief tonen." },
            { type: "p", text: "Vaste prijzen werken minder goed als de omvang sterk verschilt — zoals verbouwingen, interieurontwerp, spoedreparaties of uitgebreid advieswerk. Eén vast bedrag wekt bij maatwerk snel verkeerde verwachtingen." },
          ],
        },
        {
          id: "alternatives",
          heading: "Praktische alternatieven voor maatwerk",
          blocks: [
            { type: "p", text: "U hoeft niet te kiezen tussen een strakke prijslijst en totale stilte. Drie tussenvormen werken goed voor lokale bedrijven:" },
            {
              type: "ul",
              items: [
                "Vanaf-prijzen: Geef een duidelijke ondergrens voor een veelgevraagde dienst (bijvoorbeeld „Eerste consult vanaf € 80“ of „Kamerontwerp vanaf € 1.200“), zodat bezoekers weten waar ze ongeveer aan toe zijn.",
                "Gebruikelijke prijsbandbreedtes: Noem wat de meeste klanten gemiddeld betalen voor een standaardklus, met één zin over wat de prijs hoger of lager maakt.",
                "Wat een offerte inhoudt: Als vooraf echt geen bedrag te geven is, leg dan uit hoe de eerste stap werkt — zoals een gratis kennismaking van 15 minuten of een vast voorrijtarief voor een opname.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Houd prijzen gelijk tussen uw website en Google",
          blocks: [
            { type: "p", text: "Zet u prijzen op uw website, zorg dan dat ze kloppen met eventuele dienstprijzen op uw Google Bedrijfsprofiel." },
            {
              type: "source",
              before: "Volgens de ",
              links: [{ label: "richtlijnen van Google voor uw bedrijfsvermelding", href: "https://support.google.com/business/answer/3038177?hl=nl" }],
              after: " moeten gegevens actueel en juist zijn. Wilt u geen gedetailleerde tarieven op twee plekken bijhouden, houd dan op Google alleen uw hoofddiensten aan en leg prijsbandbreedtes uit op uw website.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Hoe u kiest voor uw bedrijf",
          blocks: [
            { type: "p", text: "Gebruik deze korte checklist om de juiste vorm te kiezen:" },
            {
              type: "ol",
              items: [
                { lead: "Biedt u vaste, herhaalbare diensten aan?", text: "Zet de exacte prijs naast elke dienst." },
                { lead: "Hebben opdrachten een vast startpunt?", text: "Gebruik „Vanaf“-prijzen bij uw hoofdpakketten." },
                { lead: "Hangt elke klus af van oppervlakte, materiaal of spoed?", text: "Geef een richtprijs en noem twee of drie factoren die de prijs bepalen." },
                { lead: "Is eerst een bezoek op locatie nodig?", text: "Vermeld duidelijk of een eerste inspectie gratis is of een vast tarief heeft." },
                { lead: "Kunt u de bedragen actueel houden?", text: "Publiceer alleen prijzen die u aanpast zodra uw kosten veranderen." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Begin met duidelijke dienstteksten in eigen hand",
          blocks: [
            { type: "p", text: "Nadenken over prijzen gaat vooral over tijd besparen — voor uw klanten en voor uzelf. Duidelijke verwachtingen leveren betere aanvragen op." },
            { type: "p", text: "Wilt u eenvoudig testen hoe uw diensten en prijsuitleg overkomen, dan maakt StacksGPT van uw Google Maps-vermelding een bewerkbaar website-voorbeeld dat u in uw eigen woorden kunt aanpassen voordat u publiceert." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "zakelijke website, prijsinformatie, lokaal bedrijf",
    },
    pt: {
      seoTitle: "Mostrar preços no site da empresa? | StacksGPT",
      title: "Deve mostrar preços no site da sua pequena empresa?",
      metaDescription: "Saiba quando mostrar preços ajuda um negócio local de serviços, quando usar valores base ou intervalos e como evitar pedidos fora do seu orçamento.",
      deck: "Muitas empresas de serviços não colocam preços no site porque cada trabalho é diferente. Veja quando mostrar valores ajuda — e o que escrever quando não pode dar um preço fechado.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "SERVIÇOS FIXOS",
        leftTitle: "Preços claros",
        leftSub: "Consulta · Corte · Sessão padrão",
        rightLabel: "TRABALHO À MEDIDA",
        rightTitle: "Intervalos e desde X €",
        rightSub: "Desde · Valor médio · Fatores",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "Para a maioria dos negócios locais de serviços, mostrar pelo menos um preço inicial ou intervalo habitual é melhor do que esconder todos os valores. Sem qualquer referência, muitos visitantes assumem que é demasiado caro ou ligam apenas para perguntar quanto custa. Se o valor varia consoante o trabalho, explique em poucas palavras o que influencia o orçamento.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Porque esconder os preços costuma jogar contra si",
          blocks: [
            { type: "p", text: "Muitos proprietários evitam mostrar tarifas por receio de afastar clientes ou de se comprometerem antes de avaliar o pedido. Na prática, escrever «Preço sob consulta» em tudo gera dois problemas comuns." },
            { type: "p", text: "Primeiro, gasta tempo a responder a pedidos cujo orçamento está longe do custo real do serviço. Segundo, quem compara dois negócios no telemóvel contacta muitas vezes o que dá uma referência clara, porque transmite transparência e poupa uma chamada." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Quando os preços fixos funcionam — e quando não funcionam",
          blocks: [
            { type: "p", text: "Um preço fixo faz sentido quando o tempo e os materiais são previsíveis. Uma consulta de rotina, uma sessão de 50 minutos, um corte de cabelo ou uma manutenção padrão podem ter um valor claro." },
            { type: "p", text: "Não funciona bem quando a dimensão varia muito de cliente para cliente — como remodelações, design de interiores, reparações urgentes ou serviços jurídicos complexos. Colocar um preço único em trabalho à medida pode criar expectativas erradas." },
          ],
        },
        {
          id: "alternatives",
          heading: "Alternativas práticas para trabalho por medida",
          blocks: [
            { type: "p", text: "Não tem de escolher entre uma tabela rígida e o silêncio total. Três soluções intermédias funcionam bem em serviços locais:" },
            {
              type: "ul",
              items: [
                "Preços «desde»: Indique um valor base para um serviço comum (por exemplo, «Primeira consulta desde 80 €» ou «Projeto de divisão desde 1.200 €»), para situar o cliente antes do contacto.",
                "Intervalos habituais: Partilhe quanto costuma custar a maioria dos trabalhos semelhantes e explique numa frase o que faz o valor subir ou descer.",
                "O que inclui o orçamento: Se não for possível dar números antecipadamente, explique como funciona o primeiro passo — por exemplo, se a visita ao local é gratuita ou tem taxa fixa.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Mantenha os preços alinhados entre o site e o Google",
          blocks: [
            { type: "p", text: "Se publicar preços no seu site, confirme se coincidem com eventuais valores indicados no Perfil da Empresa no Google." },
            {
              type: "source",
              before: "As ",
              links: [{ label: "diretrizes da Google para representar a empresa", href: "https://support.google.com/business/answer/3038177?hl=pt-PT" }],
              after: " exigem informações exatas e atualizadas. Se preferir não atualizar tabelas em dois locais, mantenha a ficha do Google focada nos serviços principais e use o site para explicar intervalos e condições.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Como decidir para o seu negócio",
          blocks: [
            { type: "p", text: "Use esta lista rápida para escolher a melhor abordagem:" },
            {
              type: "ol",
              items: [
                { lead: "Oferece serviços repetíveis com duração fixa?", text: "Mostre o preço exato ao lado de cada um." },
                { lead: "Os projetos partem de uma base comum?", text: "Use valores «Desde» nos pacotes principais." },
                { lead: "Cada trabalho depende de área, materiais ou urgência?", text: "Dê um intervalo realista e indique dois ou três fatores que alteram o custo." },
                { lead: "É necessária uma visita ou avaliação prévia?", text: "Diga claramente se a avaliação inicial é gratuita ou paga." },
                { lead: "Consegue manter os valores atualizados?", text: "Publique apenas preços que pretenda rever quando os custos mudarem." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Comece com descrições claras sob o seu controlo",
          blocks: [
            { type: "p", text: "Decidir o que mostrar sobre preços serve sobretudo para poupar tempo — aos seus clientes e a si. Expectativas claras trazem pedidos mais adequados." },
            { type: "p", text: "Se quiser testar como apresentar os seus serviços e notas de preços, o StacksGPT transforma a sua ficha do Google Maps numa pré-visualização editável onde pode ajustar o texto por palavras suas antes de publicar." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "site empresarial, preços de serviços, negócio local",
    },
    pl: {
      seoTitle: "Czy pokazywać ceny na stronie firmy? | StacksGPT",
      title: "Czy warto pokazywać ceny na stronie małej firmy?",
      metaDescription: "Sprawdź, kiedy podawanie cen pomaga lokalnej firmie usługowej, kiedy lepiej sprawdzają się stawki „od” lub widełki i jak ograniczyć nietrafione zapytania.",
      deck: "Wiele firm usługowych nie podaje cen na stronie, bo każde zlecenie jest inne. Zobacz, kiedy liczby pomagają — i co napisać, gdy nie da się podać jednej stałej kwoty.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "STAŁE USŁUGI",
        leftTitle: "Jasne ceny",
        leftSub: "Wizyta · Strzyżenie · Przegląd",
        rightLabel: "ZLECENIA INDYWIDUALNE",
        rightTitle: "Widełki i stawki „od”",
        rightSub: "Od X zł · Zakres · Czynniki",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "W większości lokalnych firm usługowych lepiej pokazać przynajmniej cenę wyjściową albo typowe widełki niż całkowicie ukrywać koszty. Bez żadnego punktu odniesienia odwiedzający często zakładają, że będzie drożej, albo dzwonią wyłącznie z pytaniem o stawkę. Gdy wycena zależy od zlecenia, wyjaśnij krótko, co wpływa na ostateczny koszt.",
      sections: [
        {
          id: "hiding-prices",
          heading: "Dlaczego ukrywanie cen często działa na niekorzyść",
          blocks: [
            { type: "p", text: "Wielu właścicieli pomija cennik, bo nie chce nikogo zniechęcić ani wiązać się kwotą przed obejrzeniem zlecenia. W praktyce zapis „Wycena indywidualna” przy wszystkim powoduje dwa częste problemy." },
            { type: "p", text: "Po pierwsze, poświęcasz czas na telefony i wiadomości od osób, których budżet zupełnie nie pasuje do kosztów usługi. Po drugie, klienci porównujący dwie firmy na telefonie częściej wybierają tę, która podaje choćby orientacyjny poziom cen — bo wygląda to przejrzyściej i oszczędza telefon." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "Kiedy stałe ceny mają sens, a kiedy nie",
          blocks: [
            { type: "p", text: "Stała cena sprawdza się wtedy, gdy czas pracy i materiały są przewidywalne. Standardowa wizyta kontrolna, 50-minutowa konsultacja, strzyżenie czy rutynowy przegląd mogą mieć jasno określoną stawkę." },
            { type: "p", text: "Stałe ceny nie sprawdzają się dobrze, gdy zakres prac mocno się różni — na przykład przy remontach, projektowaniu wnętrz, pilnych naprawach czy złożonych sprawach prawnych. Jedna sztywna kwota przy pracy indywidualnej łatwo prowadzi do nieporozumień." },
          ],
        },
        {
          id: "alternatives",
          heading: "Praktyczne rozwiązania dla wycen indywidualnych",
          blocks: [
            { type: "p", text: "Nie musisz wybierać między sztywnym cennikiem a całkowitym brakiem informacji. W lokalnych usługach dobrze działają trzy pośrednie rozwiązania:" },
            {
              type: "ul",
              items: [
                "Ceny „od”: Podaj wyraźny próg dla typowej usługi (na przykład „Pierwsza konsultacja od 250 zł” albo „Projekt jednego pokoju od 4 000 zł”), aby klient znał poziom cen przed kontaktem.",
                "Typowe widełki cenowe: Napisz, ile zwykle płaci większość klientów za podobne zlecenie, i jednym zdaniem wyjaśnij, od czego zależy dolna lub górna granica.",
                "Co obejmuje wycena: Jeśli nie da się podać kwot z góry, opisz jasno pierwszy krok — na przykład czy wstępna rozmowa trwa 15 minut i jest bezpłatna, czy dojazd na oględziny ma stałą opłatę.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "Zadbaj o spójność cen między stroną a Google",
          blocks: [
            { type: "p", text: "Jeśli podajesz ceny na stronie, upewnij się, że zgadzają się z ewentualnymi kwotami wpisanymi w Profilu Firmy w Google." },
            {
              type: "source",
              before: "",
              links: [{ label: "Wytyczne Google dotyczące prezentacji firmy", href: "https://support.google.com/business/answer/3038177?hl=pl" }],
              after: " wymagają rzetelnych i aktualnych danych. Jeśli nie chcesz pilnować szczegółowego cennika w dwóch miejscach naraz, zostaw w wizytówce Google główne usługi, a widełki i zasady wyceny wyjaśnij na stronie.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Jak zdecydować w swojej firmie",
          blocks: [
            { type: "p", text: "Użyj tej krótkiej listy, aby wybrać właściwy sposób:" },
            {
              type: "ol",
              items: [
                { lead: "Czy oferujesz powtarzalne usługi o stałym czasie trwania?", text: "Pokaż dokładną cenę przy każdej z nich." },
                { lead: "Czy zlecenia mają wspólny punkt wyjścia?", text: "Użyj stawek „Od” przy głównych pakietach." },
                { lead: "Czy każde zlecenie zależy od metrażu, materiałów lub pilności?", text: "Podaj realne widełki i dwa lub trzy czynniki wpływające na koszt." },
                { lead: "Czy najpierw potrzebne są oględziny lub diagnoza?", text: "Napisz wprost, czy pierwsza wizyta jest bezpłatna, czy płatna." },
                { lead: "Czy będziesz aktualizować te liczby?", text: "Publikuj tylko te ceny, które zamierzasz poprawiać przy zmianie kosztów." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Zacznij od jasnych opisów usług, nad którymi masz kontrolę",
          blocks: [
            { type: "p", text: "Decyzja o pokazywaniu cen sprowadza się do oszczędności czasu — zarówno dla klientów, jak i dla Ciebie. Jasne oczekiwania przynoszą lepiej dopasowane zapytania." },
            { type: "p", text: "Jeśli chcesz łatwo sprawdzić, jak wyglądają opisy Twoich usług i informacje o cenach, StacksGPT zamienia wizytówkę z Map Google w edytowalny podgląd strony, w którym poprawisz tekst własnymi słowami przed publikacją." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "strona firmowa, cennik usług, lokalna firma",
    },
    ar: {
      seoTitle: "هل تعرض الأسعار على موقعك؟ | StacksGPT",
      title: "هل يجب عرض الأسعار على موقع نشاطك التجاري الصغير؟",
      metaDescription: "متى يفيد عرض الأسعار أنشطة الخدمات الصغيرة، ومتى تكون أسعار البداية أو النطاقات السعرية أفضل، وكيف تتجنب إضاعة الوقت في استفسارات لا تناسبك.",
      deck: "كثير من أنشطة الخدمات لا تضع أسعارها على مواقعها لأن كل عمل يختلف قليلًا عن غيره. إليك متى يفيد عرض الأرقام، وما الذي يمكن كتابته عندما يتعذّر تحديد سعر ثابت.",
      readTime: "قراءة في 5 دقائق",
      category: "مواقع الأنشطة التجارية المحلية",
      art: {
        leftLabel: "خدمات ثابتة",
        leftTitle: "أسعار ثابتة وواضحة",
        leftSub: "فحص دوري · قص شعر · زيارة عادية",
        rightLabel: "أعمال حسب الطلب",
        rightTitle: "نطاقات وأسعار بداية",
        rightSub: "ابتداءً من X · نطاق معتاد · عوامل السعر",
      },
      shortAnswerLabel: "الإجابة المختصرة:",
      shortAnswer: "بالنسبة لمعظم أنشطة الخدمات المحلية، عرض سعر بداية أو نطاق سعري معتاد على الأقل أفضل من إخفاء الأسعار تمامًا. فعندما لا يرى الزوار أي أرقام، يفترضون غالبًا أن خدماتك تتجاوز ميزانيتهم، أو يتصلون فقط ليسألوا عن السعر. وإذا كان عملك يختلف من طلب لآخر، فمن المفيد شرح ما يؤثر في السعر النهائي حتى تكون التوقعات واضحة قبل أي حجز.",
      sections: [
        {
          id: "hiding-prices",
          heading: "لماذا يأتي إخفاء الأسعار غالبًا بنتيجة عكسية",
          blocks: [
            { type: "p", text: "يترك كثير من أصحاب الأنشطة الأسعار خارج مواقعهم لأنهم لا يريدون إبعاد العملاء أو الالتزام برقم قبل معاينة العمل. لكن كتابة «اتصل بنا لمعرفة السعر» على كل شيء تسبب في الواقع مشكلتين شائعتين." },
            { type: "p", text: "أولًا، يضيع وقتك في الرد على مكالمات ورسائل من أشخاص ميزانيتهم بعيدة تمامًا عن تكلفة العمل. ثانيًا، الزوار الذين يقارنون بين مزوّدَين محليَّين على هواتفهم يختارون غالبًا من يعطيهم فكرة تقريبية واضحة، لأن ذلك يبدو أكثر صراحة ويوفّر عليهم مكالمة." },
          ],
        },
        {
          id: "fixed-vs-custom",
          heading: "متى تكون الأسعار الثابتة منطقية، ومتى لا تكون",
          blocks: [
            { type: "p", text: "تنجح الأسعار الثابتة عندما يكون الوقت والمواد قابلين للتوقع. ففحص الأسنان الدوري، وجلسة علاج مدتها 50 دقيقة، وقص الشعر، والصيانة الدورية لسخان المياه، يمكن عادةً عرضها برسوم واضحة." },
            { type: "p", text: "ولا تناسب الأسعار الثابتة الأعمال التي يتغير نطاقها كثيرًا من عميل لآخر، مثل تجديد المنازل، ومشاريع التصميم الداخلي، وإصلاحات السباكة الطارئة، والأعمال القانونية متعددة المراحل. فنشر سعر ثابت واحد لعمل حسب الطلب قد يجعلك تسعّر أقل مما ينبغي، أو يُحبط العميل عندما يأتي التقدير الفعلي أعلى." },
          ],
        },
        {
          id: "alternatives",
          heading: "طرق عملية لعرض الأسعار للأعمال حسب الطلب",
          blocks: [
            { type: "p", text: "لا يلزمك الاختيار بين قائمة أسعار دقيقة وصمت تام. هناك ثلاثة حلول وسط تناسب الخدمات المحلية حسب الطلب:" },
            {
              type: "ul",
              items: [
                "أسعار «ابتداءً من»: حدّ أدنى واضح لخدمة قياسية (مثل «الاستشارة الأولى ابتداءً من 80 دولارًا» أو «تصميم غرفة كاملة ابتداءً من 1,200 دولار»)، ليعرف الزوار مستوى أسعارك قبل الاستفسار.",
                "نطاقات الأسعار المعتادة: ما يدفعه معظم العملاء في النهاية مقابل عمل شائع، مع جملة واحدة توضح لماذا يقع مشروع ما في الطرف الأدنى أو الأعلى من النطاق.",
                "ما يشمله عرض السعر: إذا كان ذكر الأرقام مستحيلًا فعلًا، فمن المهم توضيح ما يغطيه تقديرك بدقة، مثل زيارة الموقع، أو رسوم الزيارة، أو مكالمة أولى مجانية مدتها 15 دقيقة، ليعرف الزوار ما سيحدث بعد ذلك.",
              ],
            },
          ],
        },
        {
          id: "consistency",
          heading: "توحيد الأسعار بين موقعك وGoogle",
          blocks: [
            { type: "p", text: "عند عرض الأسعار على موقعك، يجب أن تطابق أي أسعار خدمات تضيفها إلى ملف نشاطك التجاري على Google، مع مراجعتها كلما تغيّرت أسعارك." },
            {
              type: "source",
              before: "تشترط ",
              links: [{ label: "إرشادات تمثيل نشاطك التجاري على Google", href: "https://support.google.com/business/answer/3038177?hl=en" }],
              after: " أن تبقى معلومات النشاط دقيقة وتعكس ما تقدّمه فعليًا. وإذا كان تحديث أسعار مفصّلة في مكانين أمرًا صعبًا عليك الآن، فالأفضل أن يركّز ملفك على Google على خدماتك الأساسية، وأن يشرح موقعك النطاقات السعرية وطريقة إعداد عروض الأسعار.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "اختيار ما يناسب نشاطك",
          blocks: [
            { type: "p", text: "تساعدك قائمة المراجعة السريعة هذه على اختيار الطريقة المناسبة لصفحتك الرئيسية:" },
            {
              type: "ol",
              items: [
                { lead: "هل خدماتك متكررة ومدتها ثابتة؟", text: "اعرض السعر الدقيق بجانب كل خدمة." },
                { lead: "هل تبدأ أعمالك من نقطة مشتركة؟", text: "استخدم أسعار «ابتداءً من» لباقاتك الرئيسية." },
                { lead: "هل يعتمد كل عمل على الحجم أو المواد أو مدى الاستعجال؟", text: "اذكر نطاقًا سعريًا معتادًا، مع عاملين أو ثلاثة تغيّر التكلفة." },
                { lead: "هل تلزم زيارة الموقع أو التشخيص أولًا؟", text: "وضّح ما إذا كانت الزيارة الأولى أو عرض السعر مجانًا أم برسوم زيارة ثابتة." },
                { lead: "هل يمكنك تحديث الأرقام باستمرار؟", text: "انشر فقط الأسعار التي يمكنك مراجعتها عندما تتغير تكاليفك." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "البداية: نصوص خدمات واضحة تحت سيطرتك",
          blocks: [
            { type: "p", text: "قرار ما تشاركه عن الأسعار يتعلق في الحقيقة بتوفير الوقت، لعملائك ولك. فالتوقعات الواضحة تؤدي إلى مكالمات أوضح واستفسارات أقل لا تؤدي إلى شيء." },
            { type: "p", text: "لتجربة أوصاف خدماتك وملاحظات الأسعار في مكان بسيط، يحوّل StacksGPT صفحة نشاطك على خرائط Google إلى معاينة موقع قابلة للتعديل، يمكنك فيها تعديل النص بلغة بسيطة ومراجعته قبل النشر." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "موقع نشاط تجاري صغير، تسعير الخدمات، نشاط تجاري محلي",
    },
  },

  "how-to-choose-a-domain-name-for-your-business": {
    en: {
      seoTitle: "How to Choose a Small Business Domain Name | StacksGPT",
      title: "How to Choose a Domain Name for Your Small Business",
      metaDescription: "Learn how to pick a clear domain name for your business, decide between .com and local extensions, and avoid losing control of your domain.",
      deck: "A good web address is easy to remember and stays registered in your own name. Here is how to pick one you will not regret later.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "CLEAR DOMAIN",
        leftTitle: "Easy to spell & remember",
        leftSub: "Business name · Short · No hyphens",
        rightLabel: "OWNERSHIP",
        rightTitle: "Registered in your name",
        rightSub: "Your account · Your email · Full control",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "Pick a domain name that matches your real business name, is easy to spell out loud over the phone, and avoids hyphens or numbers. Use .com if you serve a wide audience, or your country’s extension (such as .co.uk, .de, or .ca) if you serve customers in one country. Most importantly, register the domain in your own account so you never lose control of it.",
      sections: [
        {
          id: "match-name",
          heading: "Match the name customers already know",
          blocks: [
            { type: "p", text: "Your domain name is the address people type into a browser, read on your van or business card, and see next to your emails. The best choice is usually the closest available match to your actual business name." },
            {
              type: "source",
              before: "Avoid stuffing extra city names or service keywords into a long URL just to chase search traffic. Google’s ",
              links: [{ label: "SEO Starter Guide", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en" }],
              after: " notes that words in a domain name by themselves have very little impact on rankings—clarity for real visitors matters far more.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Keep it easy to say and spell out loud",
          blocks: [
            { type: "p", text: "Before you buy a domain, test it in everyday situations rather than only looking at it on a screen:" },
            {
              type: "ul",
              items: [
                "Say it over the phone: If you have to spell out every second letter or explain “with a dash”, customers will mistype it.",
                "Skip hyphens and numbers: smithplumbing.com is far easier to remember and dictate than smith-plumbing-24.com.",
                "Keep it short: Shorter names fit cleanly on receipts, signs, and mobile screens.",
                "Check for accidental word merges: Read the letters together without spaces before buying so two words do not form an unintended phrase.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Choosing between .com and a local extension",
          blocks: [
            { type: "p", text: "For most small businesses, the choice comes down to .com or your country-code domain (such as .co.uk, .de, .fr, or .nl)." },
            {
              type: "source",
              before: "According to Google’s ",
              links: [{ label: "guidance on multi-regional sites", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=en" }],
              after: ", country-code extensions send a clear signal that your business serves a specific country, while .com is treated as global. If you only serve local customers in one country and your exact .com is taken, your country’s main extension is a practical, trustworthy choice.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Always register the domain in your own account",
          blocks: [
            { type: "p", text: "One of the most expensive mistakes small business owners make is letting a freelancer, agency, or friend buy the domain under their registrar account. If you later part ways or lose touch, getting that domain transferred back can take weeks—or fail if their email is listed as the owner." },
            { type: "p", text: "Register the domain yourself using a business email address you control, turn on auto-renewal, and keep your registrar login details somewhere safe. When you hire someone to build or host your site, give them DNS access or have them send you the records to paste in rather than handing over ownership." },
          ],
        },
        {
          id: "checklist",
          heading: "A quick check before you buy",
          blocks: [
            { type: "p", text: "Run through these five checks before completing your registration:" },
            {
              type: "ol",
              items: [
                { lead: "Does it match your business name and Google listing?", text: "Consistency helps customers confirm they are in the right place." },
                { lead: "Can someone spell it after hearing it once?", text: "Test it out loud with a friend or family member." },
                { lead: "Are you avoiding trademarks and near-copies?", text: "Search the name first so you do not pick something easily confused with another local company." },
                { lead: "Is the domain in your own registrar account?", text: "Confirm your own name and email are listed as the registrant." },
                { lead: "Can you connect it cleanly later?", text: "Check that your registrar lets you edit A and CNAME DNS records without extra fees." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start building before you overthink the domain",
          blocks: [
            { type: "p", text: "You do not need to wait until you have picked the perfect domain name to see what your website should say. Putting your page together first often makes it clearer what address fits best." },
            { type: "p", text: "With StacksGPT, you can create a free preview from your Google Business Profile on a stacksgpt.com address, review your wording on phone and desktop, and connect your own custom domain whenever you are ready to publish." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "domain name, small-business website, local business",
    },
    de: {
      seoTitle: "Passende Domain für Ihr Unternehmen wählen | StacksGPT",
      title: "So wählen Sie eine passende Domain für Ihr Unternehmen",
      metaDescription: "Erfahren Sie, wie Sie eine klare Domain für Ihr Unternehmen wählen, zwischen .de und .com entscheiden und die Inhaberschaft sicher behalten.",
      deck: "Eine gute Internetadresse ist leicht zu merken und gehört rechtlich Ihnen. Worauf es bei der Wahl ankommt – und welche Fehler Sie vermeiden sollten.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "KLARE DOMAIN",
        leftTitle: "Leicht zu merken",
        leftSub: "Firmenname · Kurz · Ohne Bindestrich",
        rightLabel: "INHABERSCHAFT",
        rightTitle: "Auf Ihren Namen",
        rightSub: "Eigenes Konto · Volle Kontrolle",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Wählen Sie eine Domain, die Ihrem echten Firmennamen entspricht, sich am Telefon leicht buchstabieren lässt und ohne Bindestriche oder Zahlen auskommt. Für Betriebe in Deutschland, Österreich oder der Schweiz passt meist .de, .at oder .ch (oder .com bei internationalem Publikum). Wichtig ist vor allem, dass Sie die Domain selbst auf Ihren eigenen Namen registrieren.",
      sections: [
        {
          id: "match-name",
          heading: "Den Namen wählen, den Kunden schon kennen",
          blocks: [
            { type: "p", text: "Ihre Domain steht auf Visitenkarten, Rechnungen, Fahrzeugen und in Ihrer E-Mail-Adresse. Die beste Wahl ist fast immer die Variante, die Ihrem bekannten Firmennamen am nächsten kommt." },
            {
              type: "source",
              before: "Verzichten Sie darauf, zusätzliche Städtenamen oder Suchbegriffe in eine lange Adresse zu quetschen. Im ",
              links: [{ label: "SEO-Startleitfaden von Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=de" }],
              after: " heißt es, dass Schlüsselwörter in der Domain allein kaum Einfluss auf Rankings haben – entscheidend ist, dass echte Besucher sich die Adresse merken können.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Leicht auszusprechen und einfach zu tippen",
          blocks: [
            { type: "p", text: "Prüfen Sie Ihre Wunschdomain im Alltag, bevor Sie sie bestellen:" },
            {
              type: "ul",
              items: [
                "Am Telefon testen: Wenn Sie jeden zweiten Buchstaben erklären oder „mit Bindestrich“ dazusagen müssen, passieren beim Eintippen schnell Fehler.",
                "Keine Bindestriche und Zahlen: muellersanitaer.de merkt sich jeder leichter als mueller-sanitaer-24.de.",
                "Möglichst kurz halten: Kurze Adressen sehen auf Schildern, Belegen und Smartphone-Displays sauber aus.",
                "Zusammengeschriebene Wörter prüfen: Lesen Sie den Namen ohne Leerzeichen, um unfreiwillige Wortkombinationen auszuschließen.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: ".de (bzw. .at/.ch) oder .com?",
          blocks: [
            { type: "p", text: "Für die meisten lokalen Unternehmen fällt die Wahl zwischen .com und der jeweiligen Länderendung." },
            {
              type: "source",
              before: "Laut Googles ",
              links: [{ label: "Leitfaden für multiregionale Websites", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=de" }],
              after: " signalisiert eine Länderendung wie .de klar, dass Ihr Angebot auf ein bestimmtes Land ausgerichtet ist, während .com international gilt. Für lokale Betriebe ist die jeweilige Länderendung vertraut und seriös – besonders wenn die .com-Adresse schon vergeben ist.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Die Domain immer im eigenen Konto registrieren",
          blocks: [
            { type: "p", text: "Einer der teuersten Fehler ist es, eine Agentur oder Bekannte die Domain über deren Kundenkonto kaufen zu lassen. Bei einem späteren Wechsel kann die Herausgabe Wochen dauern oder scheitern." },
            { type: "p", text: "Registrieren Sie Ihre Domain selbst mit einer dauerhaften Firmen-E-Mail-Adresse, aktivieren Sie die automatische Verlängerung und geben Sie Dienstleistern bei Bedarf nur Zugriff auf die DNS-Einstellungen statt der Inhaberschaft." },
          ],
        },
        {
          id: "checklist",
          heading: "Kurze Prüfung vor dem Kauf",
          blocks: [
            { type: "p", text: "Prüfen Sie diese fünf Punkte vor der Registrierung:" },
            {
              type: "ol",
              items: [
                { lead: "Passt die Domain zu Ihrem Firmennamen und Google-Eintrag?", text: "Einheitlichkeit schafft sofort Vertrauen." },
                { lead: "Kann man sie nach einmaligem Hören richtig schreiben?", text: "Testen Sie die Aussprache laut." },
                { lead: "Vermeiden Sie Verwechslungen mit anderen Firmen?", text: "Prüfen Sie vorab, ob der Name bereits geschützt oder regional vergeben ist." },
                { lead: "Steht Ihr eigener Name im Inhaberkonto?", text: "Kontrollieren Sie E-Mail-Adresse und Inhaberdaten beim Registrar." },
                { lead: "Lassen sich DNS-Einträge später einfach ändern?", text: "Achten Sie darauf, dass A- und CNAME-Einträge ohne Aufpreis bearbeitbar sind." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Erst die Seite prüfen, dann verbinden",
          blocks: [
            { type: "p", text: "Sie müssen nicht wochenlang über der perfekten Domain brüten, bevor Sie Ihre Website entwerfen." },
            { type: "p", text: "Mit StacksGPT erstellen Sie aus Ihrem Google Unternehmensprofil eine kostenlose Vorschau auf einer stacksgpt.com-Adresse und verbinden später jederzeit Ihre eigene Wunschdomain." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Domainname, Firmenwebsite, lokales Unternehmen",
    },
    fr: {
      seoTitle: "Choisir le nom de domaine de votre entreprise | StacksGPT",
      title: "Comment choisir le nom de domaine de votre petite entreprise",
      metaDescription: "Découvrez comment choisir un nom de domaine clair, trancher entre .fr et .com et garder le contrôle total de votre nom de domaine.",
      deck: "Une bonne adresse web reste simple à retenir et vous appartient pleinement. Voici comment la choisir sans le regretter plus tard.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "DOMAINE CLAIR",
        leftTitle: "Simple à épeler",
        leftSub: "Nom réel · Court · Sans tirets",
        rightLabel: "PROPRIÉTÉ",
        rightTitle: "À votre nom",
        rightSub: "Votre compte · Contrôle total",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Choisissez un nom de domaine fidèle au nom réel de votre entreprise, facile à épeler au téléphone et sans tirets ni chiffres. Optez pour .fr (ou l’extension de votre pays) pour une clientèle locale, ou .com pour une portée plus large. Surtout, achetez le domaine depuis votre propre compte pour en garder le contrôle.",
      sections: [
        {
          id: "match-name",
          heading: "Reprendre le nom que vos clients connaissent déjà",
          blocks: [
            { type: "p", text: "Votre nom de domaine apparaît sur vos cartes, factures, véhicules et adresses e-mail. Le meilleur choix est presque toujours la forme la plus proche de votre nom commercial habituel." },
            {
              type: "source",
              before: "Inutile d’empiler des mots-clés ou des noms de ville dans une adresse interminable. Le ",
              links: [{ label: "guide de démarrage SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=fr" }],
              after: " rappelle que les mots présents dans le nom de domaine n’ont qu’un impact minime sur le classement : la clarté pour vos visiteurs prime.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Rester simple à prononcer et à écrire",
          blocks: [
            { type: "p", text: "Testez le nom dans des situations réelles avant de le réserver :" },
            {
              type: "ul",
              items: [
                "Faites le test à l’oral : Si vous devez épeler chaque syllabe ou préciser « avec un tiret », les clients risquent de se tromper.",
                "Évitez tirets et chiffres : plomberiemartin.fr se retient bien plus facilement que plomberie-martin-24.fr.",
                "Privilégiez la concision : Un nom court s’affiche mieux sur mobile et sur vos supports imprimés.",
                "Relisez sans espaces : Vérifiez que deux mots collés ne créent pas de confusion involontaire.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Choisir entre .fr et .com",
          blocks: [
            { type: "p", text: "Pour la majorité des entreprises locales, le choix se joue entre .com et l’extension de leur pays." },
            {
              type: "source",
              before: "Selon la ",
              links: [{ label: "documentation Google sur les sites multirégionaux", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=fr" }],
              after: ", une extension nationale comme .fr indique clairement que vous ciblez un pays précis, tandis que .com reste générique. Pour une entreprise locale, .fr inspire confiance et reste souvent disponible quand le .com est déjà pris.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Toujours enregistrer le domaine à votre nom",
          blocks: [
            { type: "p", text: "Ne laissez jamais un prestataire ou un proche acheter votre domaine sur son propre compte. En cas de séparation ou d’oubli d’identifiants, récupérer la main peut prendre des semaines." },
            { type: "p", text: "Créez votre propre compte chez le bureau d’enregistrement avec une adresse e-mail durable, activez le renouvellement automatique et ne partagez que l’accès technique DNS si nécessaire." },
          ],
        },
        {
          id: "checklist",
          heading: "Vérification rapide avant d’acheter",
          blocks: [
            { type: "p", text: "Passez ces cinq points en revue avant de valider votre commande :" },
            {
              type: "ol",
              items: [
                { lead: "Correspond-il au nom de votre fiche Google ?", text: "La cohérence rassure immédiatement vos visiteurs." },
                { lead: "Peut-on l’écrire sans faute après l’avoir entendu une fois ?", text: "Testez-le à voix haute." },
                { lead: "Avez-vous vérifié les risques de confusion ou de marque ?", text: "Faites une recherche préalable dans votre secteur." },
                { lead: "Êtes-vous bien le titulaire du domaine ?", text: "Vérifiez que votre nom et votre e-mail figurent dans le compte." },
                { lead: "Pourrez-vous modifier les enregistrements DNS librement ?", text: "Assurez-vous de pouvoir gérer A et CNAME sans frais cachés." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Commencer votre site sans attendre le domaine idéal",
          blocks: [
            { type: "p", text: "Inutile de bloquer le lancement de votre page en attendant de trancher." },
            { type: "p", text: "Avec StacksGPT, vous créez gratuitement un aperçu depuis votre fiche Google sur une adresse stacksgpt.com, puis vous connectez votre propre domaine lorsque vous êtes prêt à publier." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "nom de domaine, site web d’entreprise, entreprise locale",
    },
    es: {
      seoTitle: "Cómo elegir el dominio de su negocio | StacksGPT",
      title: "Cómo elegir el nombre de dominio para su pequeño negocio",
      metaDescription: "Aprenda a elegir un dominio claro para su negocio, decidir entre .com o una extensión local y mantener siempre el control como titular.",
      deck: "Una buena dirección web es fácil de recordar y permanece siempre bajo su control. Así puede elegirla sin complicaciones futuras.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "DOMINIO CLARO",
        leftTitle: "Fácil de escribir",
        leftSub: "Nombre real · Corto · Sin guiones",
        rightLabel: "TITULARIDAD",
        rightTitle: "A su nombre",
        rightSub: "Su cuenta · Control total",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Elija un dominio que coincida con el nombre real de su negocio, sea fácil de dictar por teléfono y no use guiones ni números. Use .com si busca alcance amplio o la extensión de su país (como .es o .com.mx) si atiende en un solo país. Lo más importante es registrarlo siempre en su propia cuenta.",
      sections: [
        {
          id: "match-name",
          heading: "Use el nombre por el que ya le conocen",
          blocks: [
            { type: "p", text: "Su dominio aparecerá en tarjetas, presupuestos, vehículos y en su correo profesional. La mejor opción suele ser la más cercana al nombre comercial que ya utiliza." },
            {
              type: "source",
              before: "Evite crear direcciones largas llenas de palabras clave o ciudades buscando posicionamiento artificial. La ",
              links: [{ label: "guía de iniciación al SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=es" }],
              after: " explica que las palabras en el dominio por sí solas apenas influyen en el ranking; lo que importa es que sea claro para sus clientes.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Fácil de decir y de escribir a la primera",
          blocks: [
            { type: "p", text: "Antes de comprarlo, pruébelo en situaciones reales:" },
            {
              type: "ul",
              items: [
                "Díctelo por teléfono: Si tiene que deletrear cada palabra o aclarar «con guion en medio», habrá errores al escribirlo.",
                "Evite guiones y números: tallergarcia.es se recuerda mejor que taller-garcia-24.es.",
                "Sea breve: Los nombres cortos se leen mejor en el móvil y en carteles.",
                "Revise las palabras juntas: Lea todo seguido sin espacios para evitar combinaciones extrañas.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "¿Elegir .com o una extensión local?",
          blocks: [
            { type: "p", text: "Para la mayoría de los negocios pequeños, la decisión está entre .com y la extensión territorial de su país." },
            {
              type: "source",
              before: "Según la ",
              links: [{ label: "documentación de Google sobre sitios multirregionales", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=es" }],
              after: ", una extensión territorial (como .es) indica claramente que su negocio opera en ese país, mientras que .com es global. Si atiende en un único país y el .com ya está ocupado, la extensión nacional es una alternativa sólida y cercana.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Registre siempre el dominio a su nombre",
          blocks: [
            { type: "p", text: "Un error costoso consiste en dejar que un diseñador o conocido compre el dominio dentro de su cuenta. Si luego cambia de proveedor, recuperar la titularidad puede retrasar su web semanas." },
            { type: "p", text: "Compre el dominio desde su propia cuenta con un correo que controle, active la renovación automática y comparta únicamente la gestión técnica de DNS cuando haga falta." },
          ],
        },
        {
          id: "checklist",
          heading: "Comprobación rápida antes de comprar",
          blocks: [
            { type: "p", text: "Revise estos cinco puntos antes de confirmar la compra:" },
            {
              type: "ol",
              items: [
                { lead: "¿Coincide con su ficha de Google?", text: "La coherencia ayuda a que los clientes confíen al instante." },
                { lead: "¿Se escribe bien tras escucharlo una sola vez?", text: "Pruébelo en voz alta." },
                { lead: "¿Ha comprobado que no choca con marcas cercanas?", text: "Busque antes para evitar confusiones." },
                { lead: "¿Figura su cuenta como titular?", text: "Confirme nombre y correo en su registrador." },
                { lead: "¿Permite editar registros A y CNAME sin coste extra?", text: "Así podrá conectarlo a cualquier web sin trabas." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Prepare su web sin frenarse por el dominio",
          blocks: [
            { type: "p", text: "No hace falta retrasar su página mientras decide el dominio definitivo." },
            { type: "p", text: "Con StacksGPT, puede generar una vista previa gratuita desde su Perfil de Empresa de Google en una dirección stacksgpt.com y conectar su dominio propio cuando esté listo para publicar." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "nombre de dominio, web para negocios, negocio local",
    },
    it: {
      seoTitle: "Scegliere il dominio per la Sua attività | StacksGPT",
      title: "Come scegliere il nome di dominio per la Sua piccola impresa",
      metaDescription: "Scopra come scegliere un dominio chiaro per la Sua attività, decidere tra .it e .com e mantenere sempre la titolarità del dominio.",
      deck: "Un buon indirizzo web è semplice da ricordare e resta sempre intestato a Lei. Ecco come sceglierlo evitando errori comuni.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "DOMINIO CHIARO",
        leftTitle: "Facile da scrivere",
        leftSub: "Nome reale · Breve · Senza trattini",
        rightLabel: "TITOLARITÀ",
        rightTitle: "A Suo nome",
        rightSub: "Suo account · Pieno controllo",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Scelga un dominio fedele al nome reale della Sua attività, facile da dettare al telefono e privo di trattini o numeri. Usi .it se lavora in Italia oppure .com se si rivolge a un pubblico più ampio. Soprattutto, registri sempre il dominio a Suo nome per non perderne il controllo.",
      sections: [
        {
          id: "match-name",
          heading: "Scelga il nome con cui i clienti già La conoscono",
          blocks: [
            { type: "p", text: "Il dominio compare su biglietti da visita, preventivi, furgoni e indirizzi email. La scelta migliore è quasi sempre quella più vicina al nome con cui opera ogni giorno." },
            {
              type: "source",
              before: "Eviti indirizzi lunghi pieni di parole chiave o città inserite a forza. La ",
              links: [{ label: "guida introduttiva alla SEO di Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=it" }],
              after: " chiarisce che le parole nel dominio hanno un peso minimo sul posizionamento: conta molto di più la chiarezza per chi visita il sito.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Facile da pronunciare e da scrivere",
          blocks: [
            { type: "p", text: "Prima di acquistare il dominio, faccia qualche prova pratica:" },
            {
              type: "ul",
              items: [
                "Lo dica ad alta voce al telefono: Se deve spiegare «con il trattino» o fare lo spelling, i clienti rischiano di sbagliare.",
                "Eviti trattini e numeri: idraulicorossi.it si ricorda molto meglio di idraulico-rossi-24.it.",
                "Lo tenga breve: Un nome corto sta bene su insegne e schermi piccoli.",
                "Controlli le parole unite: Legga il nome tutto attaccato per evitare doppi sensi involontari.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Meglio .it o .com?",
          blocks: [
            { type: "p", text: "Per la maggior parte delle piccole imprese la scelta è tra .com e l’estensione nazionale." },
            {
              type: "source",
              before: "Come indica la ",
              links: [{ label: "guida Google per i siti multiregionali", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=it" }],
              after: ", un’estensione nazionale come .it segnala chiaramente il mercato italiano, mentre .com è generica. Se opera sul territorio locale e il .com è occupato, .it è una scelta naturale e affidabile.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Registri sempre il dominio sul Suo account",
          blocks: [
            { type: "p", text: "Non lasci che un collaboratore esterno acquisti il dominio dentro il proprio account. In caso di cambio fornitore, recuperare il dominio può richiedere settimane." },
            { type: "p", text: "Acquisti il dominio direttamente con un’email aziendale che controlla Lei, attivi il rinnovo automatico e condivida solo l’accesso ai record DNS quando necessario." },
          ],
        },
        {
          id: "checklist",
          heading: "Controllo rapido prima dell’acquisto",
          blocks: [
            { type: "p", text: "Verifichi questi cinque punti prima di completare la registrazione:" },
            {
              type: "ol",
              items: [
                { lead: "Corrisponde alla Sua scheda Google?", text: "La coerenza aiuta i clienti a riconoscerLa subito." },
                { lead: "Si scrive correttamente al primo ascolto?", text: "Lo provi con qualcuno al telefono." },
                { lead: "È libero da omonimie o marchi locali?", text: "Faccia una ricerca rapida prima di registrarlo." },
                { lead: "Il dominio è intestato a Lei?", text: "Verifichi dati e email di contatto presso il registrar." },
                { lead: "Può modificare i record A e CNAME?", text: "Si assicuri che la gestione DNS sia inclusa senza costi extra." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Prepari il sito senza bloccarsi sul dominio",
          blocks: [
            { type: "p", text: "Può iniziare a preparare la Sua pagina anche prima di scegliere il dominio definitivo." },
            { type: "p", text: "Con StacksGPT, crea un’anteprima gratuita dalla Sua scheda Google su un indirizzo stacksgpt.com e collega il Suo dominio personale quando è pronto a pubblicare." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "nome di dominio, sito web aziendale, attività locale",
    },
    nl: {
      seoTitle: "Een domeinnaam voor uw bedrijf kiezen | StacksGPT",
      title: "Zo kiest u een domeinnaam voor uw bedrijf",
      metaDescription: "Lees hoe u een duidelijke domeinnaam kiest, wanneer .nl of .com beter past en hoe u zorgt dat het domein altijd op uw eigen naam staat.",
      deck: "Een goede domeinnaam is makkelijk te onthouden en staat op uw eigen naam. Zo kiest u een adres waar u jaren mee vooruit kunt.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "HELDERE DOMEINNAAM",
        leftTitle: "Makkelijk te spellen",
        leftSub: "Bedrijfsnaam · Kort · Zonder streepjes",
        rightLabel: "EIGENDOM",
        rightTitle: "Op uw eigen naam",
        rightSub: "Eigen account · Volle controle",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Kies een domeinnaam die aansluit bij uw echte bedrijfsnaam, makkelijk door de telefoon te spellen is en geen streepjes of cijfers bevat. Gebruik .nl (of .be) voor lokale klanten in één land, of .com voor een breder publiek. Registreer het domein altijd op uw eigen account zodat u de volledige controle houdt.",
      sections: [
        {
          id: "match-name",
          heading: "Sluit aan bij de naam die klanten al kennen",
          blocks: [
            { type: "p", text: "Uw domeinnaam staat op facturen, bussen en visitekaartjes en vormt de basis van uw e-mailadres. De beste keuze is bijna altijd de variant die het dichtst bij uw bekende bedrijfsnaam ligt." },
            {
              type: "source",
              before: "Prop geen extra plaatsnamen of zoekwoorden in een lange domeinnaam. De ",
              links: [{ label: "SEO-startersgids van Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=nl" }],
              after: " geeft aan dat woorden in een domeinnaam op zichzelf nauwelijks invloed hebben op posities in Google; herkenbaarheid voor bezoekers telt zwaarder.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Makkelijk uit te spreken en foutloos te typen",
          blocks: [
            { type: "p", text: "Test uw idee in het dagelijks gebruik voordat u het vastlegt:" },
            {
              type: "ul",
              items: [
                "Spreek het uit aan de telefoon: Als u steeds moet uitleggen „met een streepje“, typen klanten het sneller verkeerd.",
                "Vermijd streepjes en cijfers: jansenloodgieter.nl blijft veel beter hangen dan jansen-loodgieter-24.nl.",
                "Houd het kort: Korte namen passen netjes op schermen en drukwerk.",
                "Check de letters achter elkaar: Lees de naam zonder spaties om onbedoelde combinaties te voorkomen.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Kiezen tussen .nl en .com",
          blocks: [
            { type: "p", text: "Voor de meeste lokale bedrijven gaat de keuze tussen .com en de eigen landextensie." },
            {
              type: "source",
              before: "Volgens Google’s ",
              links: [{ label: "richtlijnen voor meertalige en regionale sites", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=nl" }],
              after: " geeft een landextensie zoals .nl duidelijk aan op welk land u zich richt, terwijl .com internationaal is. Voor lokale bedrijven is .nl vertrouwd en vaak nog beschikbaar als .com al bezet is.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Registreer het domein altijd op uw eigen naam",
          blocks: [
            { type: "p", text: "Laat een webbouwer of kennis het domein nooit onder zijn eigen account registreren. Als u later overstapt, kan het terugkrijgen weken duren." },
            { type: "p", text: "Registreer het domein zelf met een vast zakelijk e-mailadres, zet automatisch verlengen aan en deel alleen DNS-toegang als iemand uw website koppelt." },
          ],
        },
        {
          id: "checklist",
          heading: "Snelle controle voor aankoop",
          blocks: [
            { type: "p", text: "Loop deze vijf punten na voordat u het domein vastlegt:" },
            {
              type: "ol",
              items: [
                { lead: "Klopt de naam met uw Google Bedrijfsprofiel?", text: "Dezelfde naam wekt meteen vertrouwen." },
                { lead: "Kan iemand het na één keer horen goed spellen?", text: "Test het hardop." },
                { lead: "Bestaat er geen verwarring met een ander bedrijf?", text: "Zoek de naam vooraf op." },
                { lead: "Staat uw eigen naam als houder geregistreerd?", text: "Controleer uw gegevens bij de registrar." },
                { lead: "Kunt u later zelf A- en CNAME-records aanpassen?", text: "Let op dat DNS-beheer zonder meerkosten kan." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Begin alvast met uw website",
          blocks: [
            { type: "p", text: "U hoeft niet te wachten met uw website tot de knoop over het domein is doorgehakt." },
            { type: "p", text: "Met StacksGPT maakt u gratis een voorbeeld op een stacksgpt.com-adres vanuit uw Google-vermelding en koppelt u later uw eigen domein zodra u klaar bent om te publiceren." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "domeinnaam, zakelijke website, lokaal bedrijf",
    },
    pt: {
      seoTitle: "Como escolher o domínio da sua empresa | StacksGPT",
      title: "Como escolher o nome de domínio para a sua pequena empresa",
      metaDescription: "Saiba como escolher um domínio claro para a sua empresa, decidir entre .pt ou .com e garantir que o registo fica sempre em seu nome.",
      deck: "Um bom endereço web é simples de recordar e fica sempre registado em seu nome. Saiba como escolher sem arrependimentos.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "DOMÍNIO CLARO",
        leftTitle: "Fácil de soletrar",
        leftSub: "Nome real · Curto · Sem hífenes",
        rightLabel: "TITULARIDADE",
        rightTitle: "Em seu nome",
        rightSub: "Sua conta · Controlo total",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "Escolha um domínio fiel ao nome real da sua empresa, fácil de soletrar ao telefone e sem hífenes nem números. Use .pt (ou a extensão do seu país) para clientes locais, ou .com para alcance mais amplo. Acima de tudo, registe o domínio na sua própria conta para nunca perder o controlo.",
      sections: [
        {
          id: "match-name",
          heading: "Use o nome que os clientes já reconhecem",
          blocks: [
            { type: "p", text: "O domínio aparece em cartões, faturas, viaturas e no seu endereço de email. A melhor escolha é quase sempre a mais próxima do nome comercial que já usa." },
            {
              type: "source",
              before: "Evite juntar várias palavras-chave ou cidades num endereço comprido. O ",
              links: [{ label: "Guia inicial de SEO da Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pt-PT" }],
              after: " indica que as palavras no domínio, por si só, têm impacto mínimo na classificação; a clareza para quem visita o site vale muito mais.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Fácil de dizer e de escrever à primeira",
          blocks: [
            { type: "p", text: "Antes de registar, teste o nome no dia a dia:" },
            {
              type: "ul",
              items: [
                "Diga-o pelo telefone: Se precisar de explicar «com hífen» ou soletrar várias letras, haverá enganos ao digitar.",
                "Dispense hífenes e números: clinicasilva.pt memoriza-se melhor do que clinica-silva-24.pt.",
                "Prefira nomes curtos: Ficam mais limpos no telemóvel e em material impresso.",
                "Leia tudo junto sem espaços: Confirme que as palavras unidas não formam outra expressão indesejada.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Escolher entre .pt e .com",
          blocks: [
            { type: "p", text: "Para a maioria dos negócios locais, a escolha fica entre .com e a extensão do país." },
            {
              type: "source",
              before: "Segundo a ",
              links: [{ label: "documentação da Google para sites multirregionais", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=pt-PT" }],
              after: ", uma extensão nacional como .pt mostra claramente que serve um país específico, enquanto .com é global. Para um negócio local, .pt transmite proximidade e costuma estar livre mesmo quando o .com já está ocupado.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Registe sempre o domínio na sua própria conta",
          blocks: [
            { type: "p", text: "Não deixe que um programador ou conhecido compre o domínio na conta dele. Se mudar de parceiro mais tarde, recuperar a titularidade pode demorar semanas." },
            { type: "p", text: "Faça o registo na sua conta com um email que controle, ative a renovação automática e partilhe apenas os acessos técnicos de DNS quando precisar de ligar o site." },
          ],
        },
        {
          id: "checklist",
          heading: "Verificação rápida antes de comprar",
          blocks: [
            { type: "p", text: "Confirme estes cinco pontos antes de concluir o registo:" },
            {
              type: "ol",
              items: [
                { lead: "Corresponde ao seu Perfil da Empresa no Google?", text: "A consistência ajuda o cliente a confirmar que está no sítio certo." },
                { lead: "Alguém consegue escrevê-lo depois de o ouvir uma vez?", text: "Teste em voz alta." },
                { lead: "Verificou se não colide com marcas próximas?", text: "Pesquise primeiro para evitar confusões." },
                { lead: "O domínio está em seu nome?", text: "Confirme o titular e o email no agente de registo." },
                { lead: "Permite editar registos A e CNAME sem taxas extra?", text: "Assim liga o site facilmente quando quiser." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Comece o site sem ficar preso ao domínio",
          blocks: [
            { type: "p", text: "Não precisa de adiar a sua página enquanto escolhe o endereço definitivo." },
            { type: "p", text: "Com o StacksGPT, pode criar uma pré-visualização gratuita a partir da ficha Google num endereço stacksgpt.com e ligar o seu domínio próprio quando estiver pronto para publicar." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "nome de domínio, site empresarial, negócio local",
    },
    pl: {
      seoTitle: "Jak wybrać domenę dla małej firmy? | StacksGPT",
      title: "Jak wybrać nazwę domeny dla małej firmy",
      metaDescription: "Sprawdź, jak wybrać czytelną domenę dla firmy, kiedy postawić na .pl lub .com i jak zadbać, by domena była zapisana na Twoje dane.",
      deck: "Dobra domena jest łatwa do zapamiętania i na stałe zapisana na Twoje dane. Zobacz, jak ją wybrać bez późniejszych kłopotów.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "CZYTELNA DOMENA",
        leftTitle: "Prosta pisownia",
        leftSub: "Nazwa firmy · Krótka · Bez myślników",
        rightLabel: "WŁASNOŚĆ",
        rightTitle: "Na Twoje dane",
        rightSub: "Własne konto · Pełna kontrola",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Wybierz domenę zgodną z prawdziwą nazwą firmy, łatwą do podyktowania przez telefon oraz pozbawioną myślników i cyfr. Jeśli działasz lokalnie w Polsce, naturalnym wyborem jest .pl (lub .com przy szerszej grupie odbiorców). Najważniejsze jest, aby zarejestrować domenę na własnym koncie.",
      sections: [
        {
          id: "match-name",
          heading: "Dopasuj adres do nazwy, którą znają klienci",
          blocks: [
            { type: "p", text: "Domena widnieje na wizytówkach, fakturach, autach i w adresie e-mail. Najlepszym wyborem jest zazwyczaj wersja możliwie najbliższa nazwie Twojej firmy." },
            {
              type: "source",
              before: "Nie upychaj w długim adresie dodatkowych nazw miast ani słów kluczowych tylko dla wyszukiwarki. ",
              links: [{ label: "Przewodnik Google dla początkujących o SEO", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pl" }],
              after: " podkreśla, że same słowa w domenie mają minimalny wpływ na pozycje — liczy się przejrzystość dla klientów.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "Prosta do wymówienia i wpisania z pamięci",
          blocks: [
            { type: "p", text: "Zanim kupisz domenę, sprawdź ją w codziennych sytuacjach:" },
            {
              type: "ul",
              items: [
                "Przetestuj przez telefon: Jeśli musisz tłumaczyć „z myślnikiem” albo literować końcówkę, klienci częściej się pomylą.",
                "Unikaj myślników i cyfr: nowakhydraulik.pl zapamiętuje się znacznie łatwiej niż nowak-hydraulik-24.pl.",
                "Postaw na krótką formę: Krótszy adres wygląda czytelniej na ekranie telefonu i na szyldzie.",
                "Przeczytaj bez spacji: Upewnij się, że dwa połączone słowa nie tworzą przypadkowego, niezręcznego wyrazu.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "Kiedy wybrać .pl, a kiedy .com",
          blocks: [
            { type: "p", text: "W większości małych firm wybór sprowadza się do domeny .com albo końcówki krajowej." },
            {
              type: "source",
              before: "Według ",
              links: [{ label: "wskazówek Google dotyczących stron wieloregionalnych", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=pl" }],
              after: " domena krajowa taka jak .pl jasno sygnalizuje odbiorców w jednym kraju, natomiast .com ma charakter ogólny. Dla lokalnych firm w Polsce .pl budzi zaufanie i często bywa wolne, gdy .com jest już zajęte.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "Zawsze rejestruj domenę na własnym koncie",
          blocks: [
            { type: "p", text: "Jednym z najdroższych błędów jest zlecenie zakupu domeny wykonawcy na jego konto u rejestratora. Gdy później zakończycie współpracę, odzyskanie domeny bywa trudne i długotrwałe." },
            { type: "p", text: "Kup domenę samodzielnie, podając firmowy adres e-mail pod Twoją kontrolą, włącz automatyczne odnowienie i w razie potrzeby przekaż wyłącznie dostęp do ustawień DNS." },
          ],
        },
        {
          id: "checklist",
          heading: "Szybka lista przed zakupem",
          blocks: [
            { type: "p", text: "Sprawdź te pięć punktów przed opłaceniem rejestracji:" },
            {
              type: "ol",
              items: [
                { lead: "Czy zgadza się z wizytówką w Google?", text: "Spójna nazwa od razu wzmacnia zaufanie." },
                { lead: "Czy można ją zapisać poprawnie po jednokrotnym usłyszeniu?", text: "Przeczytaj ją na głos drugiej osobie." },
                { lead: "Czy nie koliduje z inną lokalną firmą?", text: "Wyszukaj nazwę przed rejestracją." },
                { lead: "Czy to Ty widniejesz jako abonent domeny?", text: "Sprawdź swoje dane i e-mail u rejestratora." },
                { lead: "Czy możesz swobodnie edytować rekordy A i CNAME?", text: "Upewnij się, że konfiguracja DNS nie wymaga dopłat." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Zacznij przygotowywać stronę od razu",
          blocks: [
            { type: "p", text: "Nie musisz odkładać startu strony na czas poszukiwań idealnej domeny." },
            { type: "p", text: "W StacksGPT stworzysz darmowy podgląd z wizytówki Google pod adresem stacksgpt.com, a własną domenę podepniesz w momencie publikacji." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "nazwa domeny, strona firmowa, lokalna firma",
    },
    ar: {
      seoTitle: "كيف تختار اسم نطاق لنشاطك التجاري؟ | StacksGPT",
      title: "كيف تختار اسم نطاق لنشاطك التجاري الصغير",
      metaDescription: "طريقة اختيار اسم نطاق واضح لنشاطك التجاري، والمفاضلة بين ‎.com وامتداد بلدك المحلي، وتجنّب فقدان السيطرة على نطاقك في المستقبل.",
      deck: "عنوان الموقع الجيد سهل التذكّر ومسجّل باسمك أنت. وهذه طريقة اختيار عنوان لا يسبب لك ندمًا لاحقًا.",
      readTime: "قراءة في 5 دقائق",
      category: "مواقع الأنشطة التجارية المحلية",
      art: {
        leftLabel: "نطاق واضح",
        leftTitle: "سهل الكتابة والتذكّر",
        leftSub: "اسم النشاط · قصير · بلا شرطات",
        rightLabel: "الملكية",
        rightTitle: "مسجّل باسمك",
        rightSub: "حسابك · بريدك · تحكم كامل",
      },
      shortAnswerLabel: "الإجابة المختصرة:",
      shortAnswer: "اختر اسم نطاق يطابق الاسم الحقيقي لنشاطك، ويسهل تهجئته بصوت عالٍ عبر الهاتف، ويخلو من الشرطات والأرقام. يناسب ‎.com الأنشطة التي تخدم جمهورًا واسعًا، ويناسب امتداد بلدك (مثل ‎.sa أو ‎.ae أو ‎.eg) الأنشطة التي يتركز عملاؤها في بلد واحد. والأهم من ذلك تسجيل النطاق في حسابك الخاص حتى تبقى السيطرة عليه بيدك دائمًا.",
      sections: [
        {
          id: "match-name",
          heading: "اسم يطابق ما يعرفه عملاؤك",
          blocks: [
            { type: "p", text: "اسم النطاق هو العنوان الذي يكتبه الناس في المتصفح، ويقرؤونه على سيارة العمل أو بطاقة العمل، ويرونه بجانب رسائل بريدك الإلكتروني. وأفضل خيار في الغالب هو أقرب اسم متاح لاسم نشاطك الفعلي." },
            {
              type: "source",
              before: "لا داعي لحشو أسماء مدن إضافية أو كلمات مفتاحية للخدمات في عنوان طويل لمجرد جذب زيارات من البحث. يشير ",
              links: [{ label: "دليل Google لتحسين محركات البحث (SEO) للمبتدئين", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en" }],
              after: " إلى أن الكلمات الموجودة في اسم النطاق وحدها تأثيرها ضعيف جدًا في الترتيب، وأن الوضوح للزوار الحقيقيين أهم بكثير.",
            },
          ],
        },
        {
          id: "easy-to-spell",
          heading: "سهل النطق والتهجئة بصوت عالٍ",
          blocks: [
            { type: "p", text: "قبل شراء النطاق، جرّبه في مواقف يومية بدلًا من الاكتفاء بالنظر إليه على الشاشة:" },
            {
              type: "ul",
              items: [
                "اختبار الهاتف: إذا احتجت إلى تهجئة حرف بعد آخر أو إلى شرح عبارة «مع شرطة»، فسيخطئ العملاء في كتابته.",
                "بلا شرطات أو أرقام: حفظ salemplumbing.com وإملاؤه أسهل بكثير من salem-plumbing-24.com.",
                "قصير قدر الإمكان: الأسماء الأقصر تظهر بوضوح على الإيصالات واللافتات وشاشات الهواتف.",
                "انتبه لدمج الكلمات: اقرأ الحروف متصلة بلا مسافات قبل الشراء، حتى لا تكوّن كلمتان معًا عبارة غير مقصودة.",
              ],
            },
          ],
        },
        {
          id: "tld-choice",
          heading: "الاختيار بين ‎.com والامتداد المحلي",
          blocks: [
            { type: "p", text: "بالنسبة لمعظم الأنشطة التجارية الصغيرة، ينحصر الاختيار بين ‎.com ونطاق رمز بلدك (مثل ‎.sa أو ‎.ae أو ‎.eg أو ‎.jo)." },
            {
              type: "source",
              before: "بحسب ",
              links: [{ label: "إرشادات Google بشأن المواقع متعددة المناطق", href: "https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites?hl=en" }],
              after: "، ترسل امتدادات رموز البلدان إشارة واضحة إلى أن نشاطك يخدم بلدًا محددًا، بينما يُعامَل ‎.com على أنه عالمي. وإذا كان عملاؤك محليين في بلد واحد فقط وكان اسم ‎.com المطابق محجوزًا، فإن الامتداد الرئيسي لبلدك خيار عملي وموثوق.",
            },
          ],
        },
        {
          id: "ownership",
          heading: "سجّل النطاق دائمًا في حسابك الخاص",
          blocks: [
            { type: "p", text: "من أكثر الأخطاء كلفة التي يقع فيها أصحاب الأنشطة الصغيرة ترك مستقل أو وكالة أو صديق يشتري النطاق عبر حسابهم لدى جهة التسجيل. فإذا انتهى التعاون أو انقطع التواصل لاحقًا، قد تستغرق استعادة النطاق أسابيع، أو تفشل تمامًا إذا كان بريدهم الإلكتروني هو المسجّل بوصفه المالك." },
            { type: "p", text: "الطريقة الآمنة هي تسجيل النطاق بنفسك باستخدام بريد إلكتروني للعمل تحت سيطرتك، وتفعيل التجديد التلقائي، وحفظ بيانات الدخول إلى حساب جهة التسجيل في مكان آمن. وعند الاستعانة بأي شخص لبناء موقعك أو استضافته، امنحه صلاحية الوصول إلى إعدادات DNS، أو اطلب منه إرسال السجلات لإضافتها بنفسك، بدلًا من التنازل عن الملكية." },
          ],
        },
        {
          id: "checklist",
          heading: "مراجعة سريعة قبل الشراء",
          blocks: [
            { type: "p", text: "راجع هذه النقاط الخمس قبل إتمام التسجيل:" },
            {
              type: "ol",
              items: [
                { lead: "هل يطابق النطاق اسم نشاطك وصفحتك على Google؟", text: "التطابق يساعد العملاء على التأكد من أنهم في المكان الصحيح." },
                { lead: "هل يستطيع أي شخص كتابته بعد سماعه مرة واحدة؟", text: "جرّبه بصوت عالٍ مع صديق أو أحد أفراد العائلة." },
                { lead: "هل يبتعد عن العلامات التجارية والأسماء المشابهة؟", text: "ابحث عن الاسم أولًا حتى لا تختار اسمًا يسهل الخلط بينه وبين نشاط محلي آخر." },
                { lead: "هل النطاق مسجّل في حسابك أنت لدى جهة التسجيل؟", text: "تأكد من ظهور اسمك وبريدك الإلكتروني في بيانات صاحب التسجيل." },
                { lead: "هل يمكن ربطه بسهولة لاحقًا؟", text: "تحقّق من أن جهة التسجيل تتيح لك تعديل سجلات DNS من نوع A وCNAME دون رسوم إضافية." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "ابدأ البناء قبل الإفراط في التفكير في النطاق",
          blocks: [
            { type: "p", text: "لا حاجة إلى انتظار اسم النطاق المثالي لمعرفة ما يجب أن يقوله موقعك. فتجهيز صفحتك أولًا يوضّح في الغالب أي عنوان يناسبها أكثر." },
            { type: "p", text: "مع StacksGPT، يمكنك إنشاء معاينة مجانية من ملف نشاطك التجاري على Google على عنوان stacksgpt.com، ومراجعة النص على الهاتف والكمبيوتر، وربط نطاقك الخاص متى حان وقت النشر." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "اسم النطاق، موقع نشاط تجاري صغير، نشاط تجاري محلي",
    },
  },

  "what-photos-to-put-on-a-small-business-website": {
    en: {
      seoTitle: "What Photos to Put on a Small Business Website | StacksGPT",
      title: "What Photos Should You Put on a Small Business Website?",
      metaDescription: "See which real photos help customers trust a local business website, when to skip stock images, and how to take clear shots on your phone.",
      deck: "You do not need to hire a photographer to look trustworthy. Here are the real photos that help customers—and how to take them cleanly on your phone.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "REAL PHOTOS",
        leftTitle: "Your space & work",
        leftSub: "Outside · Inside · Team · Finished work",
        rightLabel: "AVOID",
        rightTitle: "Generic stock scenes",
        rightSub: "Fake offices · Staged handshakes · Clutter",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "Five to eight real photos taken on a modern phone are enough for most small business websites. Customers want to see what your entrance looks like, what it feels like inside, examples of your actual work, and who will serve them. Real, well-lit phone photos build more trust than polished stock images of strangers.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Why real photos beat stock images for local businesses",
          blocks: [
            { type: "p", text: "When someone visits a local dentist, café, salon, or plumber’s website, they are deciding whether to walk through your door or invite you into their home. Generic stock photos—like models in a spotless studio or a staged handshake—make it harder to tell whether your business is real and active." },
            { type: "p", text: "Real photos answer practical questions in seconds. A shot of your storefront helps someone recognize the building from the street, and a photo of finished work shows what you actually deliver." },
          ],
        },
        {
          id: "four-types",
          heading: "The four types of photos customers look for first",
          blocks: [
            { type: "p", text: "You do not need dozens of pictures to cover what matters:" },
            {
              type: "ul",
              items: [
                "The outside or your vehicle: Show your storefront, sign, or branded work van so customers know what to look for when they arrive.",
                "The inside or workspace: Give people a clear look at your waiting room, dining area, studio, or treatment room.",
                "Your work or products: Show finished projects, dishes, haircuts, or repairs—before-and-after shots work especially well for trades and design.",
                "You or your team: A relaxed, natural photo of the people behind the business makes reaching out feel more personal.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "How to take clear website photos on your phone",
          blocks: [
            { type: "p", text: "A smartphone camera is more than capable if you follow a few simple habits:" },
            {
              type: "ul",
              items: [
                "Use natural daylight: Open curtains or shoot near a window, and turn off harsh overhead lights when they cast yellow shadows.",
                "Wipe the lens first: A quick wipe removes pocket smudges that make indoor shots look hazy.",
                "Tidy the background: Clear away stray boxes, cables, or clutter before taking the shot—do not rely on cropping everything out later.",
                "Shoot horizontally for wide banners: Keep a few landscape shots for the top of your page, and leave a little breathing room around the subject.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Keep photos fast and readable on mobile",
          blocks: [
            { type: "p", text: "Large, unoptimized photos can slow down a page on mobile data, and search engines also rely on clear image context." },
            {
              type: "source",
              before: "Google’s ",
              links: [
                { label: "image SEO best practices", href: "https://developers.google.com/search/docs/appearance/google-images?hl=en" },
                { label: "Business Profile photo guidelines", href: "https://support.google.com/business/answer/6103862?hl=en" },
              ],
              between: " recommend placing images near relevant text with descriptive alt text and fast-loading formats, while Google’s ",
              after: " note that photos should be in focus, well lit, and represent your real location without heavy filters or text overlays.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "A quick check before you publish",
          blocks: [
            { type: "p", text: "Review your photos against these five points before going live:" },
            {
              type: "ol",
              items: [
                { lead: "Can a first-time visitor recognize your business?", text: "Check that at least one photo shows your real space or work." },
                { lead: "Are all photos sharp and well lit?", text: "Replace blurry, dark, or sideways shots before going live." },
                { lead: "Do you have permission for people in the frame?", text: "Confirm staff or customers are comfortable appearing on your site." },
                { lead: "Did you remove generic stock placeholders?", text: "Keep only images that genuinely represent your business." },
                { lead: "Do the photos look clean on a phone screen?", text: "Preview your page on mobile to make sure faces and details are not awkwardly cropped." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start with the photos already on your Google listing",
          blocks: [
            { type: "p", text: "If you have already added photos of your business to Google Maps, you do not need to hunt through folders to start your website." },
            { type: "p", text: "With StacksGPT, you can pull your Google Business Profile photos into a draft homepage preview, check how they look on phone and desktop, and update your Google listing whenever you want fresh photos to appear." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "website photos, small-business website, local business",
    },
    de: {
      seoTitle: "Welche Fotos auf eine Firmenwebsite gehören | StacksGPT",
      title: "Welche Fotos gehören auf die Website eines kleinen Unternehmens?",
      metaDescription: "Welche echten Fotos auf einer Firmenwebsite Vertrauen schaffen, wann Stockfotos stören und wie Ihnen klare Aufnahmen mit dem Smartphone gelingen.",
      deck: "Sie brauchen kein teures Fotoshooting, um seriös zu wirken. Diese echten Aufnahmen helfen Kunden weiter – und gelingen mit dem eigenen Smartphone.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "ECHTE FOTOS",
        leftTitle: "Räume & Arbeit",
        leftSub: "Außen · Innen · Team · Projekte",
        rightLabel: "VERMEIDEN",
        rightTitle: "Beliebige Stockbilder",
        rightSub: "Fremde Büros · Gestellte Szenen",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Fünf bis acht echte Fotos vom Smartphone reichen für die meisten Firmenwebsites völlig aus. Besucher möchten sehen, wie Ihr Eingang aussieht, wie es innen wirkt, was Sie konkret leisten und wer sie bedient. Klare, authentische Aufnahmen schaffen deutlich mehr Vertrauen als austauschbare Stockfotos.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Warum echte Fotos besser wirken als Stockbilder",
          blocks: [
            { type: "p", text: "Wer die Website einer Zahnarztpraxis, eines Cafés, Salons oder Handwerksbetriebs öffnet, möchte wissen, was ihn vor Ort erwartet. Allgemeine Kaufbilder mit fremden Models erschweren es Besuchern einzuschätzen, ob ein Betrieb wirklich aktiv und nahbar ist." },
            { type: "p", text: "Echte Aufnahmen beantworten praktische Fragen sofort: Ein Foto der Fassade hilft bei der Orientierung auf der Straße, und ein Bild abgeschlossener Arbeit zeigt Ihre Qualität ohne viele Worte." },
          ],
        },
        {
          id: "four-types",
          heading: "Vier Fotoarten, nach denen Kunden zuerst suchen",
          blocks: [
            { type: "p", text: "Mit wenigen gezielten Motiven decken Sie alles Wichtige ab:" },
            {
              type: "ul",
              items: [
                "Außenansicht oder Firmenfahrzeug: Zeigen Sie Eingang, Schild oder beschriftetes Fahrzeug, damit Kunden Sie leicht finden.",
                "Innenräume oder Arbeitsplatz: Geben Sie einen Einblick in Empfang, Gastraum, Studio oder Behandlungszimmer.",
                "Ihre Arbeit oder Produkte: Zeigen Sie fertige Projekte, Gerichte, Haarschnitte oder Reparaturen – Vorher-nachher-Bilder sind im Handwerk besonders hilfreich.",
                "Sie und Ihr Team: Ein natürliches Foto der Menschen im Betrieb macht die Kontaktaufnahme persönlicher.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "So gelingen klare Fotos mit dem Smartphone",
          blocks: [
            { type: "p", text: "Eine moderne Handykamera reicht völlig aus, wenn Sie ein paar einfache Dinge beachten:" },
            {
              type: "ul",
              items: [
                "Tageslicht nutzen: Öffnen Sie Vorhänge oder fotografieren Sie in Fensternähe und vermeiden Sie grelles Deckenlicht mit Gelbstich.",
                "Linse kurz abwischen: Ein Wisch entfernt Fingerabdrücke, durch die Innenaufnahmen sonst milchig wirken.",
                "Hintergrund aufräumen: Räumen Sie Kartons, Kabel oder Putzmittel vor dem Auslösen weg statt später mühsam zuzuschneiden.",
                "Querformat für Kopfbereiche: Machen Sie ein paar Queraufnahmen mit etwas Platz rund um das Motiv für breite Bereiche oben auf der Seite.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Bilder mobil schnell und sauber halten",
          blocks: [
            { type: "p", text: "Zu große Bilddateien verlangsamen die Seite unterwegs, und Suchmaschinen achten auf einen klaren Bildkontext." },
            {
              type: "source",
              before: "Googles ",
              links: [
                { label: "Best Practices für Bilder-SEO", href: "https://developers.google.com/search/docs/appearance/google-images?hl=de" },
                { label: "Fotorichtlinien für Unternehmensprofile", href: "https://support.google.com/business/answer/6103862?hl=de" },
              ],
              between: " empfehlen sprechende Dateinamen, Alt-Texte und schnelle Formate, während die ",
              after: " betonen, dass Aufnahmen scharf und gut beleuchtet sein sollten und Ihren echten Standort ohne starke Filter oder Texteinblendungen zeigen.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Kurze Prüfung vor der Veröffentlichung",
          blocks: [
            { type: "p", text: "Prüfen Sie Ihre Bilder vor dem Livegang anhand dieser fünf Punkte:" },
            {
              type: "ol",
              items: [
                { lead: "Erkennt ein neuer Besucher Ihren Betrieb sofort?", text: "Mindestens ein Bild sollte echte Räume oder echte Arbeit zeigen." },
                { lead: "Sind alle Fotos scharf und hell genug?", text: "Tauschen Sie dunkle, verwackelte oder gedrehte Bilder vorher aus." },
                { lead: "Liegt für abgebildete Personen eine Erlaubnis vor?", text: "Klären Sie vorab, ob Mitarbeitende oder Kunden mit der Veröffentlichung einverstanden sind." },
                { lead: "Wurden Platzhalter-Stockfotos entfernt?", text: "Behalten Sie nur Aufnahmen, die wirklich zu Ihrem Betrieb gehören." },
                { lead: "Sehen die Ausschnitte auf dem Handy gut aus?", text: "Prüfen Sie die mobile Vorschau, damit Gesichter oder Schilder nicht abgeschnitten werden." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Mit den Fotos starten, die schon bei Google sind",
          blocks: [
            { type: "p", text: "Wenn Sie bereits Bilder in Google Maps hochgeladen haben, müssen Sie nicht erst Ordner durchsuchen." },
            { type: "p", text: "Mit StacksGPT übernehmen Sie die Fotos aus Ihrem Google Unternehmensprofil direkt in einen Startseiten-Entwurf, prüfen die Darstellung auf Handy und Computer und halten Ihre Bilder über Ihren Google-Eintrag aktuell." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Website-Fotos, Firmenwebsite, lokales Unternehmen",
    },
    fr: {
      seoTitle: "Quelles photos mettre sur votre site web ? | StacksGPT",
      title: "Quelles photos mettre sur le site web d’une petite entreprise ?",
      metaDescription: "Découvrez quelles vraies photos rassurent vos clients sur un site local, quand éviter les images génériques et comment réussir vos clichés au téléphone.",
      deck: "Inutile de faire appel à un photographe pour inspirer confiance. Voici les photos réelles qui aident vos clients et comment les réussir avec votre téléphone.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "VRAIES PHOTOS",
        leftTitle: "Votre lieu & travail",
        leftSub: "Façade · Intérieur · Équipe · Projets",
        rightLabel: "À ÉVITER",
        rightTitle: "Images génériques",
        rightSub: "Faux bureaux · Poignées de main",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Cinq à huit vraies photos prises au smartphone suffisent pour la plupart des sites d’entreprises locales. Les visiteurs veulent voir votre façade, votre intérieur, des exemples concrets de votre travail et les personnes qui les accueillent. Des clichés authentiques rassurent bien davantage que des images de banque génériques.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Pourquoi les vraies photos rassurent plus que les images de banque",
          blocks: [
            { type: "p", text: "Lorsqu’un client consulte le site d’un dentiste, d’un café, d’un salon ou d’un artisan, il cherche à savoir à quoi s’attendre. Les photos génériques de bureaux parfaits ou de poignées de main mises en scène donnent une impression impersonnelle." },
            { type: "p", text: "Des photos réelles répondent immédiatement à des questions pratiques : reconnaître la devanture dans la rue, voir l’ambiance du lieu ou vérifier la qualité d’une réalisation." },
          ],
        },
        {
          id: "four-types",
          heading: "Les quatre types de photos que vos clients cherchent d’abord",
          blocks: [
            { type: "p", text: "Quelques prises de vue ciblées couvrent l’essentiel :" },
            {
              type: "ul",
              items: [
                "L’extérieur ou votre véhicule : Montrez votre vitrine, votre enseigne ou votre utilitaire pour faciliter le repérage.",
                "L’intérieur ou votre espace de travail : Présentez votre salle d’attente, votre salle de restaurant, votre atelier ou votre cabinet.",
                "Vos réalisations ou produits : Montrez des chantiers terminés, des plats, des coupes ou des réparations ; les photos avant/après parlent d’elles-mêmes.",
                "Vous ou votre équipe : Un portrait simple et naturel humanise votre activité avant même le premier appel.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Comment réussir de belles photos au smartphone",
          blocks: [
            { type: "p", text: "Un téléphone récent suffit largement avec quelques réflexes simples :" },
            {
              type: "ul",
              items: [
                "Profiter de la lumière naturelle : Ouvrez les volets ou photographiez près d’une fenêtre et éteignez les éclairages trop jaunes si possible.",
                "Essuyer l’objectif : Un geste rapide évite le voile flou dû aux traces de doigts.",
                "Dégager l’arrière-plan : Rangez cartons, câbles et produits avant la prise de vue plutôt que de recadrer plus tard.",
                "Prendre quelques vues horizontales : Le format paysage s’adapte mieux au haut de page avec de l’espace autour du sujet.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Garder des images rapides et lisibles sur mobile",
          blocks: [
            { type: "p", text: "Des fichiers trop lourds ralentissent l’affichage sur téléphone et nuisent à la compréhension de la page." },
            {
              type: "source",
              before: "Les ",
              links: [
                { label: "bonnes pratiques SEO pour les images de Google", href: "https://developers.google.com/search/docs/appearance/google-images?hl=fr" },
                { label: "règles relatives aux photos d’établissement", href: "https://support.google.com/business/answer/6103862?hl=fr" },
              ],
              between: " recommandent des noms de fichiers et textes alternatifs descriptifs ainsi que des formats légers, tandis que les ",
              after: " rappellent que les images doivent être nettes, bien éclairées et fidèles à votre lieu réel, sans filtres excessifs ni texte superposé.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Vérification rapide avant de publier",
          blocks: [
            { type: "p", text: "Passez ces cinq points en revue avant de mettre vos images en ligne :" },
            {
              type: "ol",
              items: [
                { lead: "Un nouveau visiteur reconnaît-il votre entreprise ?", text: "Au moins une photo doit montrer votre vrai lieu ou votre travail." },
                { lead: "Toutes les images sont-elles nettes et lumineuses ?", text: "Écartez les clichés flous, sombres ou mal orientés." },
                { lead: "Avez-vous l’accord des personnes visibles ?", text: "Vérifiez que vos collègues ou clients acceptent d’apparaître en ligne." },
                { lead: "Avez-vous retiré les images de remplacement génériques ?", text: "Ne gardez que des visuels authentiques." },
                { lead: "Le cadrage reste-t-il propre sur mobile ?", text: "Contrôlez l’aperçu sur téléphone pour éviter qu’un visage ou une enseigne ne soit coupé." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partir des photos déjà présentes sur votre fiche Google",
          blocks: [
            { type: "p", text: "Si vous avez déjà ajouté des photos sur Google Maps, inutile de tout recommencer." },
            { type: "p", text: "Avec StacksGPT, vous récupérez les photos de votre fiche d’établissement Google dans un aperçu de site web, vérifiez leur rendu sur mobile et ordinateur et les mettez à jour directement depuis votre fiche Google." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "photos site web, site web d’entreprise, entreprise locale",
    },
    es: {
      seoTitle: "Qué fotos poner en la web de su negocio | StacksGPT",
      title: "¿Qué fotos debe incluir en la web de su pequeño negocio?",
      metaDescription: "Descubra qué fotos reales generan confianza en la web de un negocio local, cuándo evitar fotos de archivo y cómo hacer buenas tomas con el móvil.",
      deck: "No necesita contratar a un fotógrafo profesional para transmitir confianza. Estas fotos reales ayudan a sus clientes y puede hacerlas con su propio teléfono.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "FOTOS REALES",
        leftTitle: "Su local y trabajo",
        leftSub: "Fachada · Interior · Equipo · Trabajos",
        rightLabel: "EVITAR",
        rightTitle: "Fotos de archivo",
        rightSub: "Oficinas irreales · Poses forzadas",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Entre cinco y ocho fotos reales hechas con un teléfono actual bastan para la mayoría de las webs de negocios pequeños. Los clientes quieren ver su fachada, el interior del local, ejemplos reales de su trabajo y quién les va a atender. Las fotos auténticas generan mucha más confianza que las imágenes de archivo.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Por qué las fotos reales funcionan mejor que las de archivo",
          blocks: [
            { type: "p", text: "Cuando alguien entra en la web de un dentista, cafetería, peluquería o fontanero, está decidiendo si acudir al local o llamarle a casa. Las fotos genéricas de personas posando en oficinas irreales dificultan saber cómo es su negocio de verdad." },
            { type: "p", text: "Las imágenes reales resuelven dudas al instante: una foto de la entrada ayuda a reconocer la calle y una de trabajos terminados demuestra lo que sabe hacer." },
          ],
        },
        {
          id: "four-types",
          heading: "Los cuatro tipos de fotos que buscan primero los clientes",
          blocks: [
            { type: "p", text: "Con unas pocas tomas bien elegidas cubre lo esencial:" },
            {
              type: "ul",
              items: [
                "El exterior o su vehículo: Muestre su fachada, rótulo o furgoneta rotulada para que le reconozcan al llegar.",
                "El interior o zona de trabajo: Enseñe la recepción, el salón, la consulta o el taller tal como es.",
                "Sus trabajos o productos: Incluya proyectos terminados, platos, cortes o reparaciones; el antes y después ayuda mucho en oficios y diseño.",
                "Usted o su equipo: Una foto natural de las personas del negocio hace que el contacto resulte cercano.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Cómo hacer buenas fotos para su web con el móvil",
          blocks: [
            { type: "p", text: "La cámara de su teléfono es suficiente si cuida cuatro detalles sencillos:" },
            {
              type: "ul",
              items: [
                "Aproveche la luz natural: Abra persianas o haga la foto cerca de una ventana, evitando luces amarillas intensas si no hacen falta.",
                "Limpie la lente: Un toque rápido quita huellas que dejan las fotos interiores borrosas.",
                "Despeje el fondo: Retire cajas, cables o botes antes de disparar en lugar de intentar recortarlos después.",
                "Haga tomas horizontales para cabeceras: Deje un poco de aire alrededor del motivo en las fotos apaisadas para la parte superior.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Mantenga las fotos ligeras y claras en móvil",
          blocks: [
            { type: "p", text: "Las imágenes demasiado pesadas ralentizan la carga con datos móviles y dificultan la lectura." },
            {
              type: "source",
              before: "Las ",
              links: [
                { label: "buenas prácticas de Google para imágenes", href: "https://developers.google.com/search/docs/appearance/google-images?hl=es" },
                { label: "directrices de fotos para perfiles de empresa", href: "https://support.google.com/business/answer/6103862?hl=es" },
              ],
              between: " aconsejan usar nombres de archivo y textos alternativos descriptivos junto con formatos rápidos, mientras que las ",
              after: " indican que deben estar enfocadas, bien iluminadas y mostrar su negocio real sin filtros exagerados ni texto encima.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Comprobación rápida antes de publicar",
          blocks: [
            { type: "p", text: "Revise estos cinco puntos antes de subir sus imágenes:" },
            {
              type: "ol",
              items: [
                { lead: "¿Un cliente nuevo reconoce su negocio al instante?", text: "Al menos una imagen debe mostrar su espacio o trabajo real." },
                { lead: "¿Están todas las fotos nítidas y bien iluminadas?", text: "Descarte las tomas oscuras, movidas o giradas." },
                { lead: "¿Tiene permiso de las personas que aparecen?", text: "Confirme que su equipo o clientes están de acuerdo." },
                { lead: "¿Ha quitado todas las fotos genéricas de relleno?", text: "Deje solo imágenes auténticas de su actividad." },
                { lead: "¿Se ven bien en la pantalla del teléfono?", text: "Revise la vista móvil para que no se corten caras ni carteles." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Empiece con las fotos que ya tiene en Google",
          blocks: [
            { type: "p", text: "Si ya subió fotos a su ficha de Google Maps, no hace falta buscarlas desde cero." },
            { type: "p", text: "Con StacksGPT, puede traer las fotos de su Perfil de Empresa de Google a un borrador de portada, revisar cómo quedan en móvil y ordenador y mantenerlas al día desde su ficha de Google." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "fotos para web, web para negocios, negocio local",
    },
    it: {
      seoTitle: "Quali foto mettere sul sito aziendale | StacksGPT",
      title: "Quali foto mettere sul sito di una piccola impresa?",
      metaDescription: "Scopra quali foto reali aumentano la fiducia sul sito di un’attività locale, quando evitare gli scatti d’archivio e come fotografare bene dal telefono.",
      deck: "Non serve assumere un fotografo per dare un’impressione curata. Ecco gli scatti reali che aiutano i clienti e come farli bene con il telefono.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "FOTO REALI",
        leftTitle: "Spazi e lavoro",
        leftSub: "Esterno · Interno · Team · Progetti",
        rightLabel: "DA EVITARE",
        rightTitle: "Scatti d’archivio",
        rightSub: "Uffici finti · Pose generiche",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Cinque-otto foto reali scattate con uno smartphone recente bastano per la maggior parte dei siti locali. I clienti vogliono vedere l’ingresso, gli interni, esempi concreti del Suo lavoro e chi li accoglierà. Foto autentiche e ben illuminate trasmettono molta più fiducia rispetto alle immagini d’archivio.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Perché le foto reali funzionano meglio di quelle d’archivio",
          blocks: [
            { type: "p", text: "Chi visita il sito di un dentista, di un bar, di un salone o di un idraulico sta decidendo se entrare in sede o chiamarLa a casa. Le foto generiche di persone sconosciute in uffici perfetti rendono difficile capire com’è davvero l’attività." },
            { type: "p", text: "Gli scatti reali rispondono subito alle domande pratiche: mostrano la vetrina su strada, l’ambiente interno e i risultati reali del Suo lavoro." },
          ],
        },
        {
          id: "four-types",
          heading: "I quattro tipi di foto che i clienti cercano per primi",
          blocks: [
            { type: "p", text: "Bastano pochi soggetti mirati:" },
            {
              type: "ul",
              items: [
                "L’esterno o il furgone aziendale: Mostri l’insegna, l’ingresso o il mezzo aziendale per farsi riconoscere subito.",
                "Gli interni o l’area di lavoro: Faccia vedere la sala d’attesa, i tavoli, lo studio o il laboratorio.",
                "I Suoi lavori o prodotti: Inserisca lavori finiti, piatti, tagli o riparazioni; il prima e dopo è molto utile per artigiani e designer.",
                "Lei o il Suo team: Uno scatto naturale delle persone che lavorano in azienda rende più semplice il primo contatto.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Come fare foto chiare con il telefono",
          blocks: [
            { type: "p", text: "La fotocamera dello smartphone è più che sufficiente seguendo poche regole pratiche:" },
            {
              type: "ul",
              items: [
                "Usi la luce naturale: Apra le tende o scatti vicino a una finestra, evitando luci artificiali troppo gialle.",
                "Pulisca la lente prima di scattare: Toglie subito la patina opaca lasciata dalle dita.",
                "Sgomberi lo sfondo: Sposti scatole, cavi o flaconi prima dello scatto invece di doverli tagliare dopo.",
                "Scatti in orizzontale per le testate: Lasci un po’ di spazio attorno al soggetto per adattarlo bene in alto sulla pagina.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Mantenere le immagini veloci e leggibili su mobile",
          blocks: [
            { type: "p", text: "File troppo pesanti rallentano il caricamento su rete mobile." },
            {
              type: "source",
              before: "Le ",
              links: [
                { label: "linee guida di Google per le immagini", href: "https://developers.google.com/search/docs/appearance/google-images?hl=it" },
                { label: "norme sulle foto del profilo", href: "https://support.google.com/business/answer/6103862?hl=it" },
              ],
              between: " consigliano nomi file e testi alternativi descrittivi insieme a formati leggeri, mentre le ",
              after: " precisano che le immagini devono essere nitide, ben illuminate e reali, senza filtri pesanti o testi sovrapposti.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Controllo rapido prima di pubblicare",
          blocks: [
            { type: "p", text: "Verifichi questi cinque punti prima di mettere online le foto:" },
            {
              type: "ol",
              items: [
                { lead: "Un nuovo visitatore riconosce la Sua attività?", text: "Almeno una foto deve mostrare i Suoi spazi o lavori reali." },
                { lead: "Tutti gli scatti sono nitidi e luminosi?", text: "Sostituisca le foto sfocate, scure o ruotate." },
                { lead: "Ha il consenso delle persone ritratte?", text: "Si assicuri che collaboratori o clienti siano d’accordo." },
                { lead: "Ha tolto eventuali immagini d’archivio segnaposto?", text: "Tenga solo foto autentiche." },
                { lead: "Il taglio funziona sullo schermo dello smartphone?", text: "Verifichi l’anteprima mobile per non tagliare volti o insegne." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partire dalle foto già presenti su Google",
          blocks: [
            { type: "p", text: "Se ha già caricato foto su Google Maps, non deve cercarle da capo." },
            { type: "p", text: "Con StacksGPT, può importare le foto del Suo Profilo dell’attività su Google in un’anteprima della homepage, controllarne la resa su telefono e computer e aggiornarle direttamente dalla scheda Google." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "foto sito web, sito web aziendale, attività locale",
    },
    nl: {
      seoTitle: "Welke foto’s zet je op je bedrijfswebsite? | StacksGPT",
      title: "Welke foto’s zet u op de website van een klein bedrijf?",
      metaDescription: "Lees welke echte foto’s vertrouwen wekken op een lokale bedrijfswebsite, wanneer u stockfoto’s beter weglaat en hoe u scherp fotografeert met uw telefoon.",
      deck: "U hebt geen dure fotograaf nodig om professioneel over te komen. Deze echte foto’s helpen klanten direct verder en maakt u gewoon met uw telefoon.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "ECHTE FOTO’S",
        leftTitle: "Uw zaak & werk",
        leftSub: "Buitenkant · Binnen · Team · Resultaat",
        rightLabel: "VERMIJDEN",
        rightTitle: "Gladde stockfoto’s",
        rightSub: "Nepkantoren · Gekunstelde poses",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Vijf tot acht echte foto’s van een moderne smartphone zijn voor de meeste bedrijfswebsites genoeg. Klanten willen zien hoe uw gevel eruitziet, hoe het binnen oogt, welk werk u levert en wie er achter het bedrijf zit. Heldere, echte foto’s wekken veel meer vertrouwen dan gladde stockfoto’s.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Waaron echte foto’s beter werken dan stockfoto’s",
          blocks: [
            { type: "p", text: "Wie de website van een tandarts, café, kapper of loodgieter opent, wil weten waar hij aan toe is. Algemene stockfoto’s met onbekende mensen in een modelkantoor maken het lastiger om uw echte bedrijf voor zich te zien." },
            { type: "p", text: "Echte beelden beantwoorden praktische vragen in één oogopslag: een foto van de voorgevel helpt bij het vinden van de deur, en foto’s van afgerond werk tonen direct wat u kunt." },
          ],
        },
        {
          id: "four-types",
          heading: "De vier soorten foto’s waar bezoekers het eerst naar kijken",
          blocks: [
            { type: "p", text: "Met een paar gerichte opnamen dekt u alles af:" },
            {
              type: "ul",
              items: [
                "De buitenkant of uw bedrijfsbus: Laat uw gevel, bord of bestickerde bus zien zodat bezoekers u herkennen.",
                "Binnenkant of werkruimte: Geef een eerlijke indruk van uw wachtkamer, zaak, studio of werkplaats.",
                "Uw werk of producten: Toon opgeleverde klussen, gerechten, kapsels of reparaties; voor-en-nafoto’s werken bij vakwerk erg goed.",
                "U of uw team: Een ontspannen, echte foto van de mensen maakt contact opnemen laagdrempeliger.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Scherpe websitefoto’s maken met uw telefoon",
          blocks: [
            { type: "p", text: "Een smartphonecamera is ruim voldoende als u let op vier gewoonten:" },
            {
              type: "ul",
              items: [
                "Gebruik daglicht: Doe gordijnen open of fotografeer bij een raam en zet geel kunstlicht liever uit.",
                "Veeg eerst de lens schoon: Een snelle veeg voorkomt wazige binnenshots door vingerafdrukken.",
                "Ruim de achtergrond op: Zet dozen, snoeren of schoonmaakspullen vooraf weg in plaats van later te moeten snijden.",
                "Maak liggende foto’s voor brede balken: Houd wat ruimte rond het onderwerp voor foto’s bovenaan de pagina.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Houd foto’s snel en duidelijk op mobiel",
          blocks: [
            { type: "p", text: "Zware bestanden vertragen het laden op mobiel internet." },
            {
              type: "source",
              before: "Google’s ",
              links: [
                { label: "richtlijnen voor afbeeldingen in Search", href: "https://developers.google.com/search/docs/appearance/google-images?hl=nl" },
                { label: "fotorichtlijnen voor Bedrijfsprofielen", href: "https://support.google.com/business/answer/6103862?hl=nl" },
              ],
              between: " adviseren duidelijke bestandsnamen, alt-teksten en snelle formaten, terwijl de ",
              after: " vragen om scherpe, goed belichte beelden van uw echte locatie zonder zware filters of tekst erop.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Snelle controle voor publicatie",
          blocks: [
            { type: "p", text: "Loop deze vijf punten na voordat u publiceert:" },
            {
              type: "ol",
              items: [
                { lead: "Herkent een nieuwe bezoeker uw bedrijf meteen?", text: "Zorg dat minstens één foto uw echte ruimte of werk toont." },
                { lead: "Zijn alle beelden scherp en goed belicht?", text: "Vervang donkere, bewogen of gekantelde opnamen." },
                { lead: "Hebt u toestemming van mensen in beeld?", text: "Vraag vooraf akkoord aan medewerkers of klanten." },
                { lead: "Zijn tijdelijke stockfoto’s verwijderd?", text: "Gebruik alleen eigen, echte beelden." },
                { lead: "Klopt de uitsnede op een telefoonscherm?", text: "Bekijk de mobiele voorvertoning zodat gezichten en borden niet worden afgesneden." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Begin met de foto’s die al op Google staan",
          blocks: [
            { type: "p", text: "Hebt u al foto’s op Google Maps gezet, dan hoeft u niet opnieuw te zoeken." },
            { type: "p", text: "Met StacksGPT haalt u de foto’s van uw Google Bedrijfsprofiel direct in een homepage-voorbeeld, bekijkt u het resultaat op telefoon en desktop en blijft alles gelijk met uw Google-vermelding." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "websitefoto’s, zakelijke website, lokaal bedrijf",
    },
    pt: {
      seoTitle: "Que fotos colocar no site da sua empresa | StacksGPT",
      title: "Que fotos deve colocar no site da sua pequena empresa?",
      metaDescription: "Veja que fotos reais geram confiança no site de um negócio local, quando evitar imagens de banco e como tirar boas fotografias com o telemóvel.",
      deck: "Não precisa de contratar um fotógrafo para passar credibilidade. Estas fotografias reais ajudam os clientes e podem ser tiradas com o seu telemóvel.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "FOTOS REAIS",
        leftTitle: "Espaço e trabalho",
        leftSub: "Fachada · Interior · Equipa · Projetos",
        rightLabel: "EVITAR",
        rightTitle: "Imagens de banco",
        rightSub: "Escritórios irreais · Poses genéricas",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "Cinco a oito fotos reais tiradas num telemóvel recente chegam para a maioria dos sites de negócios locais. Os visitantes querem ver a entrada, o interior, exemplos reais do seu trabalho e quem os vai atender. Fotos verdadeiras e bem iluminadas geram muito mais confiança do que imagens genéricas de banco.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Porque as fotos reais superam as imagens de banco",
          blocks: [
            { type: "p", text: "Quando alguém visita o site de um dentista, café, cabeleireiro ou canalizador, está a decidir se entra pela porta ou se o chama a casa. Fotos genéricas de pessoas desconhecidas em espaços artificiais não mostram como o seu negócio realmente funciona." },
            { type: "p", text: "As fotografias reais respondem a dúvidas práticas em segundos: mostram a fachada para orientar quem chega e comprovam o resultado do seu trabalho." },
          ],
        },
        {
          id: "four-types",
          heading: "Os quatro tipos de fotos que os clientes procuram primeiro",
          blocks: [
            { type: "p", text: "Com poucos registos bem pensados cobre o essencial:" },
            {
              type: "ul",
              items: [
                "O exterior ou a viatura da empresa: Mostre a montra, a placa ou a carrinha identificada para facilitar a chegada.",
                "O interior ou espaço de trabalho: Dê a conhecer a receção, a sala, o consultório ou a oficina tal como são.",
                "Os seus trabalhos ou produtos: Partilhe obras concluídas, pratos, cortes ou reparações; imagens de antes e depois funcionam muito bem.",
                "Você ou a sua equipa: Uma foto natural das pessoas que atendem torna o primeiro contacto mais próximo.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Como tirar boas fotos para o site com o telemóvel",
          blocks: [
            { type: "p", text: "A câmara do telemóvel resolve tudo com alguns cuidados simples:" },
            {
              type: "ul",
              items: [
                "Aproveite a luz natural: Abra cortinas ou fotografe perto de uma janela, evitando luzes amarelas fortes quando possível.",
                "Limpe a lente antes: Um toque rápido tira marcas de dedos que deixam o interior enevoado.",
                "Arrume o fundo: Afaste caixas, cabos ou embalagens antes de fotografar em vez de recortar tudo depois.",
                "Tire algumas fotos horizontais: O formato paisagem adapta-se melhor ao topo da página com margem em volta do tema.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Mantenha as fotos rápidas e nítidas no telemóvel",
          blocks: [
            { type: "p", text: "Ficheiros muito pesados atrasam a abertura em dados móveis." },
            {
              type: "source",
              before: "As ",
              links: [
                { label: "boas práticas da Google para imagens", href: "https://developers.google.com/search/docs/appearance/google-images?hl=pt-PT" },
                { label: "diretrizes de fotos para perfis", href: "https://support.google.com/business/answer/6103862?hl=pt-PT" },
              ],
              between: " recomendam nomes de ficheiro e texto alternativo descritivos junto com formatos rápidos, enquanto as ",
              after: " pedem imagens focadas, bem iluminadas e reais, sem filtros excessivos nem texto por cima.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Verificação rápida antes de publicar",
          blocks: [
            { type: "p", text: "Confirme estes cinco pontos antes de publicar:" },
            {
              type: "ol",
              items: [
                { lead: "Um cliente novo reconhece a sua empresa?", text: "Pelo menos uma foto deve mostrar o espaço ou trabalho real." },
                { lead: "Todas as imagens estão nítidas e bem iluminadas?", text: "Substitua fotos tremidas, escuras ou rodadas." },
                { lead: "Tem autorização das pessoas que aparecem?", text: "Confirme se colegas ou clientes concordam." },
                { lead: "Retirou todas as imagens de banco provisórias?", text: "Deixe apenas registos reais do negócio." },
                { lead: "O enquadramento funciona no ecrã do telemóvel?", text: "Veja a pré-visualização móvel para garantir que rostos e letreiros não ficam cortados." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Comece com as fotos que já tem no Google",
          blocks: [
            { type: "p", text: "Se já colocou fotos no Google Maps, não precisa de procurar tudo de novo." },
            { type: "p", text: "Com o StacksGPT, pode trazer as fotos do seu Perfil da Empresa no Google para um rascunho de página inicial, confirmar o aspeto no telemóvel e no computador e mantê-las atualizadas na sua ficha Google." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "fotos para site, site empresarial, negócio local",
    },
    pl: {
      seoTitle: "Jakie zdjęcia dodać na stronę firmy? | StacksGPT",
      title: "Jakie zdjęcia dodać na stronę internetową małej firmy?",
      metaDescription: "Sprawdź, jakie prawdziwe zdjęcia budują zaufanie na stronie lokalnej firmy, kiedy unikać zdjęć stockowych i jak zrobić dobre ujęcia telefonem.",
      deck: "Nie musisz zamawiać drogiej sesji, żeby wyglądać wiarygodnie. Zobacz, jakie prawdziwe zdjęcia przekonują klientów i jak zrobić je zwykłym telefonem.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "PRAWDZIWE ZDJĘCIA",
        leftTitle: "Lokal i realizacje",
        leftSub: "Zewnątrz · Wnętrze · Zespół · Prace",
        rightLabel: "UNIKAJ",
        rightTitle: "Zdjęć ze stocków",
        rightSub: "Sztuczne biura · Pozowane ujęcia",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Pięć do ośmiu prawdziwych zdjęć z nowoczesnego telefonu w zupełności wystarczy na stronę małej firmy. Klienci chcą zobaczyć wejście do lokalu, wnętrze, efekty Twojej pracy oraz ludzi, z którymi będą rozmawiać. Wyraźne, naturalne zdjęcia budują dużo większe zaufanie niż katalogowe fotografie ze stocków.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "Dlaczego prawdziwe zdjęcia wygrywają ze stockami",
          blocks: [
            { type: "p", text: "Gdy ktoś otwiera stronę dentysty, kawiarni, salonu czy hydraulika, chce wiedzieć, czego się spodziewać. Ogólne zdjęcia obcych ludzi w sterylnych wnętrzach utrudniają ocenę, czy firma naprawdę działa na miejscu." },
            { type: "p", text: "Prawdziwe fotografie odpowiadają na praktyczne pytania od razu: zdjęcie witryny ułatwia trafienie pod właściwe drzwi, a ujęcia wykonanych prac pokazują Twój poziom bez zbędnych haseł." },
          ],
        },
        {
          id: "four-types",
          heading: "Cztery rodzaje zdjęć, których klienci szukają najpierw",
          blocks: [
            { type: "p", text: "Kilka przemyślanych kadrów załatwia wszystko, co najważniejsze:" },
            {
              type: "ul",
              items: [
                "Zewnątrz budynku lub auto firmowe: Pokaż szyld, wejście albo oklejony samochód, żeby klient łatwo Cię rozpoznał.",
                "Wnętrze lub miejsce pracy: Zaprezentuj poczekalnię, salę, gabinet czy warsztat tak, jak wyglądają na co dzień.",
                "Twoja praca lub produkty: Dodaj zdjęcia ukończonych zleceń, dań, fryzur czy napraw; ujęcia przed i po świetnie sprawdzają się w usługach.",
                "Ty lub zespół: Swobodne, naturalne zdjęcie osób pracujących w firmie ułatwia pierwszy kontakt.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "Jak zrobić dobre zdjęcia na stronę telefonem",
          blocks: [
            { type: "p", text: "Aparat w smartfonie spokojnie wystarczy, jeśli zastosujesz cztery proste zasady:" },
            {
              type: "ul",
              items: [
                "Korzystaj ze światła dziennego: Odsłoń okna lub fotografuj przy świetle z zewnątrz i unikaj ostrego, żółtego światła sufitowego.",
                "Przetrzyj obiektyw przed zdjęciem: Szybkie przetarcie usuwa smugi, przez które kadry w środku bywają zamglone.",
                "Uporządkuj tło: Przed zrobieniem zdjęcia schowaj kartony, kable i środki czystości, zamiast wycinać je później.",
                "Zrób kilka ujęć poziomych: Szersze kadry z odrobiną wolnego miejsca wokół tematu najlepiej wyglądają u góry strony.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "Zadbaj o szybkie ładowanie i czytelność na telefonie",
          blocks: [
            { type: "p", text: "Zbyt ciężkie pliki spowalniają stronę w sieci komórkowej." },
            {
              type: "source",
              before: "",
              links: [
                { label: "Wskazówki Google dotyczące SEO obrazów", href: "https://developers.google.com/search/docs/appearance/google-images?hl=pl" },
                { label: "wytyczne dotyczące zdjęć w wizytówce", href: "https://support.google.com/business/answer/6103862?hl=pl" },
              ],
              between: " zalecają opisowe nazwy plików, teksty alternatywne i lekkie formaty, a ",
              after: " wymagają ostrych, dobrze oświetlonych kadrów prawdziwego miejsca bez mocnych filtrów i napisów na grafice.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "Szybka kontrola przed publikacją",
          blocks: [
            { type: "p", text: "Sprawdź te pięć punktów przed publikacją zdjęć:" },
            {
              type: "ol",
              items: [
                { lead: "Czy nowy odwiedzający od razu rozpozna Twoją firmę?", text: "Przynajmniej jedno zdjęcie powinno pokazywać prawdziwe miejsce lub pracę." },
                { lead: "Czy wszystkie zdjęcia są ostre i jasne?", text: "Usuń rozmazane, ciemne lub przekrzywione ujęcia." },
                { lead: "Czy osoby na zdjęciach wyraziły zgodę?", text: "Upewnij się, że pracownicy i klienci akceptują publikację." },
                { lead: "Czy zniknęły robocze zdjęcia stockowe?", text: "Zostaw tylko autentyczne materiały." },
                { lead: "Czy kadry dobrze wyglądają na ekranie telefonu?", text: "Sprawdź podgląd mobilny, aby twarze i szyldy nie były ucięte." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Zacznij od zdjęć, które już masz w Google",
          blocks: [
            { type: "p", text: "Jeśli masz już zdjęcia na Mapach Google, nie musisz zaczynać poszukiwań od zera." },
            { type: "p", text: "W StacksGPT pobierzesz zdjęcia ze swojego Profilu Firmy w Google do szkicu strony głównej, sprawdzisz ich wygląd na telefonie i komputerze oraz zaktualizujesz je wprost z wizytówki Google." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "zdjęcia na stronę, strona firmowa, lokalna firma",
    },
    ar: {
      seoTitle: "ما الصور المناسبة لموقع شركتك؟ | StacksGPT",
      title: "ما الصور التي يجب وضعها على موقع مشروعك الصغير؟",
      metaDescription: "اكتشف الصور الحقيقية التي تبني ثقة العملاء في موقع عملك المحلي، ومتى تتجنب الصور الجاهزة، وكيف تلتقط صوراً واضحة بهاتفك.",
      deck: "لا تحتاج إلى استئجار مصور محترف لتبدو موثوقاً. إليك الصور الحقيقية التي تساعد العملاء وكيف تلتقطها بوضوح بهاتفك.",
      readTime: "5 دقائق قراءة",
      category: "مواقع الأعمال المحلية",
      art: {
        leftLabel: "صور حقيقية",
        leftTitle: "مكانك وعملك",
        leftSub: "الواجهة · الداخل · الفريق · الأعمال",
        rightLabel: "تجنب",
        rightTitle: "الصور الجاهزة",
        rightSub: "مكاتب مصطنعة · لقطات مكررة",
      },
      shortAnswerLabel: "إجابة مختصرة:",
      shortAnswer: "خمس إلى ثماني صور حقيقية ملتقطة بهاتف حديث تكفي لمعظم مواقع الأعمال الصغيرة. يريد العملاء رؤية مدخل المكان، وأجوائه من الداخل، وأمثلة على عملك الفعلي، ومن سيخدمهم. الصور الحقيقية ذات الإضاءة الجيدة تبني ثقة أكبر بكثير من الصور الجاهزة لغرباء.",
      sections: [
        {
          id: "real-vs-stock",
          heading: "لماذا تتفوق الصور الحقيقية على الصور الجاهزة للأعمال المحلية",
          blocks: [
            { type: "p", text: "عندما يزور شخص موقع طبيب أسنان أو مقهى أو صالون أو سباك محلي، فإنه يقرر هل سيدخل من بابك أم سيدعوك إلى منزله. الصور الجاهزة العامة — مثل عارضين في مكتب مثالي — تجعل من الصعب معرفة طبيعة عملك الحقيقي." },
            { type: "p", text: "تجيب الصور الحقيقية عن أسئلة عملية في ثوانٍ: صورة الواجهة تساعد الزائر على تمييز المبنى من الشارع، وصورة العمل المنجز تُظهر جودة ما تقدمه فعلياً." },
          ],
        },
        {
          id: "four-types",
          heading: "أنواع الصور الأربعة التي يبحث عنها العملاء أولاً",
          blocks: [
            { type: "p", text: "لا تحتاج إلى عشرات الصور لتغطية الأساسيات:" },
            {
              type: "ul",
              items: [
                "الواجهة الخارجية أو سيارة العمل: اعرض مدخل المحل أو اللافتة أو السيارة المطبوع عليها شعارك ليعرف العملاء ما يبحثون عنه عند الوصول.",
                "المكان من الداخل أو مساحة العمل: امنح الزوار نظرة واضحة على غرفة الانتظار أو الصالة أو العيادة أو الورشة.",
                "أعمالك أو منتجاتك: اعرض المشاريع المنجزة أو الأطباق أو القصات أو الإصلاحات؛ صور قبل وبعد مفيدة جداً في الحرف والتصميم.",
                "أنت أو فريقك: صورة طبيعية ومريحة للأشخاص القائمين على العمل تجعل التواصل أقرب وأكثر ودية.",
              ],
            },
          ],
        },
        {
          id: "phone-tips",
          heading: "كيف تلتقط صوراً واضحة للموقع بهاتفك",
          blocks: [
            { type: "p", text: "كاميرا الهاتف الذكي كافية تماماً إذا اتبعت أربع خطوات بسيطة:" },
            {
              type: "ul",
              items: [
                "استخدم ضوء النهار الطبيعي: افتح الستائر أو التقط الصورة قرب نافذة، وأطفئ الإضاءة الصفراء القوية عند الإمكان.",
                "امسح العدسة أولاً: مسحة سريعة تزيل آثار الأصابع التي تجعل الصور الداخلية ضبابية.",
                "رتب الخلفية: أزل الصناديق أو الأسلاك أو الفوضى قبل التصوير بدلاً من الاعتماد على قص الصورة لاحقاً.",
                "صور أفقياً للعناوين العريضة: احتفظ ببعض اللقطات العرضية لأعلى الصفحة مع ترك مساحة مناسبة حول العنصر الأساسي.",
              ],
            },
          ],
        },
        {
          id: "mobile-seo",
          heading: "حافظ على سرعة الصور ووضوحها على الجوال",
          blocks: [
            { type: "p", text: "الملفات الكبيرة غير المحسّنة تبطئ تحميل الصفحة على بيانات الجوال." },
            {
              type: "source",
              before: "توصي ",
              links: [
                { label: "أفضل ممارسات صور Google", href: "https://developers.google.com/search/docs/appearance/google-images?hl=ar" },
                { label: "إرشادات صور الملف التجاري", href: "https://support.google.com/business/answer/6103862?hl=ar" },
              ],
              between: " بوضع الصور قرب النص ذي الصلة مع أسماء ملفات ونص بديل وصفي وصيغ سريعة التحميل، بينما توضح ",
              after: " أن الصور يجب أن تكون واضحة ومضاءة جيداً وتمثل موقعك الحقيقي دون فلاتر مبالغ فيها أو نصوص مضافة.",
            },
          ],
        },
        {
          id: "checklist",
          heading: "فحص سريع قبل النشر",
          blocks: [
            { type: "p", text: "راجع صورك وفق هذه النقاط الخمس قبل نشر الصفحة:" },
            {
              type: "ol",
              items: [
                { lead: "هل يتعرف الزائر الجديد على مشروعك فوراً؟", text: "تأكد من أن صورة واحدة على الأقل تعرض مكانك أو عملك الحقيقي." },
                { lead: "هل كل الصور واضحة ومضاءة جيداً؟", text: "استبدل اللقطات المهزوزة أو المظلمة أو المائلة قبل النشر." },
                { lead: "هل لديك إذن من الأشخاص الظاهرين؟", text: "تأكد من موافقة الموظفين أو العملاء على الظهور في موقعك." },
                { lead: "هل أزلت جميع الصور الجاهزة المؤقتة؟", text: "أبقِ فقط الصور التي تعبر فعلاً عن عملك." },
                { lead: "هل تبدو الصور مرتبة على شاشة الهاتف؟", text: "عاين الصفحة على الجوال للتأكد من عدم قص الوجوه أو اللافتات." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "ابدأ بالصور الموجودة بالفعل على Google",
          blocks: [
            { type: "p", text: "إذا كنت قد أضفت صوراً لمشروعك على خرائط Google، فلن تحتاج إلى البحث في المجلدات من جديد لبدء موقعك." },
            { type: "p", text: "مع StacksGPT، يمكنك جلب صور ملفك التجاري على Google إلى معاينة أولية للصفحة الرئيسية، ومراجعتها على الهاتف والكمبيوتر، وتحديثها مباشرة من ملفك على Google متى شئت." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "صور الموقع، موقع شركة صغيرة، عمل محلي",
    },
  },

  "why-your-website-is-not-showing-up-on-google": {
    en: {
      seoTitle: "Why Your Website Isn’t on Google Yet | StacksGPT",
      title: "Why Your Small Business Website Isn’t Showing Up on Google Yet",
      metaDescription: "Published a small business website that isn’t showing on Google yet? Learn what to check first—from indexing time and noindex tags to Google Search Console.",
      deck: "A newly published website opens right away when you type its address, but it does not appear on Google the same day. Here is what to check first.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "NEW WEBSITE",
        leftTitle: "Published, not indexed yet",
        leftSub: "Crawling takes days to weeks",
        rightLabel: "WHAT TO CHECK",
        rightTitle: "Search Console & settings",
        rightSub: "Noindex · Robots.txt · Sitemap · GBP link",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "A brand-new website rarely appears on Google on the same day it goes live. Google can take anywhere from a few days to a few weeks to crawl and index new pages. Before paying for SEO help, check four basics: whether the site is actually published, whether a noindex tag or robots.txt rule is blocking search engines, whether your sitemap is available, and whether your URL is inspected in Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Give Google time to discover a brand-new site",
          blocks: [
            { type: "p", text: "Publishing a website makes it reachable by typing the address, but Google still has to find, crawl, and add it to its index. If your domain is brand new and no other websites link to it yet, discovery can take longer than expected." },
            {
              type: "source",
              before: "According to Google’s ",
              links: [{ label: "guidance on asking Google to recrawl URLs", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=en" }],
              after: ", crawling typically takes from a few days to a few weeks, and submitting a request does not guarantee instant inclusion. Also keep in mind that typing site:yourdomain.com into Google is only a rough check and may not list every indexed page.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Four technical things to check first",
          blocks: [
            { type: "p", text: "If more than a couple of weeks have passed and your homepage still does not appear, rule out common setup blockers:" },
            {
              type: "ul",
              items: [
                "Is the site still in draft or password-protected?: Many builders keep a site private until you click Publish or remove a coming-soon screen.",
                "Is a noindex setting turned on?: Website platforms often have a “Discourage search engines” toggle used during drafts—if left on, Google will skip indexing the page.",
                "Is robots.txt blocking crawlers?: A misconfigured robots.txt rule (such as Disallow: /) tells search engines not to crawl your site.",
                "Is your custom domain connected cleanly?: Confirm the domain loads over HTTPS without browser security warnings or broken redirects.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "How to check in Google Search Console (for free)",
          blocks: [
            { type: "p", text: "Google Search Console is a free tool from Google that shows whether Google can read your pages—without guessing or buying third-party reports:" },
            {
              type: "ol",
              items: [
                { lead: "Add and verify your domain:", text: "Sign in to Google Search Console and verify ownership through your domain registrar or DNS record." },
                { lead: "Use the URL Inspection tool:", text: "Paste your homepage address into the top search bar to see whether Google says “URL is on Google” or reports a specific block." },
                { lead: "Request indexing once:", text: "If the page is live and unblocked, select Request Indexing. Clicking it repeatedly does not speed up the queue." },
                { lead: "Submit your sitemap.xml:", text: "Check that your sitemap URL is submitted so Google can discover new pages more easily." },
              ],
            },
            {
              type: "source",
              before: "Google’s ",
              links: [{ label: "sitemaps overview", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=en" }],
              after: " notes that submitting a sitemap helps Google find pages on new sites with few external links.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Connect your website to your Google Business Profile",
          blocks: [
            { type: "p", text: "Even when your website is indexed, customers searching locally often see Google Maps listings first. Adding your live website URL to your Google Business Profile (under Edit profile > Contact > Website) gives visitors a direct link from Google Search and Maps." },
            { type: "p", text: "Make sure your business name, phone number, hours, and services match across both places. A clear, consistent website helps visitors confirm they found the right business, though no setting can guarantee a specific ranking position." },
          ],
        },
        {
          id: "start",
          heading: "Start with the basics already handled",
          blocks: [
            { type: "p", text: "Checking indexing is much simpler when your site ships with a clean robots.txt, sitemap.xml, and LocalBusiness structured data out of the box." },
            { type: "p", text: "With StacksGPT, your draft stays private while you edit it, and published sites include their own robots.txt, sitemap.xml, and structured business data automatically—so once you press Publish and connect your Google listing, those technical basics are already in place." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "Google indexing, Search Console, small-business website",
    },
    de: {
      seoTitle: "Warum Ihre Website noch nicht bei Google ist | StacksGPT",
      title: "Warum Ihre Website noch nicht bei Google erscheint (und was Sie zuerst prüfen sollten)",
      metaDescription: "Ihre neue Firmenwebsite erscheint noch nicht bei Google? Prüfen Sie diese Punkte zuerst – von der Indexierungsdauer über noindex-Tags bis zur Search Console.",
      deck: "Eine neue Website ist sofort über ihre Adresse erreichbar, erscheint aber nicht am selben Tag bei Google. Diese einfachen Kontrollen klären, woran es liegt.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "NEUE WEBSITE",
        leftTitle: "Live, noch nicht im Index",
        leftSub: "Crawling dauert Tage bis Wochen",
        rightLabel: "WAS SIE PRÜFEN",
        rightTitle: "Search Console & Technik",
        rightSub: "Noindex · Robots.txt · Sitemap · Profil",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Eine brandneue Website taucht selten am ersten Tag in der Google-Suche auf. Das Crawlen und Indexieren dauert meist einige Tage bis wenige Wochen. Bevor Sie Geld für SEO-Angebote ausgeben, prüfen Sie vier Grundlagen: ob die Seite wirklich veröffentlicht ist, ob noindex oder robots.txt blockieren, ob eine Sitemap existiert und was die Google Search Console meldet.",
      sections: [
        {
          id: "indexing-time",
          heading: "Geben Sie Google etwas Zeit für neue Websites",
          blocks: [
            { type: "p", text: "Sobald Ihre Website live ist, kann jeder die Adresse aufrufen – Google muss sie aber zuerst finden, auslesen und in den Index aufnehmen. Bei einer neuen Domain ohne Verlinkungen von anderen Seiten dauert das oft etwas länger." },
            {
              type: "source",
              before: "Laut Googles ",
              links: [{ label: "Hinweisen zum erneuten Crawlen von URLs", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=de" }],
              after: " nimmt der Vorgang meist einige Tage bis Wochen in Anspruch, und eine Anfrage garantiert keine sofortige Aufnahme. Auch eine Suche mit site:ihredomain.de zeigt nur einen groben Ausschnitt und ersetzt keine genaue Prüfung.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Vier technische Punkte zuerst prüfen",
          blocks: [
            { type: "p", text: "Wenn nach zwei bis drei Wochen noch nichts erscheint, schließen Sie diese häufigen Stolpersteine aus:" },
            {
              type: "ul",
              items: [
                "Ist die Seite noch im Entwurf oder passwortgeschützt?: Manche Baukästen halten Seiten verborgen, bis Sie ausdrücklich veröffentlichen.",
                "Ist ein noindex-Vermerk aktiv?: Viele Systeme haben eine Option wie „Suchmaschinen am Indexieren hindern“ – bleibt sie aktiv, ignoriert Google die Seite.",
                "Blockiert die robots.txt?: Ein falscher Eintrag (wie Disallow: /) untersagt Suchmaschinen den Zugriff komplett.",
                "Läuft Ihre eigene Domain sauber mit HTTPS?: Prüfen Sie, ob die Adresse ohne Sicherheitswarnung oder kaputte Weiterleitung lädt.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Kostenlos in der Google Search Console nachsehen",
          blocks: [
            { type: "p", text: "Mit der kostenlosen Google Search Console sehen Sie direkt, was Google über Ihre Seite weiß:" },
            {
              type: "ol",
              items: [
                { lead: "Domain hinzufügen und bestätigen:", text: "Melden Sie sich in der Search Console an und bestätigen Sie die Inhaberschaft über Ihren Domain-Anbieter." },
                { lead: "URL-Prüfung nutzen:", text: "Geben Sie Ihre Startseiten-Adresse oben ein, um zu sehen, ob „URL ist auf Google“ gemeldet wird oder ein Fehler vorliegt." },
                { lead: "Indexierung einmal anfordern:", text: "Wenn die Seite erreichbar und nicht blockiert ist, klicken Sie auf Indexierung beantragen (mehrfaches Klicken beschleunigt nichts)." },
                { lead: "sitemap.xml einreichen:", text: "Reichen Sie Ihre Sitemap-URL ein, damit Google neue Seiten schneller findet." },
              ],
            },
            {
              type: "source",
              before: "Googles ",
              links: [{ label: "Übersicht zu Sitemaps", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=de" }],
              after: " erklärt, dass eine Sitemap neuen Websites ohne viele externe Links hilft, schneller gefunden zu werden.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Website im Google Unternehmensprofil verknüpfen",
          blocks: [
            { type: "p", text: "Auch wenn Ihre Seite indexiert ist, sehen lokale Suchende oft zuerst Google Maps. Tragen Sie Ihre Website-Adresse in Ihrem Google Unternehmensprofil ein (unter Profil bearbeiten > Kontakt > Website), damit Besucher direkt von Google dorthin gelangen." },
            { type: "p", text: "Achten Sie darauf, dass Firmenname, Telefonnummer, Öffnungszeiten und Leistungen auf beiden Seiten übereinstimmen. Das hilft Kunden bei der Orientierung, auch wenn keine Einstellung eine bestimmte Platzierung garantieren kann." },
          ],
        },
        {
          id: "start",
          heading: "Mit den technischen Grundlagen direkt starten",
          blocks: [
            { type: "p", text: "Die Prüfung fällt deutlich leichter, wenn robots.txt, sitemap.xml und strukturierte LocalBusiness-Daten automatisch vorhanden sind." },
            { type: "p", text: "Bei StacksGPT bleibt Ihr Entwurf während der Bearbeitung privat, und veröffentlichte Websites bringen eigene robots.txt, sitemap.xml sowie strukturierte Firmendaten automatisch mit." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Google-Indexierung, Search Console, Firmenwebsite",
    },
    fr: {
      seoTitle: "Pourquoi votre site n’est pas sur Google | StacksGPT",
      title: "Pourquoi votre site n’apparaît pas encore sur Google (et quoi vérifier d’abord)",
      metaDescription: "Votre nouveau site d’entreprise n’apparaît pas encore sur Google ? Vérifiez d’abord le délai d’indexation, les balises noindex, le sitemap et Search Console.",
      deck: "Un site tout juste mis en ligne s’ouvre avec son adresse, mais n’apparaît pas le jour même dans Google. Voici les vérifications simples à faire en premier.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "NOUVEAU SITE",
        leftTitle: "En ligne, pas encore indexé",
        leftSub: "L’exploration prend des jours",
        rightLabel: "À VÉRIFIER",
        rightTitle: "Search Console & réglages",
        rightSub: "Noindex · Robots.txt · Sitemap · Fiche",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Un site récent apparaît rarement sur Google dès le premier jour. L’exploration et l’indexation prennent généralement de quelques jours à quelques semaines. Avant de payer une prestation SEO, vérifiez quatre points simples : la publication effective du site, l’absence de balise noindex ou de blocage robots.txt, la présence d’un sitemap et l’état de l’URL dans Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Laisser à Google le temps de découvrir un site neuf",
          blocks: [
            { type: "p", text: "Mettre votre site en ligne le rend accessible directement, mais Google doit encore le découvrir, l’explorer et l’ajouter à son index. Si votre nom de domaine est neuf et sans liens externes, cela demande souvent un peu de patience." },
            {
              type: "source",
              before: "Selon les ",
              links: [{ label: "recommandations de Google pour demander une nouvelle exploration", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=fr" }],
              after: ", l’exploration prend habituellement quelques jours à quelques semaines, sans garantie d’ajout immédiat. De même, chercher site:votredomaine.fr ne donne qu’un aperçu partiel.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Quatre réglages techniques à contrôler d’abord",
          blocks: [
            { type: "p", text: "Si rien n’apparaît après deux ou trois semaines, écartez ces blocages fréquents :" },
            {
              type: "ul",
              items: [
                "Le site est-il encore en brouillon ou protégé par mot de passe ?: Certains outils gardent la page privée tant que vous n’avez pas validé la publication.",
                "Une option noindex est-elle activée ?: Les réglages « Empêcher les moteurs de recherche d’indexer ce site » utilisés pendant la création bloquent Google s’ils restent cochés.",
                "Le fichier robots.txt bloque-t-il l’accès ?: Une règle Disallow: / empêche les robots d’explorer vos pages.",
                "Votre nom de domaine fonctionne-t-il en HTTPS ?: Vérifiez que l’adresse s’ouvre sans alerte de sécurité ni redirection cassée.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Vérifier gratuitement dans Google Search Console",
          blocks: [
            { type: "p", text: "Google Search Console est un outil gratuit qui indique exactement comment Google voit votre site :" },
            {
              type: "ol",
              items: [
                { lead: "Ajoutez et validez votre domaine :", text: "Connectez-vous à Search Console et confirmez la propriété via votre bureau d’enregistrement DNS." },
                { lead: "Utilisez l’outil d’inspection d’URL :", text: "Collez l’adresse de votre page d’accueil en haut pour savoir si « L’URL est sur Google » ou si un blocage est signalé." },
                { lead: "Demandez une indexation une seule fois :", text: "Si la page est en ligne et accessible, cliquez sur Demander une indexation (répéter la demande n’accélère pas le traitement)." },
                { lead: "Envoyez votre sitemap.xml :", text: "Soumettez votre sitemap pour faciliter la découverte des nouvelles pages." },
              ],
            },
            {
              type: "source",
              before: "La ",
              links: [{ label: "présentation des sitemaps de Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=fr" }],
              after: " explique qu’un sitemap aide à découvrir les nouveaux sites ayant peu de liens entrants.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Relier le site à votre fiche d’établissement Google",
          blocks: [
            { type: "p", text: "Même lorsque votre site est indexé, les recherches locales affichent souvent Google Maps en premier. Ajoutez l’adresse de votre site sur votre fiche Google (sous Éditer la fiche > Contact > Site Web) pour offrir un accès direct aux visiteurs." },
            { type: "p", text: "Veillez à ce que le nom, le téléphone, les horaires et les services soient identiques sur les deux supports. Cela rassure les clients, même si aucun réglage ne peut garantir une position précise." },
          ],
        },
        {
          id: "start",
          heading: "Partir avec les bases techniques déjà prêtes",
          blocks: [
            { type: "p", text: "Le suivi est plus simple lorsque votre site génère automatiquement robots.txt, sitemap.xml et les données structurées LocalBusiness." },
            { type: "p", text: "Avec StacksGPT, votre brouillon reste privé pendant vos modifications, et chaque site publié inclut automatiquement son robots.txt, son sitemap.xml et ses données structurées." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "indexation Google, Search Console, site web d’entreprise",
    },
    es: {
      seoTitle: "Por qué su web aún no aparece en Google | StacksGPT",
      title: "Por qué su sitio web aún no aparece en Google (y qué revisar primero)",
      metaDescription: "¿Publicó la web de su negocio y aún no sale en Google? Revise primero el tiempo de indexación, etiquetas noindex, el sitemap y Google Search Console.",
      deck: "Una web recién publicada funciona al escribir su dirección, pero no sale el mismo día en Google. Estas comprobaciones rápidas aclaran qué revisar primero.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "WEB NUEVA",
        leftTitle: "Publicada, aún sin indexar",
        leftSub: "El rastreo tarda días o semanas",
        rightLabel: "QUÉ REVISAR",
        rightTitle: "Search Console y ajustes",
        rightSub: "Noindex · Robots.txt · Sitemap · Ficha",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Un sitio nuevo rara vez aparece en Google el mismo día en que se publica. Google suele tardar entre varios días y algunas semanas en rastrear e indexar páginas nuevas. Antes de contratar ayuda SEO, compruebe cuatro puntos: si la web está publicada, si hay una etiqueta noindex o bloqueo en robots.txt, si tiene sitemap y qué indica Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Dé tiempo a Google para descubrir una web nueva",
          blocks: [
            { type: "p", text: "Publicar la página permite abrirla con el enlace, pero Google todavía tiene que encontrarla, rastrearla e incluirla en su índice. Si el dominio es nuevo y aún no recibe enlaces externos, ese proceso tarda un poco más." },
            {
              type: "source",
              before: "Según la ",
              links: [{ label: "guía de Google para solicitar un nuevo rastreo", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=es" }],
              after: ", el rastreo suele tardar desde unos días hasta varias semanas, y solicitarlo no garantiza aparición inmediata. Buscar site:sudominio.com tampoco muestra siempre todas las páginas indexadas.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Cuatro aspectos técnicos que conviene revisar antes",
          blocks: [
            { type: "p", text: "Si han pasado más de dos semanas sin aparecer, descarte estos fallos habituales:" },
            {
              type: "ul",
              items: [
                "¿Sigue en borrador o protegida con contraseña?: Muchas plataformas mantienen el sitio oculto hasta que pulsa Publicar.",
                "¿Está activada una etiqueta noindex?: Si quedó marcada la casilla de ocultar a buscadores durante el diseño, Google no la indexará.",
                "¿El archivo robots.txt bloquea el rastreo?: Una regla como Disallow: / impide el acceso de los rastreadores.",
                "¿Su dominio propio carga bien con HTTPS?: Compruebe que abre sin avisos de seguridad ni redirecciones rotas.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Cómo comprobarlo gratis en Google Search Console",
          blocks: [
            { type: "p", text: "Google Search Console es una herramienta gratuita de Google que muestra si sus páginas son accesibles:" },
            {
              type: "ol",
              items: [
                { lead: "Añada y verifique su dominio:", text: "Inicie sesión en Search Console y confirme la titularidad mediante un registro DNS." },
                { lead: "Use la herramienta de inspección de URLs:", text: "Pegue su portada arriba para ver si aparece «La URL está en Google» o algún error." },
                { lead: "Solicite la indexación una vez:", text: "Si la página está accesible, pulse Solicitar indexación (enviarla varias veces no acelera la cola)." },
                { lead: "Envíe su sitemap.xml:", text: "Añada su sitemap para facilitar que Google descubra las páginas nuevas." },
              ],
            },
            {
              type: "source",
              before: "La ",
              links: [{ label: "descripción general de sitemaps de Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=es" }],
              after: " explica que un sitemap ayuda a descubrir sitios nuevos con pocos enlaces externos.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Añada su web a su Perfil de Empresa de Google",
          blocks: [
            { type: "p", text: "Aunque la web esté indexada, en búsquedas locales suele mostrarse primero Google Maps. Agregue su dirección web en su Perfil de Empresa de Google (Editar perfil > Contacto > Sitio web) para enlazar ambos puntos." },
            { type: "p", text: "Procure que el nombre, teléfono, horario y servicios coincidan en ambos sitios. Eso da confianza al cliente, aunque ningún ajuste garantice una posición concreta." },
          ],
        },
        {
          id: "start",
          heading: "Empiece con la base técnica ya resuelta",
          blocks: [
            { type: "p", text: "Comprobar la indexación resulta más fácil cuando su web incluye de serie robots.txt, sitemap.xml y datos estructurados LocalBusiness." },
            { type: "p", text: "En StacksGPT, su borrador se mantiene privado mientras edita, y cada sitio publicado genera automáticamente su robots.txt, sitemap.xml y datos estructurados para su negocio." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "indexación en Google, Search Console, web para negocios",
    },
    it: {
      seoTitle: "Perché il Suo sito non è su Google | StacksGPT",
      title: "Perché il Suo sito web non compare ancora su Google (e cosa controllare prima)",
      metaDescription: "Ha pubblicato il sito aziendale ma non compare ancora su Google? Ecco cosa controllare prima: tempi di indicizzazione, tag noindex, sitemap e Search Console.",
      deck: "Un sito appena pubblicato si apre digitando l’indirizzo, ma non appare lo stesso giorno su Google. Ecco i controlli semplici da fare per primi.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "SITO NUOVO",
        leftTitle: "Online, non ancora indicizzato",
        leftSub: "La scansione richiede giorni",
        rightLabel: "COSA CONTROLLARE",
        rightTitle: "Search Console e impostazioni",
        rightSub: "Noindex · Robots.txt · Sitemap · Scheda",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Un sito nuovo compare raramente su Google il giorno stesso della pubblicazione. L’indicizzazione richiede in genere da pochi giorni ad alcune settimane. Prima di pagare consulenze SEO, verifichi quattro punti: che il sito sia davvero pubblicato, che non ci siano tag noindex o blocchi in robots.txt, che esista la sitemap e cosa indica Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Dia a Google il tempo di trovare un sito nuovo",
          blocks: [
            { type: "p", text: "Mettere online il sito lo rende visibile a chi ha il link, ma Google deve ancora scoprirlo, leggerlo e inserirlo nell’indice. Se il dominio è nuovo e nessun altro sito lo collega ancora, serve un po’ di tempo." },
            {
              type: "source",
              before: "Come indica la ",
              links: [{ label: "guida di Google per richiedere una nuova scansione", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=it" }],
              after: ", la scansione richiede di solito da qualche giorno a qualche settimana e la richiesta non garantisce l’inserimento immediato. Anche l’operatore site:suodominio.it offre solo un’indicazione parziale.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Quattro controlli tecnici da fare subito",
          blocks: [
            { type: "p", text: "Se dopo due o tre settimane non compare nulla, escluda questi ostacoli comuni:" },
            {
              type: "ul",
              items: [
                "Il sito è ancora in bozza o protetto da password?: Molte piattaforme mantengono la pagina nascosta finché non conferma la pubblicazione.",
                "È attivo un tag noindex?: Le opzioni per nascondere il sito ai motori di ricerca durante la lavorazione bloccano Google se restano attive.",
                "Il file robots.txt blocca i crawler?: Una regola come Disallow: / impedisce l’accesso ai motori di ricerca.",
                "Il dominio personalizzato funziona in HTTPS?: Controlli che si apra senza avvisi di sicurezza o reindirizzamenti errati.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Verificare gratuitamente con Google Search Console",
          blocks: [
            { type: "p", text: "Google Search Console è lo strumento gratuito di Google per controllare lo stato del sito:" },
            {
              type: "ol",
              items: [
                { lead: "Aggiunga e verifichi il dominio:", text: "Acceda a Search Console e confermi la proprietà tramite record DNS." },
                { lead: "Usi lo strumento Controllo URL:", text: "Incolli l’indirizzo della homepage in alto per vedere se «L’URL è su Google» o se ci sono blocchi." },
                { lead: "Richieda l’indicizzazione una sola volta:", text: "Se la pagina è accessibile, clicchi su Richiedi indicizzazione (ripetere la richiesta non accelera i tempi)." },
                { lead: "Invii la sitemap.xml:", text: "Segnali l’indirizzo della sitemap per facilitare la scoperta delle pagine." },
              ],
            },
            {
              type: "source",
              before: "La ",
              links: [{ label: "panoramica sulle Sitemap di Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=it" }],
              after: " spiega che una sitemap aiuta Google a trovare siti nuovi con pochi link esterni.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Colleghi il sito al Profilo dell’attività su Google",
          blocks: [
            { type: "p", text: "Anche quando il sito è indicizzato, nelle ricerche locali compaiono spesso prima i risultati di Google Maps. Inserisca l’indirizzo del sito sul Suo Profilo dell’attività su Google (Modifica profilo > Contatti > Sito web)." },
            { type: "p", text: "Verifichi che nome, telefono, orari e servizi coincidano su entrambi. Questo aiuta i clienti a orientarsi, anche se nessuna impostazione garantisce una posizione specifica." },
          ],
        },
        {
          id: "start",
          heading: "Partire con le basi tecniche già pronte",
          blocks: [
            { type: "p", text: "Il controllo è più semplice quando il sito include già robots.txt, sitemap.xml e dati strutturati LocalBusiness." },
            { type: "p", text: "Con StacksGPT, la bozza resta privata finché ci lavora, e i siti pubblicati includono automaticamente robots.txt, sitemap.xml e dati strutturati dell’attività." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "indicizzazione Google, Search Console, sito web aziendale",
    },
    nl: {
      seoTitle: "Waarom uw website nog niet in Google staat | StacksGPT",
      title: "Waarom uw website nog niet in Google staat (en wat u eerst controleert)",
      metaDescription: "Staat uw nieuwe bedrijfswebsite nog niet in Google? Controleer eerst de indexeringstijd, noindex-tags, uw sitemap en Google Search Console.",
      deck: "Een nieuwe website werkt meteen via het webadres, maar verschijnt niet dezelfde dag in Google. Met deze controles ziet u snel wat er aan de hand is.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "NIEUWE WEBSITE",
        leftTitle: "Online, nog niet geïndexeerd",
        leftSub: "Crawlen duurt dagen tot weken",
        rightLabel: "WAT TE CHECKEN",
        rightTitle: "Search Console & techniek",
        rightSub: "Noindex · Robots.txt · Sitemap · Profiel",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Een gloednieuwe website staat zelden op dag één in Google. Het duurt meestal enkele dagen tot een paar weken voordat Google nieuwe pagina’s crawlt en indexeert. Controleer eerst vier basiszaken voordat u betaalde SEO-hulp inschakelt: of de site echt gepubliceerd is, of noindex of robots.txt blokkeert, of er een sitemap is en wat Google Search Console meldt.",
      sections: [
        {
          id: "indexing-time",
          heading: "Geef Google de tijd om een nieuwe site te vinden",
          blocks: [
            { type: "p", text: "Zodra u publiceert, werkt uw link, maar Google moet uw pagina’s nog ontdekken, lezen en opnemen in de index. Bij een nieuw domein zonder links vanaf andere websites duurt dat vaak iets langer." },
            {
              type: "source",
              before: "Volgens Google’s ",
              links: [{ label: "uitleg over opnieuw crawlen aanvragen", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=nl" }],
              after: " duurt het meestal enkele dagen tot weken en biedt een verzoek geen garantie op directe opname. Ook een zoekopdracht met site:uwdomein.nl toont slechts een ruwe selectie.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Vier technische punten om eerst te controleren",
          blocks: [
            { type: "p", text: "Ziet u na twee tot drie weken nog niets, sluit dan deze veelvoorkomende oorzaken uit:" },
            {
              type: "ul",
              items: [
                "Staat de site nog in concept of achter een wachtwoord?: Veel systemen houden een site privé totdat u definitief publiceert.",
                "Staat een noindex-instelling aan?: Een vinkje om zoekmachines tijdens de bouw te blokkeren houdt Google buiten als u het vergeet uit te zetten.",
                "Blokkeert robots.txt crawlers?: Een regel zoals Disallow: / vraagt zoekmachines om uw site over te slaan.",
                "Werkt uw eigen domein goed met HTTPS?: Controleer of het adres zonder beveiligingswaarschuwing of defecte doorverwijzing laadt.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Gratis controleren in Google Search Console",
          blocks: [
            { type: "p", text: "Met het gratis Google Search Console ziet u precies hoe Google uw pagina’s leest:" },
            {
              type: "ol",
              items: [
                { lead: "Voeg uw domein toe en verifieer:", text: "Log in bij Search Console en bevestig eigendom via uw domeinprovider." },
                { lead: "Gebruik URL-inspectie:", text: "Plak uw homepage-adres bovenaan om te zien of Google „URL staat op Google“ toont of een blokkade meldt." },
                { lead: "Vraag één keer indexering aan:", text: "Is de pagina live en toegankelijk, klik dan op Indexering aanvragen (vaker klikken versnelt niets)." },
                { lead: "Dien uw sitemap.xml in:", text: "Geef uw sitemap door zodat nieuwe pagina’s makkelijker worden gevonden." },
              ],
            },
            {
              type: "source",
              before: "Google’s ",
              links: [{ label: "overzicht van sitemaps", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=nl" }],
              after: " legt uit dat een sitemap nieuwe sites met weinig inkomende links helpt sneller ontdekt te worden.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Koppel uw website aan uw Google Bedrijfsprofiel",
          blocks: [
            { type: "p", text: "Ook als uw website geïndexeerd is, zien lokale zoekers vaak eerst Google Maps. Vul uw websiteadres in bij uw Google Bedrijfsprofiel (Profiel bewerken > Contact > Website) zodat bezoekers direct kunnen doorklikken." },
            { type: "p", text: "Zorg dat bedrijfsnaam, telefoonnummer, openingstijden en diensten op beide plekken kloppen. Dat geeft bezoekers vertrouwen, al kan geen enkele instelling een vaste positie garanderen." },
          ],
        },
        {
          id: "start",
          heading: "Begin met de technische basis op orde",
          blocks: [
            { type: "p", text: "Controleren wordt een stuk eenvoudiger wanneer robots.txt, sitemap.xml en LocalBusiness-gegevens standaard aanwezig zijn." },
            { type: "p", text: "Bij StacksGPT blijft uw concept privé tijdens het bewerken, en elke gepubliceerde site krijgt automatisch een eigen robots.txt, sitemap.xml en gestructureerde bedrijfsgegevens mee." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "Google-indexering, Search Console, zakelijke website",
    },
    pt: {
      seoTitle: "Porque o seu site ainda não está no Google | StacksGPT",
      title: "Porque é que o seu site ainda não aparece no Google (e o que verificar primeiro)",
      metaDescription: "Publicou o site da sua empresa e ainda não aparece no Google? Veja o que confirmar primeiro: tempo de indexação, tags noindex, sitemap e Search Console.",
      deck: "Um site acabado de publicar abre ao digitar o endereço, mas não surge no próprio dia no Google. Estas verificações rápidas mostram o que confirmar primeiro.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "SITE NOVO",
        leftTitle: "Publicado, por indexar",
        leftSub: "O rastreamento leva dias",
        rightLabel: "O QUE CONFIRMAR",
        rightTitle: "Search Console e definições",
        rightSub: "Noindex · Robots.txt · Sitemap · Ficha",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "Um site novo raramente aparece no Google no mesmo dia em que entra no ar. O Google costuma demorar entre alguns dias e algumas semanas a rastrear e indexar páginas novas. Antes de pagar por serviços de SEO, confirme quatro pontos: se o site foi publicado, se existe uma tag noindex ou bloqueio em robots.txt, se tem sitemap e o que indica a Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Dê tempo ao Google para descobrir um site novo",
          blocks: [
            { type: "p", text: "Publicar a página torna-a acessível pelo endereço, mas o Google ainda precisa de a encontrar, ler e adicionar ao índice. Se o domínio é novo e ainda não tem links externos, esse processo demora um pouco mais." },
            {
              type: "source",
              before: "Segundo o ",
              links: [{ label: "guia da Google para pedir novo rastreamento", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=pt-PT" }],
              after: ", o rastreamento leva normalmente de alguns dias a algumas semanas e o pedido não garante inclusão imediata. Pesquisar site:oseudominio.pt também mostra apenas uma amostra parcial.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Quatro pontos técnicos a verificar primeiro",
          blocks: [
            { type: "p", text: "Se passarem duas ou três semanas sem resultados, exclua estes bloqueios habituais:" },
            {
              type: "ul",
              items: [
                "O site continua em rascunho ou com palavra-passe?: Muitas ferramentas mantêm a página privada até clicar em Publicar.",
                "Há uma opção noindex ligada?: Se ficou ativa a definição para esconder dos motores de busca durante a edição, o Google ignora a página.",
                "O ficheiro robots.txt está a bloquear o acesso?: Uma regra como Disallow: / impede o rastreamento.",
                "O domínio próprio carrega corretamente em HTTPS?: Confirme se abre sem avisos de segurança nem redirecionamentos quebrados.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Como verificar gratuitamente na Google Search Console",
          blocks: [
            { type: "p", text: "A Google Search Console é gratuita e mostra exatamente se o Google consegue ler as suas páginas:" },
            {
              type: "ol",
              items: [
                { lead: "Adicione e confirme o domínio:", text: "Entre na Search Console e valide a propriedade através de um registo DNS." },
                { lead: "Use a Inspeção de URL:", text: "Cole o endereço da página inicial no topo para ver se surge «O URL está no Google» ou algum bloqueio." },
                { lead: "Peça a indexação uma vez:", text: "Se a página estiver acessível, clique em Pedir indexação (repetir não acelera a fila)." },
                { lead: "Submeta o sitemap.xml:", text: "Envie o sitemap para ajudar o Google a encontrar as páginas novas." },
              ],
            },
            {
              type: "source",
              before: "A ",
              links: [{ label: "visão geral de sitemaps da Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=pt-PT" }],
              after: " explica que um sitemap ajuda a descobrir sites novos com poucos links externos.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Ligue o site ao seu Perfil da Empresa no Google",
          blocks: [
            { type: "p", text: "Mesmo com o site indexado, as pesquisas locais mostram muitas vezes o Google Maps primeiro. Adicione o endereço do site ao seu Perfil da Empresa no Google (Editar perfil > Contacto > Website)." },
            { type: "p", text: "Confirme que o nome, telefone, horário e serviços coincidem em ambos os locais. Isso dá confiança a quem procura, embora nenhuma definição garanta uma posição específica." },
          ],
        },
        {
          id: "start",
          heading: "Comece com a base técnica já tratada",
          blocks: [
            { type: "p", text: "A verificação é mais simples quando o site inclui de origem robots.txt, sitemap.xml e dados estruturados LocalBusiness." },
            { type: "p", text: "No StacksGPT, o rascunho permanece privado enquanto edita, e os sites publicados incluem automaticamente robots.txt, sitemap.xml e dados estruturados da empresa." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "indexação no Google, Search Console, site empresarial",
    },
    pl: {
      seoTitle: "Dlaczego strony nie ma jeszcze w Google? | StacksGPT",
      title: "Dlaczego strona firmy nie pojawia się jeszcze w Google (i co sprawdzić najpierw)",
      metaDescription: "Opublikowałeś stronę firmy, ale nie widać jej w Google? Sprawdź najpierw czas indeksowania, tagi noindex, mapę strony i Google Search Console.",
      deck: "Nowo opublikowana strona otwiera się po wpisaniu adresu, ale nie trafia do Google tego samego dnia. Te proste kroki pokażą, co warto sprawdzić.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "NOWA STRONA",
        leftTitle: "Online, czeka na indeks",
        leftSub: "Indeksowanie trwa dni lub tygodnie",
        rightLabel: "CO SPRAWDZIĆ",
        rightTitle: "Search Console i ustawienia",
        rightSub: "Noindex · Robots.txt · Sitemap · Profil",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Zupełnie nowa strona rzadko pojawia się w wynikach Google w dniu publikacji. Indeksowanie trwa zazwyczaj od kilku dni do kilku tygodni. Zanim zapłacisz agencji SEO, sprawdź cztery podstawy: czy strona jest opublikowana, czy nie blokuje jej tag noindex lub robots.txt, czy ma mapę witryny oraz co pokazuje Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "Daj Google czas na odkrycie nowej strony",
          blocks: [
            { type: "p", text: "Po publikacji stronę można otworzyć bezpośrednio z linku, ale Google musi ją jeszcze znaleźć, odczytać i zapisać w indeksie. Przy świeżej domenie bez linków z innych serwisów trwa to nieco dłużej." },
            {
              type: "source",
              before: "Według ",
              links: [{ label: "wskazówek Google dotyczących ponownego indeksowania", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=pl" }],
              after: " proces trwa zwykle od kilku dni do kilku tygodni, a wysłanie prośby nie gwarantuje natychmiastowego efektu. Wpisanie site:twojadomena.pl daje również tylko przybliżony podgląd.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "Cztery kwestie techniczne do sprawdzenia w pierwszej kolejności",
          blocks: [
            { type: "p", text: "Jeśli po dwóch lub trzech tygodniach strona nadal się nie pojawia, wyklucz najczęstsze blokady:" },
            {
              type: "ul",
              items: [
                "Czy strona nadal jest szkicem lub ma hasło?: Wiele kreatorów ukrywa witrynę do momentu zatwierdzenia publikacji.",
                "Czy włączony jest tag noindex?: Opcja „Zniechęcaj wyszukiwarki do indeksowania”, używana podczas prac nad stroną, blokuje Google, jeśli zostanie włączona.",
                "Czy plik robots.txt blokuje roboty?: Zapis Disallow: / całkowicie wstrzymuje indeksowanie.",
                "Czy własna domena działa poprawnie po HTTPS?: Upewnij się, że strona otwiera się bez ostrzeżeń bezpieczeństwa i błędnych przekierowań.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "Sprawdź za darmo w Google Search Console",
          blocks: [
            { type: "p", text: "Google Search Console to bezpłatne narzędzie Google, które pokazuje faktyczny status Twojej strony:" },
            {
              type: "ol",
              items: [
                { lead: "Dodaj i zweryfikuj domenę:", text: "Zaloguj się do Search Console i potwierdź własność poprzez rekord DNS u rejestratora." },
                { lead: "Użyj narzędzia Sprawdzanie adresu URL:", text: "Wklej adres strony głównej na górze, aby zobaczyć, czy widnieje status „Adres URL znajduje się w Google” albo konkretny błąd." },
                { lead: "Poproś o zindeksowanie raz:", text: "Gdy strona działa i nie ma blokad, kliknij Poproś o zindeksowanie (wielokrotne klikanie nie przysza kolejki)." },
                { lead: "Prześlij plik sitemap.xml:", text: "Dodaj mapę witryny, aby ułatwić robotom odnalezienie podstron." },
              ],
            },
            {
              type: "source",
              before: "",
              links: [{ label: "Przegląd map witryn Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=pl" }],
              after: " wyjaśnia, że mapa strony pomaga szybciej odnaleźć nowe witryny z małą liczbą linków zewnętrznych.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "Połącz stronę z Profilem Firmy w Google",
          blocks: [
            { type: "p", text: "Nawet gdy strona jest już w indeksie, w wynikach lokalnych użytkownicy często widzą najpierw Mapy Google. Dodaj adres swojej strony do Profilu Firmy w Google (Edytuj profil > Kontakt > Witryna)." },
            { type: "p", text: "Zadbaj o to, by nazwa firmy, numer telefonu, godziny otwarcia i lista usług zgadzały się w obu miejscach. To buduje zaufanie klientów, choć żadne ustawienie nie gwarantuje konkretnej pozycji w wynikach." },
          ],
        },
        {
          id: "start",
          heading: "Zacznij z gotowymi podstawami technicznymi",
          blocks: [
            { type: "p", text: "Kontrola jest prostsza, gdy strona od razu ma poprawny plik robots.txt, sitemap.xml oraz dane strukturalne LocalBusiness." },
            { type: "p", text: "W StacksGPT Twój szkic pozostaje prywatny podczas edycji, a każda opublikowana strona otrzymuje automatycznie własny plik robots.txt, sitemap.xml i uporządkowane dane firmy." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "indeksowanie w Google, Search Console, strona firmowa",
    },
    ar: {
      seoTitle: "لماذا لا يظهر موقعك في Google بعد؟ | StacksGPT",
      title: "لماذا لا يظهر موقع مشروعك الصغير في Google بعد (وماذا تفحص أولاً)",
      metaDescription: "نشرت موقع شركتك ولم يظهر في Google بعد؟ تعرّف على ما يجب فحصه أولاً: وقت الفهرسة، ووسوم noindex، وخريطة الموقع، وGoogle Search Console.",
      deck: "الموقع المنشور حديثاً يفتح عند كتابة عنوانه مباشرة، لكنه لا يظهر في نتائج Google في اليوم نفسه. هذه الفحوصات البسيطة توضح ما يجب التأكد منه أولاً.",
      readTime: "5 دقائق قراءة",
      category: "مواقع الأعمال المحلية",
      art: {
        leftLabel: "موقع جديد",
        leftTitle: "منشور، بانتظار الفهرسة",
        leftSub: "يستغرق الزحف أياماً إلى أسابيع",
        rightLabel: "ما يجب فحصه",
        rightTitle: "Search Console والإعدادات",
        rightSub: "Noindex · Robots.txt · Sitemap · الملف",
      },
      shortAnswerLabel: "إجابة مختصرة:",
      shortAnswer: "نادراً ما يظهر الموقع الجديد في Google في يوم نشره نفسه؛ إذ تستغرق الفهرسة عادةً من بضعة أيام إلى عدة أسابيع. قبل دفع أي تكاليف لخدمات SEO، افحص أربعة أساسيات: هل الموقع منشور فعلاً، وهل يمنع وسم noindex أو ملف robots.txt محركات البحث، وهل خريطة الموقع متاحة، وماذا يظهر في Google Search Console.",
      sections: [
        {
          id: "indexing-time",
          heading: "امنح Google وقتاً لاكتشاف الموقع الجديد",
          blocks: [
            { type: "p", text: "نشر الموقع يجعله متاحاً لمن يملك الرابط، لكن Google لا يزال بحاجة إلى اكتشافه وزحفه وإضافته إلى الفهرس. وإذا كان النطاق جديداً ولا تشير إليه مواقع أخرى بعد، فقد يستغرق ذلك وقتاً أطول." },
            {
              type: "source",
              before: "وفقاً ",
              links: [{ label: "لإرشادات Google حول طلب إعادة الزحف", href: "https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl?hl=ar" }],
              after: "، تستغرق العملية عادةً من بضعة أيام إلى بضعة أسابيع، وطلب الفهرسة لا يضمن الظهور الفوري. كما أن البحث بعبارة site:yourdomain.com يعطي لمحة تقريبية فقط ولا يعرض دائماً كل الصفحات المفهرسة.",
            },
          ],
        },
        {
          id: "technical-checks",
          heading: "أربعة أمور تقنية تفحصها أولاً",
          blocks: [
            { type: "p", text: "إذا مرّ أكثر من أسبوعين دون ظهور الصفحة الرئيسية، استبعد هذه الأسباب الشائعة:" },
            {
              type: "ul",
              items: [
                "هل الموقع لا يزال مسودة أو محمياً بكلمة مرور؟: تبقى بعض المواقع خاصة حتى تضغط على نشر أو تزيل شاشة الإطلاق القريب.",
                "هل خيار noindex مفعّل؟: تضع بعض المنصات خياراً لإخفاء الموقع أثناء التصميم، وإذا بقي مفعّلاً يتجاهل Google الصفحة.",
                "هل ملف robots.txt يمنع الزحف؟: قاعدة مثل Disallow: / تطلب من محركات البحث عدم زحف موقعك.",
                "هل يعمل النطاق المخصص عبر HTTPS بسلاسة؟: تأكد من فتح العنوان دون تحذيرات أمان أو إعادة توجيه معطلة.",
              ],
            },
          ],
        },
        {
          id: "search-console",
          heading: "الفحص المجاني عبر Google Search Console",
          blocks: [
            { type: "p", text: "أداة Google Search Console مجانية وتوضح مباشرة إن كان بإمكان Google قراءة صفحاتك:" },
            {
              type: "ol",
              items: [
                { lead: "أضف نطاقك وأثبت ملكيته:", text: "سجّل الدخول إلى Search Console وأثبت الملكية عبر سجل DNS لدى مزود النطاق." },
                { lead: "استخدم أداة فحص عنوان URL:", text: "الصق رابط صفحتك الرئيسية في الأعلى لمعرفة إن كان يظهر «عنوان URL متوفر على Google» أم هناك حظر." },
                { lead: "اطلب الفهرسة مرة واحدة:", text: "إذا كانت الصفحة منشورة وغير محجوبة، اختر طلب الفهرسة (تكرار الطلب لا يسرّع الدور)." },
                { lead: "أرسل ملف sitemap.xml:", text: "أرسل خريطة الموقع لمساعدة Google على العثور على الصفحات الجديدة." },
              ],
            },
            {
              type: "source",
              before: "توضح ",
              links: [{ label: "نظرة Google العامة على خرائط المواقع", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=ar" }],
              after: " أن خريطة الموقع تساعد Google على اكتشاف المواقع الجديدة ذات الروابط الخارجية القليلة.",
            },
          ],
        },
        {
          id: "gbp-link",
          heading: "اربط موقعك بملفك التجاري على Google",
          blocks: [
            { type: "p", text: "حتى بعد فهرسة الموقع، يرى الباحثون محلياً نتائج خرائط Google أولاً في كثير من الأحيان. أضف رابط موقعك في ملفك التجاري على Google (تعديل الملف التجاري > جهة الاتصال > الموقع الإلكتروني)." },
            { type: "p", text: "تأكد من تطابق اسم النشاط ورقم الهاتف وساعات العمل والخدمات في المكانين، فهذا يساعد العملاء على التأكد من الوصول إلى العمل الصحيح، مع العلم أن أي إعداد لا يضمن ترتيباً محدداً." },
          ],
        },
        {
          id: "start",
          heading: "ابدأ بأساسيات تقنية جاهزة",
          blocks: [
            { type: "p", text: "يصبح الفحص أسهل بكثير عندما يتضمن موقعك منذ البداية ملف robots.txt وsitemap.xml وبيانات LocalBusiness المنظمة." },
            { type: "p", text: "مع StacksGPT، تبقى مسودتك خاصة أثناء التعديل، وتصدر المواقع المنشورة ومعها تلقائياً robots.txt وsitemap.xml وبيانات النشاط المنظمة." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "فهرسة Google، Search Console، موقع شركة صغيرة",
    },
  },

  "one-page-vs-multi-page-website": {
    en: {
      seoTitle: "One-Page vs. Multi-Page Website for Business | StacksGPT",
      title: "One-Page Website vs. Multi-Page Website: Which Does a Small Business Need?",
      metaDescription: "Compare a one-page website vs. a multi-page site for your small business: when one page is enough, when separate pages help, and how to decide.",
      deck: "You do not always need separate pages for Services, About, and Contact on day one. Here is when one focused page is enough—and when expanding helps.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "ONE-PAGE SITE",
        leftTitle: "Fast & focused",
        leftSub: "Overview · Services · Hours · Contact",
        rightLabel: "MULTI-PAGE SITE",
        rightTitle: "Room to grow",
        rightSub: "Home · Services · About · Contact",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "Neither format is automatically right for every business. A one-page website is often the fastest way for a small local business to get accurate hours, services, and contact details online without maintaining empty pages. A multi-page website becomes more useful when you offer distinct services that each need their own explanation or separate URL in search results.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "What a one-page website does well",
          blocks: [
            { type: "p", text: "A one-page website puts everything a visitor needs—what you do, your main services, photos, reviews, hours, and contact options—on a single scrollable page. On a phone, scrolling straight down is often easier than opening a menu and guessing which link to tap." },
            { type: "p", text: "It is also much faster to launch and keep accurate. When your hours or phone number change, you only have one page to check and update, and there are no half-finished “Coming soon” subpages sitting on your site." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Where a single page runs out of room",
          blocks: [
            { type: "p", text: "The trade-off is focus. Because everything lives at one web address, you only have one page title, one meta description, and one place to explain every service you offer." },
            { type: "p", text: "If a dental clinic offers cleanings, braces, and implants, or a contractor handles kitchens, bathrooms, and roofing, squeezing detailed answers to every question onto one page makes it long and harder to scan. It also limits how clearly search engines can match a specific page to a specific service query." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "What a multi-page website adds",
          blocks: [
            { type: "p", text: "Splitting your site into separate pages—typically Home, Services, About, and Contact—gives each topic its own address and breathing room." },
            {
              type: "source",
              before: "Google’s ",
              links: [
                { label: "SEO Starter Guide", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=en" },
                { label: "sitemaps overview", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=en" },
              ],
              between: " recommends organizing content logically so visitors and search engines can tell what each page is about, and Google’s ",
              after: " notes that clear internal links and a sitemap help search engines discover all of your pages.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "How to decide for your business",
          blocks: [
            { type: "p", text: "Start with what your customers actually need today rather than what a large company builds:" },
            {
              type: "ol",
              items: [
                { lead: "Do you offer one focused service or a short menu?", text: "A single, well-ordered page is usually enough to start." },
                { lead: "Do you run several distinct services that need separate explanations?", text: "Separate pages keep each service clear and uncluttered." },
                { lead: "Do you have time to write and update multiple pages?", text: "If not, one complete page beats five thin, repetitive ones." },
                { lead: "Will customers mostly arrive from Google Maps or word of mouth?", text: "A focused homepage that answers basic questions quickly often does the job well." },
                { lead: "Can you expand later?", text: "Many businesses launch a clean homepage first and add Services, About, or Contact pages only once customers ask for more detail." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start with one clear page, expand when you need to",
          blocks: [
            { type: "p", text: "You do not need to lock yourself into a big multi-page project just to get online. A useful homepage you publish this week helps customers more than a ten-page site that stays unfinished for months." },
            { type: "p", text: "With StacksGPT, you can start with a free homepage preview built from your Google Business Profile, review it on phone and desktop, and expand with additional pages if your business later needs them." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "one-page website, multi-page website, small-business website",
    },
    de: {
      seoTitle: "One-Page- oder Mehrseiten-Website? | StacksGPT",
      title: "One-Page-Website oder mehrere Seiten: Was braucht Ihr Betrieb?",
      metaDescription: "One-Page-Website oder mehrere Seiten? Erfahren Sie, wann eine Seite für lokale Betriebe reicht, wann Unterseiten helfen und wie Sie sinnvoll starten.",
      deck: "Muss es von Anfang an eine Website mit mehreren Unterseiten sein? Wann eine einzelne Seite ausreicht – und wann sich zusätzliche Seiten lohnen.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "ONE-PAGE-WEBSITE",
        leftTitle: "Schnell & klar",
        leftSub: "Überblick · Leistungen · Zeiten · Kontakt",
        rightLabel: "MEHRSEITEN-WEBSITE",
        rightTitle: "Platz zum Wachsen",
        rightSub: "Start · Leistungen · Über uns · Kontakt",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Keine der beiden Formen passt pauschal zu jedem Betrieb. Eine One-Page-Website ist oft der schnellste Weg, Öffnungszeiten, Leistungen und Kontakt sauber online zu bringen. Eine Website mit mehreren Seiten lohnt sich vor allem dann, wenn Sie verschiedene Leistungen anbieten, die jeweils eine eigene Erklärung und Adresse verdienen.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "Was eine One-Page-Website gut kann",
          blocks: [
            { type: "p", text: "Auf einer einseitigen Website stehen alle wichtigen Infos auf einer einzigen scrollbaren Seite: Tätigkeit, Leistungen, Fotos, Bewertungen, Öffnungszeiten und Kontakt. Auf dem Smartphone ist einfaches Scrollen oft bequemer, als ein Menü zu öffnen." },
            { type: "p", text: "Zudem geht die Pflege schnell: Wenn sich Zeiten oder Telefonnummern ändern, müssen Sie nur eine Seite prüfen – ohne leere Unterseiten." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Wo eine einzelne Seite an Grenzen stößt",
          blocks: [
            { type: "p", text: "Weil alles unter derselben Adresse liegt, gibt es nur einen Seitentitel und eine Beschreibung. Wenn Sie sehr unterschiedliche Leistungen anbieten, wird eine einzelne Seite schnell lang und unübersichtlich, und Suchmaschinen können einzelne Angebote weniger gezielt zuordnen." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Was mehrere Seiten zusätzlich bringen",
          blocks: [
            { type: "p", text: "Eigene Seiten wie Startseite, Leistungen, Über uns und Kontakt geben jedem Thema Platz und eine eigene Webadresse." },
            {
              type: "source",
              before: "Googles ",
              links: [
                { label: "SEO-Startleitfaden", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=de" },
                { label: "Übersicht zu Sitemaps", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=de" },
              ],
              between: " empfiehlt eine logische Struktur, damit Besucher und Suchmaschinen sofort erkennen, worum es auf jeder Seite geht, und die ",
              after: " betont, dass interne Links und eine Sitemap beim Auffinden aller Seiten helfen.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "So entscheiden Sie für Ihren Betrieb",
          blocks: [
            { type: "p", text: "Beginnen Sie bei dem, was Ihre Kunden heute wirklich brauchen:" },
            {
              type: "ol",
              items: [
                { lead: "Bieten Sie eine klare Hauptleistung oder ein überschaubares Angebot an?", text: "Dann reicht zum Start meist eine gut aufgebaute Seite." },
                { lead: "Haben Sie mehrere eigenständige Leistungen mit Erklärungsbedarf?", text: "Eigene Unterseiten halten alles übersichtlich." },
                { lead: "Haben Sie Zeit, mehrere Seiten zu pflegen?", text: "Eine vollständige Seite ist besser als fünf dünne Seiten." },
                { lead: "Kommen Kunden meist über Google Maps oder Empfehlungen?", text: "Eine klare Startseite erfüllt diesen Zweck oft optimal." },
                { lead: "Können Sie später erweitern?", text: "Starten Sie schlank und ergänzen Sie Unterseiten erst, wenn tatsächlich Bedarf entsteht." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Erst klar starten, bei Bedarf erweitern",
          blocks: [
            { type: "p", text: "Eine hilfreiche Startseite, die diese Woche online geht, bringt mehr als ein großes Projekt, das monatelang unfertig bleibt." },
            { type: "p", text: "Mit StacksGPT erstellen Sie zunächst eine kostenlose Startseiten-Vorschau aus Ihrem Google Unternehmensprofil und können Ihre Website später um weitere Seiten ergänzen, wenn Ihr Angebot wächst." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "One-Page-Website, Mehrseiten-Website, Firmenwebsite",
    },
    fr: {
      seoTitle: "Site one-page ou multi-pages ? | StacksGPT",
      title: "Site one-page ou multi-pages : que choisir pour une petite entreprise ?",
      metaDescription: "Site one-page ou multi-pages ? Découvrez quand une seule page suffit pour une entreprise locale, quand ajouter des pages et comment choisir.",
      deck: "Faut-il forcément créer plusieurs pages dès le premier jour ? Voici quand une seule page suffit et quand des pages dédiées deviennent utiles.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "SITE ONE-PAGE",
        leftTitle: "Rapide & ciblé",
        leftSub: "Aperçu · Services · Horaires · Contact",
        rightLabel: "SITE MULTI-PAGES",
        rightTitle: "De la place pour grandir",
        rightSub: "Accueil · Services · À propos · Contact",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Aucun format n’est universel. Un site one-page est souvent le moyen le plus rapide de mettre en ligne vos horaires, services et contacts sans pages vides. Un site multi-pages devient plus pertinent lorsque vous proposez plusieurs services distincts qui méritent chacun leur propre page et leur propre URL.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "Les points forts d’un site one-page",
          blocks: [
            { type: "p", text: "Tout tient sur une seule page fluide : activité, services, photos, avis, horaires et contact. Sur mobile, faire défiler l’écran est souvent plus simple que d’ouvrir un menu. La mise à jour est également plus rapide lorsqu’un horaire ou un numéro change." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Les limites d’une page unique",
          blocks: [
            { type: "p", text: "Puisque tout partage une seule adresse, vous n’avez qu’un titre et une description pour l’ensemble de vos activités. Si vous proposez des prestations très différentes, la page devient longue et moins ciblée pour les moteurs de recherche." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Ce qu’apporte un site multi-pages",
          blocks: [
            { type: "p", text: "Séparer Accueil, Services, À propos et Contact donne de l’espace à chaque sujet." },
            {
              type: "source",
              before: "Le ",
              links: [
                { label: "guide de démarrage SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=fr" },
                { label: "présentation des sitemaps de Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=fr" },
              ],
              between: " conseille d’organiser clairement vos contenus pour vos visiteurs, et la ",
              after: " rappelle que des liens internes clairs et un sitemap aident Google à découvrir toutes vos pages.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Comment décider pour votre activité",
          blocks: [
            { type: "p", text: "Partez de ce dont vos clients ont besoin aujourd’hui :" },
            {
              type: "ol",
              items: [
                { lead: "Vous avez une offre simple et ciblée ?", text: "Une page unique bien structurée suffit souvent pour démarrer." },
                { lead: "Vous proposez plusieurs services distincts ?", text: "Des pages dédiées rendent chaque offre plus claire." },
                { lead: "Avez-vous le temps d’entretenir plusieurs pages ?", text: "Mieux vaut une page complète que cinq pages vides." },
                { lead: "Vos clients viennent surtout de Google Maps ou du bouche-à-oreille ?", text: "Une page d’accueil claire répond déjà à leurs questions." },
                { lead: "Pourrez-vous agrandir le site plus tard ?", text: "Commencez simple et ajoutez des pages au besoin." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Commencer simple, évoluer ensuite",
          blocks: [
            { type: "p", text: "Une page d’accueil utile publiée cette semaine aide davantage vos clients qu’un grand site inachevé pendant des mois." },
            { type: "p", text: "Avec StacksGPT, vous créez gratuitement un aperçu de page d’accueil depuis votre fiche Google, puis vous ajoutez des pages si votre activité en ressent le besoin." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "site one-page, site multi-pages, site web d’entreprise",
    },
    es: {
      seoTitle: "¿Web de una página o varias páginas? | StacksGPT",
      title: "Web de una página o de varias páginas: ¿qué necesita un negocio pequeño?",
      metaDescription: "¿Web de una página o de varias? Descubra cuándo basta una portada para un negocio local, cuándo ayudan las páginas separadas y cómo decidir.",
      deck: "No siempre hace falta crear varias secciones desde el primer día. Cuándo basta una página única y cuándo conviene separar contenido.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "UNA PÁGINA",
        leftTitle: "Rápida y directa",
        leftSub: "Resumen · Servicios · Horario · Contacto",
        rightLabel: "VARIAS PÁGINAS",
        rightTitle: "Espacio para crecer",
        rightSub: "Inicio · Servicios · Nosotros · Contacto",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Ningún formato es obligatorio para todos. Una web de una sola página suele ser la forma más rápida de publicar horarios, servicios y contacto sin dejar páginas vacías. Una web de varias páginas es más útil cuando ofrece servicios distintos que requieren explicaciones separadas y su propia dirección web.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "Qué resuelve bien una web de una página",
          blocks: [
            { type: "p", text: "Todo aparece en una sola pantalla desplazable: qué hace, servicios, fotos, reseñas, horario y contacto. En el móvil suele resultar cómodo bajar por la página sin abrir menús, y mantener los datos al día requiere menos tiempo." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Cuándo se queda corta una sola página",
          blocks: [
            { type: "p", text: "Al compartir una única URL, solo dispone de un título y una descripción para todo el negocio. Si combina servicios muy diferentes, la página se alarga y resulta más difícil orientar búsquedas específicas hacia el contenido adecuado." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Qué añade una web de varias páginas",
          blocks: [
            { type: "p", text: "Dividir en Inicio, Servicios, Nosotros y Contacto da espacio propio a cada tema." },
            {
              type: "source",
              before: "La ",
              links: [
                { label: "guía de iniciación al SEO de Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=es" },
                { label: "descripción general de sitemaps de Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=es" },
              ],
              between: " recomienda una estructura clara para usuarios y buscadores, y la ",
              after: " explica que los enlaces internos y el sitemap ayudan a descubrir todo el sitio.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Cómo elegir para su negocio",
          blocks: [
            { type: "p", text: "Empiece por lo que sus clientes necesitan hoy:" },
            {
              type: "ol",
              items: [
                { lead: "¿Tiene una oferta sencilla o pocos servicios?", text: "Una página clara suele bastar al empezar." },
                { lead: "¿Ofrece servicios muy distintos entre sí?", text: "Las páginas separadas facilitan la lectura." },
                { lead: "¿Tiene tiempo para mantener varias páginas?", text: "Una página completa es mejor que cinco casi vacías." },
                { lead: "¿Sus clientes llegan sobre todo por Google Maps o recomendaciones?", text: "Una portada clara suele cubrir lo esencial." },
                { lead: "¿Puede ampliar después?", text: "Publique primero lo necesario y añada páginas cuando haga falta." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Empiece claro y amplíe cuando lo necesite",
          blocks: [
            { type: "p", text: "Una portada útil publicada esta semana ayuda más que una web de diez páginas que nunca termina de salir." },
            { type: "p", text: "Con StacksGPT, puede empezar con una vista previa gratuita desde su Perfil de Empresa de Google y añadir más páginas más adelante si su negocio lo requiere." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "web de una página, web multipágina, web para negocios",
    },
    it: {
      seoTitle: "Sito monopagina o multipagina? | StacksGPT",
      title: "Sito monopagina o multipagina: quale serve a una piccola impresa?",
      metaDescription: "Sito monopagina o multipagina? Scopra quando basta una sola pagina per un’attività locale, quando convengono pagine dedicate e come scegliere.",
      deck: "Non è sempre necessario creare subito molte pagine. Ecco quando basta una pagina unica e quando convengono sezioni dedicate.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "MONOPAGINA",
        leftTitle: "Veloce e chiara",
        leftSub: "Panoramica · Servizi · Orari · Contatti",
        rightLabel: "MULTIPAGINA",
        rightTitle: "Spazio per crescere",
        rightSub: "Home · Servizi · Chi siamo · Contatti",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Nessun formato va bene per tutte le aziende. Un sito monopagina è spesso il modo più veloce per mettere online orari, servizi e contatti. Un sito multipagina diventa più utile quando offre servizi diversi che meritano ciascuno la propria spiegazione e il proprio indirizzo web.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "Cosa fa bene un sito monopagina",
          blocks: [
            { type: "p", text: "Riunisce tutto in un’unica pagina scorrevole: chi è, servizi, foto, recensioni, orari e contatti. Da smartphone è immediato da leggere e molto rapido da aggiornare quando cambiano orari o recapiti." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Dove una sola pagina mostra i suoi limiti",
          blocks: [
            { type: "p", text: "Avendo un solo URL, può usare un solo titolo e una sola descrizione. Con tanti servizi diversi la pagina diventa lunga e meno chiara per ricerche mirate." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Cosa aggiunge un sito multipagina",
          blocks: [
            { type: "p", text: "Separare Home, Servizi, Chi siamo e Contatti dà spazio a ogni argomento." },
            {
              type: "source",
              before: "La ",
              links: [
                { label: "guida introduttiva alla SEO di Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=it" },
                { label: "panoramica sulle Sitemap di Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=it" },
              ],
              between: " consiglia una struttura chiara per utenti e motori di ricerca, e la ",
              after: " spiega che link interni ordinati e sitemap aiutano a trovare tutte le pagine.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Come decidere per la Sua attività",
          blocks: [
            { type: "p", text: "Parta da ciò che serve davvero ai Suoi clienti oggi:" },
            {
              type: "ol",
              items: [
                { lead: "Offre un servizio mirato o un elenco breve?", text: "Una sola pagina chiara basta per iniziare." },
                { lead: "Ha più servizi distinti da spiegare bene?", text: "Pagine dedicate mantengono tutto ordinato." },
                { lead: "Ha tempo per aggiornare più pagine?", text: "Meglio una pagina completa di cinque povere di contenuti." },
                { lead: "I clienti arrivano soprattutto da Google Maps o passaparola?", text: "Una homepage chiara è spesso sufficiente." },
                { lead: "Può ampliare in seguito?", text: "Parta in modo essenziale e aggiunga pagine quando serve davvero." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Partire semplice e crescere con calma",
          blocks: [
            { type: "p", text: "Una homepage utile pubblicata questa settimana è più preziosa di un sito da dieci pagine rimasto in bozza." },
            { type: "p", text: "Con StacksGPT, può creare un’anteprima gratuita dalla Sua scheda Google e aggiungere nuove pagine in un secondo momento se la Sua attività lo richiede." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "sito monopagina, sito multipagina, sito web aziendale",
    },
    nl: {
      seoTitle: "One-page website of meerdere pagina’s? | StacksGPT",
      title: "One-page website of meerdere pagina’s: wat heeft uw bedrijf nodig?",
      metaDescription: "One-page website of meerdere pagina’s? Lees wanneer één pagina genoeg is voor een lokaal bedrijf, wanneer losse pagina’s helpen en hoe u kiest.",
      deck: "Moet u direct met meerdere pagina’s starten? Lees wanneer één overzichtelijke pagina voldoende is en wanneer losse pagina’s helpen.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "ONE-PAGE WEBSITE",
        leftTitle: "Snel & overzichtelijk",
        leftSub: "Overzicht · Diensten · Tijden · Contact",
        rightLabel: "MEERDERE PAGINA’S",
        rightTitle: "Ruimte om te groeien",
        rightSub: "Home · Diensten · Over ons · Contact",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Geen enkele opzet is voor elk bedrijf het best. Een one-page website is vaak de snelste manier om openingstijden, diensten en contactgegevens netjes online te zetten. Meerdere pagina’s zijn handiger zodra u verschillende diensten aanbiedt die elk een eigen uitleg en webadres verdienen.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "Wat een one-page website goed doet",
          blocks: [
            { type: "p", text: "Alles staat op één scrollbare pagina: wat u doet, uw diensten, foto’s, reviews, openingstijden en contact. Op een telefoon leest dat vlot weg en u hoeft maar één plek bij te werken." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Waar één pagina tekortschiet",
          blocks: [
            { type: "p", text: "Met één webadres hebt u maar één paginatitel en omschrijving. Biedt u uiteenlopende diensten aan, dan wordt een enkele pagina snel erg lang en minder gericht op specifieke zoekvragen." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Wat meerdere pagina’s toevoegen",
          blocks: [
            { type: "p", text: "Losse pagina’s voor Home, Diensten, Over ons en Contact geven elk onderwerp ruimte." },
            {
              type: "source",
              before: "Google’s ",
              links: [
                { label: "SEO-startersgids", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=nl" },
                { label: "sitemap-overzicht van Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=nl" },
              ],
              between: " raadt een logische indeling aan voor bezoekers en zoekmachines, en het ",
              after: " legt uit dat interne links en een sitemap helpen om alle pagina’s te vinden.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Zo kiest u voor uw bedrijf",
          blocks: [
            { type: "p", text: "Kijk naar wat uw klanten vandaag nodig hebben:" },
            {
              type: "ol",
              items: [
                { lead: "Hebt u één duidelijke dienst of beperkt aanbod?", text: "Eén sterke pagina is vaak genoeg om te starten." },
                { lead: "Biedt u meerdere losse diensten aan?", text: "Aparte pagina’s houden elk onderwerp overzichtelijk." },
                { lead: "Hebt u tijd om meerdere pagina’s actueel te houden?", text: "Eén goede pagina wint het van vijf dunne pagina’s." },
                { lead: "Komen klanten vooral via Google Maps of mond-tot-mondreclame?", text: "Een duidelijke homepage voldoet vaak prima." },
                { lead: "Kunt u later uitbreiden?", text: "Begin klein en voeg pas pagina’s toe zodra klanten meer detail zoeken." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Start overzichtelijk en breid later uit",
          blocks: [
            { type: "p", text: "Een heldere homepage die deze week live staat, helpt meer dan een groot project dat maanden blijft liggen." },
            { type: "p", text: "Met StacksGPT begint u met een gratis homepage-voorbeeld vanuit uw Google Bedrijfsprofiel en breidt u uw site later uit met extra pagina’s wanneer dat nodig is." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "one-page website, meerdere pagina’s, zakelijke website",
    },
    pt: {
      seoTitle: "Site de uma página ou várias páginas? | StacksGPT",
      title: "Site de uma página ou várias páginas: o que precisa uma pequena empresa?",
      metaDescription: "Site de uma página ou várias? Veja quando uma só página chega para um negócio local, quando páginas dedicadas ajudam e como decidir.",
      deck: "Nem sempre é preciso criar várias páginas logo no início. Veja quando uma página única chega e quando vale a pena separar conteúdos.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "UMA PÁGINA",
        leftTitle: "Rápido e direto",
        leftSub: "Resumo · Serviços · Horário · Contacto",
        rightLabel: "VÁRIAS PÁGINAS",
        rightTitle: "Espaço para crescer",
        rightSub: "Início · Serviços · Sobre · Contacto",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "Nenhum formato serve igual para todos. Um site de uma página é muitas vezes a forma mais rápida de publicar horários, serviços e contacto sem páginas vazias. Várias páginas tornam-se mais úteis quando oferece serviços distintos que merecem explicação e endereço próprios.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "O que um site de uma página faz bem",
          blocks: [
            { type: "p", text: "Coloca tudo num único ecrã fácil de percorrer: serviços, fotos, avaliações, horário e contacto. No telemóvel é simples de ler e mais rápido de manter atualizado." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Quando uma só página fica curta",
          blocks: [
            { type: "p", text: "Com um único endereço web, existe apenas um título e uma descrição. Para vários serviços diferentes, a página torna-se longa e menos clara para pesquisas específicas." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "O que acrescenta um site com várias páginas",
          blocks: [
            { type: "p", text: "Separar Início, Serviços, Sobre e Contacto dá espaço a cada tema." },
            {
              type: "source",
              before: "O ",
              links: [
                { label: "Guia inicial de SEO da Google", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pt-PT" },
                { label: "visão geral de sitemaps da Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=pt-PT" },
              ],
              between: " recomenda uma estrutura lógica para visitantes e motores de busca, e a ",
              after: " explica que links internos claros e um sitemap ajudam a encontrar todas as páginas.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Como decidir para o seu negócio",
          blocks: [
            { type: "p", text: "Comece por aquilo de que os clientes precisam hoje:" },
            {
              type: "ol",
              items: [
                { lead: "Oferece um serviço focado ou lista curta?", text: "Uma página clara costuma chegar para começar." },
                { lead: "Tem vários serviços distintos?", text: "Páginas separadas tornam tudo mais organizado." },
                { lead: "Tem tempo para atualizar várias páginas?", text: "Uma página completa vale mais do que cinco vazias." },
                { lead: "Os clientes chegam sobretudo pelo Google Maps ou recomendações?", text: "Uma página inicial clara costuma cumprir bem o papel." },
                { lead: "Pode crescer mais tarde?", text: "Comece simples e adicione páginas quando houver necessidade." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Comece simples e cresça ao seu ritmo",
          blocks: [
            { type: "p", text: "Uma página inicial útil publicada esta semana ajuda mais do que um projeto grande parado durante meses." },
            { type: "p", text: "Com o StacksGPT, começa com uma pré-visualização gratuita feita a partir da ficha Google e pode acrescentar mais páginas quando o negócio pedir." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "site de uma página, várias páginas, site empresarial",
    },
    pl: {
      seoTitle: "Strona one-page czy wielostronicowa? | StacksGPT",
      title: "Strona one-page czy wielostronicowa: czego potrzebuje mała firma?",
      metaDescription: "Strona one-page czy wielostronicowa? Sprawdź, kiedy jedna strona wystarczy lokalnej firmie, kiedy warto dodać podstrony i jak podjąć decyzję.",
      deck: "Nie zawsze trzeba od razu budować rozbudowany serwis. Zobacz, kiedy jedna strona wystarczy, a kiedy przydają się osobne podstrony.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "ONE-PAGE",
        leftTitle: "Szybka i czytelna",
        leftSub: "Przegląd · Usługi · Godziny · Kontakt",
        rightLabel: "WIELOSTRONICOWA",
        rightTitle: "Miejsce na rozwój",
        rightSub: "Start · Usługi · O nas · Kontakt",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Nie ma jednego układu dobrego dla każdej firmy. Strona one-page to często najszybszy sposób, aby pokazać godziny, usługi i kontakt bez pustych zakładek. Wiele podstron lepiej sprawdza się wtedy, gdy oferujesz różne usługi wymagające osobnego opisu i własnego adresu URL.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "W czym sprawdza się strona one-page",
          blocks: [
            { type: "p", text: "Wszystko znajduje się na jednej przewijanej stronie: oferta, zdjęcia, opinie, godziny i kontakt. Na telefonie wygodnie się ją przegląda i łatwo aktualizuje w jednym miejscu." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "Kiedy jedna strona przestaje wystarczać",
          blocks: [
            { type: "p", text: "Jeden adres URL oznacza tylko jeden tytuł i jeden opis. Przy bardzo różnych usługach strona robi się długa i trudniej dopasować ją do konkretnych zapytań w wyszukiwarce." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "Co daje strona wielostronicowa",
          blocks: [
            { type: "p", text: "Podział na Start, Usługi, O nas i Kontakt daje każdemu tematowi własną przestrzeń." },
            {
              type: "source",
              before: "",
              links: [
                { label: "Przewodnik Google dla początkujących o SEO", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=pl" },
                { label: "przegląd map witryn Google", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=pl" },
              ],
              between: " zaleca logiczną strukturę witryny, a ",
              after: " opisuje, jak linki wewnętrzne i mapa strony pomagają odnaleźć wszystkie podstrony.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "Jak podjąć decyzję dla swojej firmy",
          blocks: [
            { type: "p", text: "Zacznij od tego, czego klienci naprawdę potrzebują dzisiaj:" },
            {
              type: "ol",
              items: [
                { lead: "Oferujesz jedną główną usługę lub krótką listę?", text: "Jedna dobra strona zwykle wystarczy na start." },
                { lead: "Prowadzisz kilka osobnych rodzajów usług?", text: "Podstrony pomogą je przejrzyście opisać." },
                { lead: "Masz czas na utrzymywanie wielu stron?", text: "Lepiej mieć jedną kompletną stronę niż pięć pustych." },
                { lead: "Klienci trafiają głównie z Map Google lub poleceń?", text: "Przejrzysta strona główna często załatwia sprawę." },
                { lead: "Możesz rozbudować serwis później?", text: "Zacznij od minimum i dodaj kolejne strony, gdy pojawi się potrzeba." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "Zacznij prosto i rozwijaj stronę później",
          blocks: [
            { type: "p", text: "Przejrzysta strona główna uruchomiona w tym tygodniu pomoże klientom bardziej niż wielki projekt, który stoi niedokończony miesiącami." },
            { type: "p", text: "W StacksGPT uruchomisz darmowy podgląd z wizytówki Google, a w razie potrzeby rozbudujesz stronę o dodatkowe podstrony później." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "strona one-page, strona wielostronicowa, strona firmowa",
    },
    ar: {
      seoTitle: "موقع من صفحة واحدة أم عدة صفحات؟ | StacksGPT",
      title: "موقع من صفحة واحدة أم عدة صفحات: ماذا يحتاج مشروعك الصغير؟",
      metaDescription: "موقع من صفحة واحدة أم عدة صفحات؟ اكتشف متى تكفي صفحة واحدة للعمل المحلي، ومتى تفيدك الصفحات المنفصلة، وكيف تختار البنية المناسبة لمشروعك.",
      deck: "لا يحتاج كل عمل صغير إلى موقع متعدد الصفحات منذ اليوم الأول. إليك متى تكفي صفحة واحدة ومتى تساعدك الصفحات المنفصلة.",
      readTime: "5 دقائق قراءة",
      category: "مواقع الأعمال المحلية",
      art: {
        leftLabel: "صفحة واحدة",
        leftTitle: "سريع وواضح",
        leftSub: "لمحة · الخدمات · الساعات · التواصل",
        rightLabel: "عدة صفحات",
        rightTitle: "مساحة للتوسع",
        rightSub: "الرئيسية · الخدمات · من نحن · تواصل",
      },
      shortAnswerLabel: "إجابة مختصرة:",
      shortAnswer: "لا يوجد شكل واحد يناسب الجميع. غالباً ما يكون الموقع ذو الصفحة الواحدة أسرع طريقة لنشر ساعات العمل والخدمات ووسائل التواصل دون صفحات فارغة. أما الموقع متعدد الصفحات فيصبح أكثر فائدة عندما تقدم خدمات متنوعة يحتاج كل منها إلى شرح وعنوان مستقل.",
      sections: [
        {
          id: "one-page-strengths",
          heading: "مميزات الموقع ذي الصفحة الواحدة",
          blocks: [
            { type: "p", text: "يجمع كل ما يحتاجه الزائر في صفحة واحدة قابلة للتمرير: الخدمات، الصور، التقييمات، ساعات العمل ووسائل التواصل. على الهاتف يكون التمرير سهلاً وتحديث البيانات سريعاً في مكان واحد." },
          ],
        },
        {
          id: "one-page-limits",
          heading: "متى لا تكفي الصفحة الواحدة",
          blocks: [
            { type: "p", text: "بوجود رابط واحد فقط، لا يتوفر سوى عنوان ووصف واحد لمحركات البحث. وإذا كنت تقدم خدمات مختلفة تماماً، تصبح الصفحة طويلة ويصعب توجيه الباحثين إلى خدمة محددة." },
          ],
        },
        {
          id: "multi-page-adds",
          heading: "ما الذي يضيفه الموقع متعدد الصفحات",
          blocks: [
            { type: "p", text: "تقسيم الموقع إلى الرئيسية والخدمات ومن نحن وتواصل معنا يمنح كل موضوع مساحته." },
            {
              type: "source",
              before: "يوصي ",
              links: [
                { label: "دليل Google التمهيدي لتحسين محركات البحث", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide?hl=ar" },
                { label: "نظرة Google العامة على خرائط المواقع", href: "https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview?hl=ar" },
              ],
              between: " بتنظيم المحتوى بوضوح، وتوضح ",
              after: " أن الروابط الداخلية الواضحة وخريطة الموقع تساعدان في اكتشاف جميع الصفحات.",
            },
          ],
        },
        {
          id: "how-to-decide",
          heading: "كيف تختار لمشروعك",
          blocks: [
            { type: "p", text: "ابدأ بما يحتاجه عملاؤك اليوم فعلياً:" },
            {
              type: "ol",
              items: [
                { lead: "هل تقدم خدمة مركزة أو قائمة قصيرة؟", text: "غالباً ما تكفي صفحة واحدة مرتبة للبداية." },
                { lead: "هل لديك عدة خدمات مستقلة تحتاج شرحاً مفصلاً؟", text: "الصفحات المنفصلة تجعل كل خدمة أوضح." },
                { lead: "هل لديك وقت لتحديث عدة صفحات؟", text: "صفحة واحدة مكتملة أفضل من خمس صفحات ناقصة." },
                { lead: "هل يصل معظم العملاء عبر خرائط Google أو التوصيات؟", text: "صفحة رئيسية واضحة تؤدي الغرض جيداً." },
                { lead: "هل يمكنك التوسع لاحقاً؟", text: "ابدأ ببساطة وأضف صفحات جديدة عند الحاجة الفعلية." },
              ],
            },
          ],
        },
        {
          id: "start",
          heading: "ابدأ بوضوح وتوسع لاحقاً",
          blocks: [
            { type: "p", text: "صفحة رئيسية مفيدة تنشرها هذا الأسبوع أفضل للعملاء من موقع كبير يبقى غير مكتمل لأشهر." },
            { type: "p", text: "مع StacksGPT، يمكنك البدء بمعاينة مجانية لصفحة رئيسية من ملفك التجاري على Google، ثم التوسع بصفحات إضافية لاحقاً إذا احتاج عملك ذلك." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "موقع صفحة واحدة، موقع متعدد الصفحات، موقع شركة صغيرة",
    },
  },

  "turn-google-business-profile-into-website": {
    en: {
      seoTitle: "Turn a Google Business Profile Into a Website | StacksGPT",
      title: "How to Turn Your Google Business Profile Into a Website",
      metaDescription: "Google retired free business.site pages. Learn how to turn your Google Business Profile or Maps link into a standalone website and update your listing.",
      deck: "Google turned off free .business.site pages in 2024. Here is how to use your existing Google Maps listing to launch a standalone website.",
      readTime: "5 min read",
      category: "Small business websites",
      art: {
        leftLabel: "GOOGLE MAPS LISTING",
        leftTitle: "Details you already have",
        leftSub: "Hours · Photos · Reviews · Address",
        rightLabel: "STANDALONE WEBSITE",
        rightTitle: "A page you control",
        rightSub: "Services · Edits · Custom domain",
      },
      shortAnswerLabel: "Short answer:",
      shortAnswer: "Google no longer offers its built-in .business.site website builder, so you cannot generate a website directly inside your Google Business Profile dashboard anymore. You can still turn your existing Google Maps listing into a standalone website—either by copying your details into a general builder like Google Sites, Wix, or Squarespace, or by importing your Google Maps link into a listing-to-website tool and reviewing the draft before publishing.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "What happened to Google’s built-in websites",
          blocks: [
            {
              type: "source",
              before: "Until 2024, Google let small businesses generate a simple page ending in .business.site or .negocio.site directly from their Business Profile. Google ",
              links: [{ label: "turned off those websites in March 2024", href: "https://support.google.com/business/answer/14368911?hl=en" }],
              after: " and ended their temporary redirects in June 2024.",
            },
            { type: "p", text: "Your Google Business Profile itself still works normally on Search and Maps. However, any old .business.site link left on business cards, social profiles, or directories now returns an error page until you replace it with a standalone website." },
          ],
        },
        {
          id: "two-ways",
          heading: "Two ways to turn your listing into a website",
          blocks: [
            { type: "p", text: "Because your hours, phone number, address or service area, category, photos, and customer reviews are already on Google, you do not have to start from zero:" },
            {
              type: "ul",
              items: [
                "Option 1 — Rebuild manually in a general website builder: Platforms like Google Sites, Wix, Squarespace, or WordPress give you full control over custom layouts, blogs, or online stores. The trade-off is time: you have to copy your details over, arrange the layout on mobile, and format every section yourself.",
                "Option 2 — Import your Google Maps link into a listing-to-website tool: Specialized tools (such as StacksGPT) read your public Google Maps listing to assemble a starter website with your existing details. You still need to review every sentence, verify your services, and edit anything inaccurate before publishing.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Step-by-step: from Google Maps link to live website",
          blocks: [
            { type: "p", text: "Whichever tool you choose, the workflow takes four clear steps:" },
            {
              type: "ol",
              items: [
                { lead: "Copy your Google Maps link:", text: "Open your business on Google Maps, select Share, and copy the link." },
                { lead: "Build your draft and check every fact:", text: "Confirm your business category, opening hours, phone number, and service area. Do not publish unverified claims, prices, or qualifications." },
                { lead: "Preview on phone and desktop:", text: "Make sure buttons to call, get directions, or send an enquiry are easy to tap on a small screen." },
                { lead: "Update your Google Business Profile link:", text: "Once your site is live, add the new URL under Edit profile > Contact > Website." },
              ],
            },
            {
              type: "source",
              before: "Official guides: ",
              links: [
                { label: "add or claim your Business Profile", href: "https://support.google.com/business/answer/2911778?hl=en" },
                { label: "edit your Business Profile", href: "https://support.google.com/business/answer/3039617?hl=en" },
              ],
              between: " and ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "What a new website can—and cannot—do",
          blocks: [
            { type: "p", text: "Turning your listing into a standalone website gives customers a place you control to read about your services, check hours, and contact you—and replaces any dead business.site link. It does not guarantee higher rankings in Google Search or Google Maps, nor an automatic increase in calls. Local visibility depends on many factors over time, including accuracy, relevance, distance, and customer reviews." },
          ],
        },
        {
          id: "start",
          heading: "Try it with your own Google Maps listing",
          blocks: [
            { type: "p", text: "If you want to see how your existing Google listing translates into a standalone page without building from a blank template, StacksGPT lets you paste your Google Maps link (or search your business name and city), review a free homepage preview, ask for edits in plain words, and publish on a stacksgpt.com address or your own domain only when you are ready." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Topics:",
      topics: "Google Business Profile, business.site alternative, local business website",
    },
    de: {
      seoTitle: "Google Unternehmensprofil in Website umwandeln | StacksGPT",
      title: "So verwandeln Sie Ihr Google Unternehmensprofil in eine Website",
      metaDescription: "Google hat kostenlose business.site-Seiten abgeschaltet. So machen Sie aus Ihrem Google Unternehmensprofil eine eigene Website und verknüpfen sie.",
      deck: "Die kostenlosen .business.site-Seiten von Google wurden eingestellt. So erstellen Sie aus Ihrem bestehenden Google-Maps-Eintrag eine eigenständige Website.",
      readTime: "5 Min. Lesezeit",
      category: "Websites für lokale Unternehmen",
      art: {
        leftLabel: "GOOGLE-MAPS-EINTRAG",
        leftTitle: "Vorhandene Angaben",
        leftSub: "Zeiten · Fotos · Bewertungen · Adresse",
        rightLabel: "EIGENE WEBSITE",
        rightTitle: "Eine Seite für Sie",
        rightSub: "Leistungen · Texte · Eigene Domain",
      },
      shortAnswerLabel: "Kurzantwort:",
      shortAnswer: "Google bietet keinen integrierten Website-Baukasten für .business.site mehr an. Sie können Ihren Google-Maps-Eintrag aber weiterhin als Ausgangspunkt nutzen – entweder manuell in einem Baukasten wie Google Sites, Wix oder Squarespace oder über ein Tool, das Ihren Maps-Link direkt in einen überprüfbaren Website-Entwurf umwandelt.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Was mit Googles kostenlosen Websites passiert ist",
          blocks: [
            {
              type: "source",
              before: "Bis 2024 konnten lokale Betriebe direkt im Unternehmensprofil eine einfache .business.site-Seite erstellen. Google hat diese ",
              links: [{ label: "Websites im März 2024 abgeschaltet", href: "https://support.google.com/business/answer/14368911?hl=de" }],
              after: " und die Weiterleitungen im Juni 2024 beendet.",
            },
            { type: "p", text: "Ihr eigentlicher Google-Eintrag in Suche und Maps bleibt aktiv. Alte .business.site-Links auf Visitenkarten oder Profilen führen jedoch ins Leere, bis Sie eine neue Website verlinken." },
          ],
        },
        {
          id: "two-ways",
          heading: "Zwei Wege vom Eintrag zur eigenen Website",
          blocks: [
            { type: "p", text: "Weil Öffnungszeiten, Telefon, Adresse, Kategorie, Fotos und Bewertungen schon bei Google liegen, starten Sie nicht bei null:" },
            {
              type: "ul",
              items: [
                "Weg 1 — Manuell in einem allgemeinen Baukasten: Systeme wie Google Sites, Wix, Squarespace oder WordPress bieten große Freiheit für Blogs oder Shops, kosten aber mehr Zeit bei Übertragung und mobiler Gestaltung.",
                "Weg 2 — Google-Maps-Link importieren: Spezialisierte Tools (wie StacksGPT) lesen Ihren öffentlichen Eintrag aus und erstellen einen ersten Entwurf mit Zeiten, Fotos, Bewertungen und Kontakt. Prüfen Sie dabei stets alle Texte, bevor Sie live gehen.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Schritt für Schritt zur fertigen Website",
          blocks: [
            { type: "p", text: "Unabhängig vom gewählten Tool umfasst der Ablauf vier klare Schritte:" },
            {
              type: "ol",
              items: [
                { lead: "Google-Maps-Link kopieren:", text: "Öffnen Sie Ihren Betrieb in Google Maps, wählen Sie Teilen und kopieren Sie den Link." },
                { lead: "Entwurf prüfen:", text: "Kontrollieren Sie Kategorie, Öffnungszeiten, Telefonnummer und Einsatzgebiet." },
                { lead: "Mobil und am Desktop testen:", text: "Prüfen Sie, ob Anruf-, Routen- und Anfrage-Buttons gut erreichbar sind." },
                { lead: "Website-Link bei Google aktualisieren:", text: "Tragen Sie die neue URL unter Profil bearbeiten > Kontakt > Website ein." },
              ],
            },
            {
              type: "source",
              before: "Offizielle Anleitungen: ",
              links: [
                { label: "Unternehmensprofil hinzufügen oder beanspruchen", href: "https://support.google.com/business/answer/2911778?hl=de" },
                { label: "Unternehmensprofil bearbeiten", href: "https://support.google.com/business/answer/3039617?hl=de" },
              ],
              between: " und ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Was eine neue Website leisten kann – und was nicht",
          blocks: [
            { type: "p", text: "Eine eigene Website gibt Kunden einen verlässlichen Ort für Ihre Leistungen und ersetzt tote business.site-Links. Sie garantiert jedoch keine höheren Platzierungen in Google Suche oder Maps." },
          ],
        },
        {
          id: "start",
          heading: "Mit Ihrem eigenen Google-Maps-Eintrag testen",
          blocks: [
            { type: "p", text: "Mit StacksGPT fügen Sie Ihren Google-Maps-Link ein, prüfen eine kostenlose Startseiten-Vorschau, passen Texte in eigenen Worten an und veröffentlichen erst, wenn alles stimmt – unter einer stacksgpt.com-Adresse oder Ihrer eigenen Domain." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Themen:",
      topics: "Google Unternehmensprofil, business.site Alternative, Firmenwebsite",
    },
    fr: {
      seoTitle: "Transformer une fiche Google en site web | StacksGPT",
      title: "Comment transformer votre fiche d’établissement Google en site web",
      metaDescription: "Google a arrêté les sites gratuits business.site. Découvrez comment transformer votre fiche Google Maps en vrai site web et mettre à jour le lien.",
      deck: "Google a fermé les sites gratuits .business.site. Voici comment repartir de votre fiche Google Maps pour mettre en ligne un vrai site web.",
      readTime: "5 min de lecture",
      category: "Sites web pour entreprises locales",
      art: {
        leftLabel: "FICHE GOOGLE MAPS",
        leftTitle: "Infos déjà prêtes",
        leftSub: "Horaires · Photos · Avis · Adresse",
        rightLabel: "SITE INDÉPENDANT",
        rightTitle: "Une page à vous",
        rightSub: "Services · Textes · Domaine propre",
      },
      shortAnswerLabel: "En bref :",
      shortAnswer: "Google ne propose plus de créateur de site intégré .business.site. Vous pouvez néanmoins transformer votre fiche Google Maps en site autonome — soit en recopiant vos informations dans Google Sites, Wix ou Squarespace, soit en important votre lien Maps dans un outil dédié pour relire un premier aperçu avant publication.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Ce qu’il est advenu des sites gratuits de Google",
          blocks: [
            {
              type: "source",
              before: "Google a ",
              links: [{ label: "désactivé les sites créés depuis les fiches d’établissement en mars 2024", href: "https://support.google.com/business/answer/14368911?hl=fr" }],
              after: ", puis arrêté les redirections en juin 2024. Votre fiche Google Maps reste active, mais les anciens liens .business.site affichent une erreur.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Deux façons de créer votre site depuis votre fiche",
          blocks: [
            { type: "p", text: "Vous disposez déjà de vos horaires, coordonnées, photos et avis sur Google :" },
            {
              type: "ul",
              items: [
                "Option 1 — Reconstruire manuellement : Google Sites, Wix, Squarespace ou WordPress offrent une grande souplesse pour des blogs ou boutiques, mais demandent plus de temps de mise en page.",
                "Option 2 — Importer votre lien Google Maps : Des outils spécialisés (comme StacksGPT) récupèrent vos informations publiques pour générer un premier brouillon que vous relisez et corrigez avant publication.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Les quatre étapes simples",
          blocks: [
            { type: "p", text: "Voici l’ordre recommandé :" },
            {
              type: "ol",
              items: [
                { lead: "Copiez le lien Google Maps :", text: "Ouvrez votre fiche et utilisez le bouton Partager." },
                { lead: "Vérifiez chaque détail :", text: "Relisez horaires, téléphone, services et zone desservie." },
                { lead: "Testez mobile et ordinateur :", text: "Assurez-vous que les boutons de contact sont faciles à utiliser." },
                { lead: "Mettez à jour votre fiche Google :", text: "Ajoutez la nouvelle URL sous Éditer la fiche > Contact > Site Web." },
              ],
            },
            {
              type: "source",
              before: "Guides officiels : ",
              links: [
                { label: "ajouter ou revendiquer votre fiche", href: "https://support.google.com/business/answer/2911778?hl=fr" },
                { label: "éditer votre fiche", href: "https://support.google.com/business/answer/3039617?hl=fr" },
              ],
              between: " et ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Ce qu’un site peut faire — et ne peut pas garantir",
          blocks: [
            { type: "p", text: "Un site vous donne un espace maîtrisé pour présenter vos services et remplacer un lien business.site cassé, sans garantir pour autant de meilleurs classements Google." },
          ],
        },
        {
          id: "start",
          heading: "Essayez avec votre fiche Google Maps",
          blocks: [
            { type: "p", text: "Avec StacksGPT, collez votre lien Google Maps, relisez un aperçu gratuit de votre page d’accueil, demandez vos modifications en français et publiez quand vous êtes prêt sur stacksgpt.com ou votre propre domaine." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Sujets :",
      topics: "fiche Google, alternative business.site, site web d’entreprise",
    },
    es: {
      seoTitle: "Convertir una ficha de Google en web | StacksGPT",
      title: "Cómo convertir su Perfil de Empresa de Google en un sitio web",
      metaDescription: "Google cerró las páginas gratuitas business.site. Aprenda a convertir su Perfil de Empresa de Google en una web propia y actualizar el enlace.",
      deck: "Google desactivó las páginas gratuitas .business.site. Así puede aprovechar su ficha de Google Maps para lanzar una web independiente.",
      readTime: "5 min de lectura",
      category: "Sitios web para negocios locales",
      art: {
        leftLabel: "FICHA GOOGLE MAPS",
        leftTitle: "Datos ya listos",
        leftSub: "Horario · Fotos · Reseñas · Dirección",
        rightLabel: "WEB INDEPENDIENTE",
        rightTitle: "Una página propia",
        rightSub: "Servicios · Textos · Dominio propio",
      },
      shortAnswerLabel: "En resumen:",
      shortAnswer: "Google ya no ofrece el creador integrado .business.site. Aun así, puede convertir su ficha de Google Maps en una web propia —copiando sus datos en Google Sites, Wix o Squarespace, o importando el enlace de Maps en una herramienta especializada para revisar el borrador antes de publicar.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Qué ocurrió con los sitios gratuitos de Google",
          blocks: [
            {
              type: "source",
              before: "Google ",
              links: [{ label: "desactivó los sitios creados desde Perfiles de Empresa en marzo de 2024", href: "https://support.google.com/business/answer/14368911?hl=es" }],
              after: " y detuvo sus redirecciones en junio de 2024. Su ficha sigue activa en Búsqueda y Maps, pero cualquier enlace .business.site antiguo ya no funciona.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Dos opciones para pasar de su ficha a una web",
          blocks: [
            { type: "p", text: "Sus horarios, teléfono, fotos y reseñas ya están en Google:" },
            {
              type: "ul",
              items: [
                "Opción 1 — Crear desde cero en un constructor general: Google Sites, Wix, Squarespace o WordPress ofrecen gran flexibilidad, aunque requieren más tiempo de diseño y adaptación móvil.",
                "Opción 2 — Importar su enlace de Google Maps: Herramientas especializadas (como StacksGPT) leen su ficha pública para preparar un borrador inicial que usted revisa y edita antes de publicar.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Cuatro pasos desde su enlace hasta publicar",
          blocks: [
            { type: "p", text: "El proceso sigue cuatro pasos claros:" },
            {
              type: "ol",
              items: [
                { lead: "Copie el enlace de Google Maps:", text: "Abra su ficha y pulse Compartir." },
                { lead: "Revise todos los datos:", text: "Confirme horario, teléfono, servicios y zona." },
                { lead: "Compruebe móvil y ordenador:", text: "Asegúrese de que los botones de contacto funcionan bien." },
                { lead: "Actualice su enlace en Google:", text: "Añada la nueva URL en Editar perfil > Contacto > Sitio web." },
              ],
            },
            {
              type: "source",
              before: "Guías oficiales: ",
              links: [
                { label: "añadir o reclamar su perfil", href: "https://support.google.com/business/answer/2911778?hl=es" },
                { label: "editar su perfil", href: "https://support.google.com/business/answer/3039617?hl=es" },
              ],
              between: " y ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Qué puede esperar de su nueva web",
          blocks: [
            { type: "p", text: "Le ofrece un espacio propio para explicar sus servicios y sustituir enlaces business.site rotos, pero no garantiza subir automáticamente de posición en Google." },
          ],
        },
        {
          id: "start",
          heading: "Pruébelo con su ficha de Google Maps",
          blocks: [
            { type: "p", text: "Con StacksGPT, pegue su enlace de Google Maps, revise una vista previa gratuita, pida cambios en sus propias palabras y publique en stacksgpt.com o en su propio dominio cuando esté listo." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Temas:",
      topics: "Perfil de Empresa de Google, alternativa business.site, web local",
    },
    it: {
      seoTitle: "Trasformare una scheda Google in sito | StacksGPT",
      title: "Come trasformare il Profilo dell’attività su Google in un sito web",
      metaDescription: "Google ha dismesso i siti gratuiti business.site. Scopra come trasformare la Sua scheda Google Maps in un sito autonomo e aggiornare il link.",
      deck: "Google ha disattivato le pagine gratuite .business.site. Ecco come partire dalla Sua scheda Google Maps per pubblicare un sito autonomo.",
      readTime: "5 min di lettura",
      category: "Siti web per attività locali",
      art: {
        leftLabel: "SCHEDA GOOGLE MAPS",
        leftTitle: "Dati già pronti",
        leftSub: "Orari · Foto · Recensioni · Indirizzo",
        rightLabel: "SITO AUTONOMO",
        rightTitle: "Una pagina Sua",
        rightSub: "Servizi · Testi · Dominio proprio",
      },
      shortAnswerLabel: "In breve:",
      shortAnswer: "Google non offre più i siti integrati .business.site. Può comunque trasformare la Sua scheda Google Maps in un sito web: manualmente in Google Sites, Wix o Squarespace, oppure importando il link di Maps in uno strumento dedicato e verificando la bozza prima della pubblicazione.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Cosa è successo ai siti gratuiti di Google",
          blocks: [
            {
              type: "source",
              before: "Google ha ",
              links: [{ label: "spento i siti creati dai Profili dell’attività a marzo 2024", href: "https://support.google.com/business/answer/14368911?hl=it" }],
              after: " e chiuso i reindirizzamenti a giugno 2024. La scheda Maps resta attiva, ma i vecchi link .business.site non funzionano più.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Due modi per creare il sito dalla scheda",
          blocks: [
            { type: "p", text: "Orari, recapiti, foto e recensioni sono già presenti su Google:" },
            {
              type: "ul",
              items: [
                "Opzione 1 — Ricostruire manualmente: Google Sites, Wix, Squarespace o WordPress offrono massima libertà ma richiedono più tempo.",
                "Opzione 2 — Importare il link di Google Maps: Strumenti dedicati (come StacksGPT) usano la scheda pubblica per generare una prima bozza da rivedere prima di pubblicare.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Quattro passaggi semplici",
          blocks: [
            { type: "p", text: "I passaggi essenziali sono quattro:" },
            {
              type: "ol",
              items: [
                { lead: "Copi il link di Google Maps:", text: "Usi il pulsante Condividi della Sua scheda." },
                { lead: "Controlli tutti i dati:", text: "Verifichi orari, telefono, servizi e zona." },
                { lead: "Verifichi su telefono e computer:", text: "Controlli pulsanti e leggibilità." },
                { lead: "Aggiorni l’indirizzo sul profilo Google:", text: "Inserisca la nuova URL in Modifica profilo > Contatti > Sito web." },
              ],
            },
            {
              type: "source",
              before: "Guide ufficiali: ",
              links: [
                { label: "aggiungere o rivendicare il profilo", href: "https://support.google.com/business/answer/2911778?hl=it" },
                { label: "modificare il profilo", href: "https://support.google.com/business/answer/3039617?hl=it" },
              ],
              between: " e ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Cosa fa — e cosa non garantisce — il nuovo sito",
          blocks: [
            { type: "p", text: "Le offre uno spazio controllato per spiegare i servizi e sostituire un link business.site interrotto, senza garantire automaticamente posizioni più alte su Google." },
          ],
        },
        {
          id: "start",
          heading: "Provi con la Sua scheda Google Maps",
          blocks: [
            { type: "p", text: "Con StacksGPT, incolli il link di Google Maps, esamini un’anteprima gratuita, chieda modifiche con parole Sue e pubblichi su stacksgpt.com o sul Suo dominio solo quando è pronto." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Argomenti:",
      topics: "Profilo Google, alternativa business.site, sito web aziendale",
    },
    nl: {
      seoTitle: "Google Bedrijfsprofiel omzetten in website | StacksGPT",
      title: "Zo zet u uw Google Bedrijfsprofiel om in een eigen website",
      metaDescription: "Google stopte met gratis business.site-pagina’s. Lees hoe u uw Google Bedrijfsprofiel of Maps-link omzet in een eigen website en de link bijwerkt.",
      deck: "Google is gestopt met gratis .business.site-pagina’s. Zo gebruikt u uw Google Maps-vermelding om snel een zelfstandige website te maken.",
      readTime: "5 min leestijd",
      category: "Websites voor lokale bedrijven",
      art: {
        leftLabel: "GOOGLE MAPS-VERMELDING",
        leftTitle: "Gegevens al klaar",
        leftSub: "Tijden · Foto’s · Reviews · Adres",
        rightLabel: "EIGEN WEBSITE",
        rightTitle: "Een pagina van u",
        rightSub: "Diensten · Tekst · Eigen domein",
      },
      shortAnswerLabel: "Kort antwoord:",
      shortAnswer: "Google biedt geen ingebouwde .business.site-builder meer aan. U kunt uw vermelding wel omzetten naar een eigen website — handmatig in Google Sites, Wix of Squarespace, of door uw Maps-link te importeren in een gespecialiseerde tool en het ontwerp voor publicatie na te lopen.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Wat er met de gratis websites van Google gebeurde",
          blocks: [
            {
              type: "source",
              before: "Google heeft ",
              links: [{ label: "websites vanuit Bedrijfsprofielen in maart 2024 uitgezet", href: "https://support.google.com/business/answer/14368911?hl=nl" }],
              after: " en de doorverwijzingen in juni 2024 gestopt. Uw Google-vermelding werkt nog, maar oude .business.site-links geven een foutmelding.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Twee manieren om over te stappen",
          blocks: [
            { type: "p", text: "Uw tijden, telefoonnummer, foto’s en reviews staan al op Google:" },
            {
              type: "ul",
              items: [
                "Optie 1 — Handmatig bouwen: Google Sites, Wix, Squarespace of WordPress geven veel vrijheid maar kosten meer tijd.",
                "Optie 2 — Google Maps-link importeren: Gespecialiseerde tools (zoals StacksGPT) lezen uw openbare vermelding uit voor een eerste opzet die u zelf controleert en aanpast.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Vier stappen van link naar live website",
          blocks: [
            { type: "p", text: "Volg deze vier stappen:" },
            {
              type: "ol",
              items: [
                { lead: "Kopieer uw Google Maps-link:", text: "Gebruik Delen bij uw vermelding." },
                { lead: "Controleer alle gegevens:", text: "Loop tijden, telefoon en diensten na." },
                { lead: "Test op mobiel en desktop:", text: "Controleer of knoppen makkelijk werken." },
                { lead: "Werk uw website-link bij in Google:", text: "Vul het nieuwe adres in bij Profiel bewerken > Contact > Website." },
              ],
            },
            {
              type: "source",
              before: "Officiële gidsen: ",
              links: [
                { label: "profiel toevoegen of claimen", href: "https://support.google.com/business/answer/2911778?hl=nl" },
                { label: "profiel bewerken", href: "https://support.google.com/business/answer/3039617?hl=nl" },
              ],
              between: " en ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Realistische verwachtingen",
          blocks: [
            { type: "p", text: "Een eigen website vervangt dode business.site-links en geeft klanten overzicht, maar garandeert geen hogere posities in Google." },
          ],
        },
        {
          id: "start",
          heading: "Probeer het met uw eigen Google Maps-vermelding",
          blocks: [
            { type: "p", text: "Met StacksGPT plakt u uw Google Maps-link, bekijkt u gratis een homepage-voorbeeld, vraagt u in gewone taal om aanpassingen en publiceert u pas wanneer u tevreden bent op stacksgpt.com of uw eigen domein." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Onderwerpen:",
      topics: "Google Bedrijfsprofiel, business.site alternatief, zakelijke website",
    },
    pt: {
      seoTitle: "Transformar ficha Google num site | StacksGPT",
      title: "Como transformar o seu Perfil da Empresa no Google num site",
      metaDescription: "A Google encerrou os sites gratuitos business.site. Veja como transformar o seu Perfil da Empresa no Google num site próprio e atualizar o link.",
      deck: "A Google desativou as páginas gratuitas .business.site. Veja como aproveitar a sua ficha do Google Maps para lançar um site independente.",
      readTime: "5 min de leitura",
      category: "Sites para negócios locais",
      art: {
        leftLabel: "FICHA GOOGLE MAPS",
        leftTitle: "Dados já prontos",
        leftSub: "Horário · Fotos · Avaliações · Morada",
        rightLabel: "SITE PRÓPRIO",
        rightTitle: "Uma página sua",
        rightSub: "Serviços · Edições · Domínio próprio",
      },
      shortAnswerLabel: "Resposta curta:",
      shortAnswer: "A Google já não disponibiliza o criador integrado .business.site. Ainda assim, pode transformar a sua ficha do Google Maps num site próprio — copiando os dados para o Google Sites, Wix ou Squarespace, ou importando o link do Maps para rever um rascunho antes de publicar.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "O que aconteceu aos sites gratuitos da Google",
          blocks: [
            {
              type: "source",
              before: "A Google ",
              links: [{ label: "desativou os sites criados a partir de Perfis da Empresa em março de 2024", href: "https://support.google.com/business/answer/14368911?hl=pt-PT" }],
              after: " e terminou os redirecionamentos em junho de 2024. A ficha continua ativa, mas links .business.site antigos deixaram de funcionar.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Duas formas de passar da ficha para um site",
          blocks: [
            { type: "p", text: "Horários, telefone, fotos e avaliações já estão na Google:" },
            {
              type: "ul",
              items: [
                "Opção 1 — Construir manualmente: Google Sites, Wix, Squarespace ou WordPress oferecem flexibilidade, mas exigem mais tempo.",
                "Opção 2 — Importar o link do Google Maps: Ferramentas dedicadas (como o StacksGPT) criam um rascunho inicial a partir da ficha pública para rever e editar antes de publicar.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Quatro passos simples",
          blocks: [
            { type: "p", text: "Siga esta ordem:" },
            {
              type: "ol",
              items: [
                { lead: "Copie o link do Google Maps:", text: "Use o botão Partilhar da ficha." },
                { lead: "Confirme todos os detalhes:", text: "Reveja horário, telefone e serviços." },
                { lead: "Teste no telemóvel e no computador:", text: "Garanta que os botões funcionam bem." },
                { lead: "Atualize o link no Google:", text: "Adicione o novo endereço em Editar perfil > Contacto > Website." },
              ],
            },
            {
              type: "source",
              before: "Guias oficiais: ",
              links: [
                { label: "adicionar ou reivindicar o perfil", href: "https://support.google.com/business/answer/2911778?hl=pt-PT" },
                { label: "editar o perfil", href: "https://support.google.com/business/answer/3039617?hl=pt-PT" },
              ],
              between: " e ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "O que esperar do novo site",
          blocks: [
            { type: "p", text: "Substitui links business.site quebrados e dá-lhe um espaço próprio para apresentar serviços, sem garantir automaticamente melhores posições no Google." },
          ],
        },
        {
          id: "start",
          heading: "Experimente com o seu link do Google Maps",
          blocks: [
            { type: "p", text: "Com o StacksGPT, cola o link do Google Maps, revê uma pré-visualização gratuita, pede alterações por palavras suas e publica em stacksgpt.com ou no seu domínio apenas quando estiver pronto." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tópicos:",
      topics: "Perfil Google, alternativa business.site, site empresarial",
    },
    pl: {
      seoTitle: "Zamień wizytówkę Google w stronę WWW | StacksGPT",
      title: "Jak zamienić Profil Firmy w Google w stronę internetową",
      metaDescription: "Google wyłączyło darmowe strony business.site. Sprawdź, jak zamienić Profil Firmy w Google w samodzielną stronę WWW i zaktualizować link w wizytówce.",
      deck: "Google wyłączyło darmowe strony .business.site. Zobacz, jak wykorzystać wizytówkę w Mapach Google do uruchomienia własnej strony WWW.",
      readTime: "5 min czytania",
      category: "Strony dla lokalnych firm",
      art: {
        leftLabel: "WIZYTÓWKA GOOGLE",
        leftTitle: "Gotowe dane",
        leftSub: "Godziny · Zdjęcia · Opinie · Adres",
        rightLabel: "WŁASNA STRONA",
        rightTitle: "Pod Twoją kontrolą",
        rightSub: "Usługi · Edycja · Własna domena",
      },
      shortAnswerLabel: "Krótka odpowiedź:",
      shortAnswer: "Google nie oferuje już wbudowanego kreatora .business.site. Nadal możesz jednak zamienić wizytówkę Google w samodzielną stronę — ręcznie w Google Sites, Wix lub Squarespace albo importując link z Map Google do narzędzia, które przygotuje szkic do sprawdzenia przed publikacją.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "Co stało się z darmowymi stronami Google",
          blocks: [
            {
              type: "source",
              before: "Google ",
              links: [{ label: "wyłączyło strony tworzone z Profili Firmy w marcu 2024 roku", href: "https://support.google.com/business/answer/14368911?hl=pl" }],
              after: " i zakończyło przekierowania w czerwcu 2024 roku. Sama wizytówka działa nadal, ale stare linki .business.site zwracają błąd.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "Dwie drogi od wizytówki do własnej strony",
          blocks: [
            { type: "p", text: "Godziny otwarcia, numer telefonu, zdjęcia i opinie masz już w Google:" },
            {
              type: "ul",
              items: [
                "Opcja 1 — Budowa ręczna: Google Sites, Wix, Squarespace lub WordPress dają dużą swobodę, lecz wymagają więcej czasu na układ i treści.",
                "Opcja 2 — Import linku z Map Google: Dedykowane narzędzia (takie jak StacksGPT) tworzą pierwszy szkic na podstawie publicznej wizytówki, który następnie sprawdzasz i poprawiasz.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "Cztery proste kroki",
          blocks: [
            { type: "p", text: "Cały proces sprowadza się do czterech kroków:" },
            {
              type: "ol",
              items: [
                { lead: "Skopiuj link z Map Google:", text: "Kliknij Udostępnij w swojej wizytówce." },
                { lead: "Sprawdź wszystkie dane:", text: "Zweryfikuj godziny, telefon i usługi." },
                { lead: "Przetestuj na telefonie i komputerze:", text: "Upewnij się, że przyciski działają wygodnie." },
                { lead: "Zaktualizuj adres w Google:", text: "Wpisz nowy link w Edytuj profil > Kontakt > Witryna." },
              ],
            },
            {
              type: "source",
              before: "Oficjalne poradniki: ",
              links: [
                { label: "dodawanie lub przejmowanie profilu", href: "https://support.google.com/business/answer/2911778?hl=pl" },
                { label: "edycja profilu", href: "https://support.google.com/business/answer/3039617?hl=pl" },
              ],
              between: " i ",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "Czego oczekiwać od nowej strony",
          blocks: [
            { type: "p", text: "Zyskujesz własne miejsce do opisania usług i zastępujesz niedziałający link business.site, choć sama strona nie gwarantuje wyższych pozycji w Google." },
          ],
        },
        {
          id: "start",
          heading: "Przetestuj ze swoją wizytówką z Map Google",
          blocks: [
            { type: "p", text: "W StacksGPT wklejasz link z Map Google, sprawdzasz darmowy podgląd strony głównej, zlecasz zmiany własnymi słowami i publikujesz na stacksgpt.com lub własnej domenie dopiero wtedy, gdy wszystko będzie gotowe." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "Tematy:",
      topics: "Profil Firmy w Google, alternatywa business.site, strona firmowa",
    },
    ar: {
      seoTitle: "تحويل ملفك التجاري في Google إلى موقع | StacksGPT",
      title: "كيف تحوّل ملفك التجاري في Google إلى موقع إلكتروني",
      metaDescription: "أوقفت Google صفحات business.site المجانية. تعرّف على كيفية تحويل ملفك التجاري أو رابط خرائط Google إلى موقع مستقل وتحديث الرابط في ملفك.",
      deck: "أوقفت Google صفحات .business.site المجانية. إليك كيفية الانطلاق من رابط خرائط Google لإطلاق موقع مستقل لمشروعك.",
      readTime: "5 دقائق قراءة",
      category: "مواقع الأعمال المحلية",
      art: {
        leftLabel: "ملف خرائط Google",
        leftTitle: "بياناتك جاهزة",
        leftSub: "الساعات · الصور · التقييمات · العنوان",
        rightLabel: "موقع مستقل",
        rightTitle: "صفحة تتحكم بها",
        rightSub: "الخدمات · التعديل · نطاقك الخاص",
      },
      shortAnswerLabel: "إجابة مختصرة:",
      shortAnswer: "لم تعد Google توفر منشئ المواقع المدمج .business.site. لكن لا يزال بإمكانك تحويل ملفك في خرائط Google إلى موقع مستقل — إما يدوياً عبر Google Sites أو Wix أو Squarespace، أو عبر استيراد رابط الخرائط إلى أداة مخصصة ومراجعة المسودة قبل النشر.",
      sections: [
        {
          id: "business-site-shutdown",
          heading: "ماذا حدث لمواقع Google المجانية",
          blocks: [
            {
              type: "source",
              before: "أوقفت Google ",
              links: [{ label: "المواقع المنشأة من الملفات التجارية في مارس 2024", href: "https://support.google.com/business/answer/14368911?hl=ar" }],
              after: " وأنهت التحويل المؤقت في يونيو 2024. ملفك لا يزال يعمل، لكن الروابط القديمة .business.site لم تعد تفتح.",
            },
          ],
        },
        {
          id: "two-ways",
          heading: "طريقتان لتحويل ملفك إلى موقع",
          blocks: [
            { type: "p", text: "ساعات العمل ورقم الهاتف والصور والتقييمات موجودة بالفعل على Google:" },
            {
              type: "ul",
              items: [
                "الخيار الأول — البناء اليدوي: توفر أدوات مثل Google Sites وWix وSquarespace حرية واسعة، لكنها تتطلب وقتاً أطول لإدخال البيانات وتنسيق الجوال.",
                "الخيار الثاني — استيراد رابط خرائط Google: تقرأ الأدوات المخصصة (مثل StacksGPT) بياناتك العامة لإنشاء مسودة أولية تراجعها وتعدلها قبل النشر.",
              ],
            },
          ],
        },
        {
          id: "steps",
          heading: "أربع خطوات بسيطة",
          blocks: [
            { type: "p", text: "الخطوات الأساسية هي:" },
            {
              type: "ol",
              items: [
                { lead: "انسخ رابط خرائط Google:", text: "افتح ملفك واضغط على مشاركة." },
                { lead: "راجع جميع التفاصيل:", text: "تأكد من الساعات ورقم الهاتف والخدمات." },
                { lead: "عاين الموقع على الهاتف والكمبيوتر:", text: "تحقق من سهولة استخدام الأزرار." },
                { lead: "حدّث رابط موقعك في Google:", text: "أضف الرابط الجديد في تعديل الملف > جهة الاتصال > الموقع الإلكتروني." },
              ],
            },
            {
              type: "source",
              before: "الأدلة الرسمية: ",
              links: [
                { label: "إضافة الملف أو إثبات ملكيته", href: "https://support.google.com/business/answer/2911778?hl=ar" },
                { label: "تعديل الملف التجاري", href: "https://support.google.com/business/answer/3039617?hl=ar" },
              ],
              between: " و",
              after: ".",
            },
          ],
        },
        {
          id: "expectations",
          heading: "توقعات واقعية لموقعك الجديد",
          blocks: [
            { type: "p", text: "يمنحك الموقع مساحة تتحكم بها لشرح خدماتك واستبدال روابط business.site المعطلة، لكنه لا يضمن ترتيباً أعلى تلقائياً في Google." },
          ],
        },
        {
          id: "start",
          heading: "جرّب ذلك برابط خرائط Google الخاص بك",
          blocks: [
            { type: "p", text: "مع StacksGPT، الصق رابط خرائط Google، وعاين مسودة مجانية لصفحتك الرئيسية، واطلب التعديلات بكلماتك الخاصة، وانشر على stacksgpt.com أو نطاقك الخاص عندما تكون مستعداً." },
          ],
        },
      ],
      startLinkLabel: "StacksGPT",
      topicsLabel: "المواضيع:",
      topics: "الملف التجاري في Google، بديل business.site، موقع شركة صغيرة",
    },
  },
} satisfies Record<string, Record<UiLocale, LocalizedArticleContent>>;

export type MultilingualArticleSlug = keyof typeof LOCALIZED_ARTICLES;
