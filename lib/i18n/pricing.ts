import type { UiLocale } from "./locales";

type PricingCopy = {
  title: string;
  heading: string;
  intro: string;
  monthly: string;
  yearly: string;
  preview: string;
  ask: string;
  forthcoming: string;
  comingSoon: string;
  free: readonly string[];
  website: readonly string[];
  plus: readonly string[];
};

export const PRICING = {
  en: {
    title: "Pricing",
    heading: "Start with a free preview.",
    intro: "See what your Google listing looks like as a website. Choose a plan when you’re ready to go live.",
    monthly: "per month", yearly: "{price} per year",
    preview: "Build my free preview", ask: "Ask about Website",
    forthcoming: "Paid checkout is coming soon.", comingSoon: "Coming soon",
    free: ["One Google listing", "One generated homepage preview", "Two small AI edits", "No card required"],
    website: ["One hosted, mobile-ready page", "Connect your own domain", "Remove StacksGPT branding", "Contact buttons, enquiry form and inbox", "Basic traffic reporting", "5 small AI edits per month"],
    plus: ["Everything in Website", "Home, Services, About and Contact pages", "15 small AI edits per month"],
  },
  de: {
    title: "Preise",
    heading: "Starten Sie mit einer kostenlosen Vorschau.",
    intro: "Sehen Sie, wie Ihr Google-Eintrag als Website aussieht. Wählen Sie einen Tarif, wenn Sie Ihre Website veröffentlichen möchten.",
    monthly: "pro Monat", yearly: "{price} pro Jahr",
    preview: "Kostenlose Vorschau erstellen", ask: "Nach dem Tarif Website fragen",
    forthcoming: "Bezahlte Tarife sind bald buchbar.", comingSoon: "Demnächst",
    free: ["Ein Google-Eintrag", "Eine generierte Startseite als Vorschau", "Zwei kleine KI-Änderungen", "Keine Kreditkarte erforderlich"],
    website: ["Eine gehostete, mobilfreundliche Seite", "Eigene Domain verbinden", "StacksGPT-Branding entfernen", "Kontaktbuttons, Anfrageformular und Posteingang", "Einfache Besucherstatistik", "5 kleine KI-Änderungen pro Monat"],
    plus: ["Alles aus Website", "Startseite, Leistungen, Über uns und Kontakt", "15 kleine KI-Änderungen pro Monat"],
  },
  fr: {
    title: "Tarifs",
    heading: "Commencez par un aperçu gratuit.",
    intro: "Découvrez votre fiche Google sous forme de site web. Choisissez une offre lorsque vous êtes prêt à publier.",
    monthly: "par mois", yearly: "{price} par an",
    preview: "Créer mon aperçu gratuit", ask: "Se renseigner sur Website",
    forthcoming: "Les offres payantes seront bientôt disponibles.", comingSoon: "Bientôt disponible",
    free: ["Une fiche Google", "Un aperçu de votre page d’accueil générée", "Deux petites modifications avec l’IA", "Sans carte bancaire"],
    website: ["Une page hébergée adaptée aux mobiles", "Connexion de votre propre domaine", "Suppression de la marque StacksGPT", "Boutons de contact, formulaire et boîte de réception", "Statistiques de fréquentation de base", "5 petites modifications par mois avec l’IA"],
    plus: ["Tout ce qui est inclus dans Website", "Pages Accueil, Services, À propos et Contact", "15 petites modifications par mois avec l’IA"],
  },
  es: {
    title: "Precios",
    heading: "Empiece con una vista previa gratuita.",
    intro: "Vea cómo queda su ficha de Google convertida en un sitio web. Elija un plan cuando quiera publicarlo.",
    monthly: "al mes", yearly: "{price} al año",
    preview: "Crear mi vista previa gratuita", ask: "Consultar sobre Website",
    forthcoming: "Los planes de pago estarán disponibles próximamente.", comingSoon: "Próximamente",
    free: ["Una ficha de Google", "Una vista previa de la página de inicio generada", "Dos pequeños cambios con IA", "Sin tarjeta bancaria"],
    website: ["Una página alojada y adaptada a móviles", "Conexión de su propio dominio", "Eliminación de la marca StacksGPT", "Botones de contacto, formulario y bandeja de entrada", "Estadísticas básicas de tráfico", "5 pequeños cambios con IA al mes"],
    plus: ["Todo lo incluido en Website", "Páginas de inicio, servicios, quiénes somos y contacto", "15 pequeños cambios con IA al mes"],
  },
  it: {
    title: "Prezzi",
    heading: "Inizia con un’anteprima gratuita.",
    intro: "Scopri come appare la tua scheda Google sotto forma di sito. Scegli un piano quando vuoi pubblicarlo.",
    monthly: "al mese", yearly: "{price} all’anno",
    preview: "Crea la mia anteprima gratuita", ask: "Chiedi informazioni su Website",
    forthcoming: "I piani a pagamento saranno disponibili a breve.", comingSoon: "In arrivo",
    free: ["Una scheda Google", "Un’anteprima della pagina iniziale generata", "Due piccole modifiche con l’IA", "Nessuna carta richiesta"],
    website: ["Una pagina ospitata e adatta a smartphone", "Collegamento del tuo dominio", "Rimozione del marchio StacksGPT", "Pulsanti di contatto, modulo e posta in arrivo", "Statistiche di base sulle visite", "5 piccole modifiche al mese con l’IA"],
    plus: ["Tutto ciò che è incluso in Website", "Pagine Home, Servizi, Chi siamo e Contatti", "15 piccole modifiche al mese con l’IA"],
  },
  nl: {
    title: "Prijzen",
    heading: "Begin met een gratis voorbeeld.",
    intro: "Bekijk hoe uw Google-bedrijfsprofiel eruitziet als website. Kies een abonnement zodra u uw site wilt publiceren.",
    monthly: "per maand", yearly: "{price} per jaar",
    preview: "Maak mijn gratis voorbeeld", ask: "Vraag naar Website",
    forthcoming: "Betaalde abonnementen zijn binnenkort beschikbaar.", comingSoon: "Binnenkort",
    free: ["Eén Google-bedrijfsprofiel", "Eén voorbeeld van een gegenereerde homepage", "Twee kleine AI-bewerkingen", "Geen creditcard nodig"],
    website: ["Eén gehoste pagina voor mobiel en desktop", "Uw eigen domein koppelen", "StacksGPT-merkvermelding verwijderen", "Contactknoppen, formulier en inbox", "Basisstatistieken over bezoekers", "5 kleine AI-bewerkingen per maand"],
    plus: ["Alles uit Website", "Pagina’s voor Home, Diensten, Over ons en Contact", "15 kleine AI-bewerkingen per maand"],
  },
  pt: {
    title: "Preços",
    heading: "Comece com uma pré-visualização gratuita.",
    intro: "Veja como fica o seu Perfil da Empresa no Google em formato de site. Escolha um plano quando quiser publicar.",
    monthly: "por mês", yearly: "{price} por ano",
    preview: "Criar a minha pré-visualização", ask: "Pedir informações sobre Website",
    forthcoming: "Os planos pagos estarão disponíveis em breve.", comingSoon: "Em breve",
    free: ["Um Perfil da Empresa no Google", "Uma pré-visualização da página inicial gerada", "Duas pequenas alterações com IA", "Não requer cartão"],
    website: ["Uma página alojada e adaptada a dispositivos móveis", "Ligação ao seu próprio domínio", "Remoção da marca StacksGPT", "Botões de contacto, formulário e caixa de entrada", "Estatísticas básicas de visitas", "5 pequenas alterações com IA por mês"],
    plus: ["Tudo o que está incluído em Website", "Páginas de início, serviços, sobre e contactos", "15 pequenas alterações com IA por mês"],
  },
  pl: {
    title: "Cennik",
    heading: "Zacznij od bezpłatnego podglądu.",
    intro: "Zobacz, jak wygląda Twoja wizytówka Google w formie strony. Wybierz plan, gdy zechcesz ją opublikować.",
    monthly: "miesięcznie", yearly: "{price} rocznie",
    preview: "Utwórz bezpłatny podgląd", ask: "Zapytaj o plan Website",
    forthcoming: "Płatne plany będą dostępne wkrótce.", comingSoon: "Wkrótce",
    free: ["Jedna wizytówka Google", "Podgląd jednej wygenerowanej strony głównej", "Dwie drobne zmiany z AI", "Karta płatnicza nie jest wymagana"],
    website: ["Jedna hostowana strona dostosowana do telefonów", "Podłączenie własnej domeny", "Usunięcie oznaczenia StacksGPT", "Przyciski kontaktowe, formularz i skrzynka zapytań", "Podstawowe statystyki ruchu", "5 drobnych zmian z AI miesięcznie"],
    plus: ["Wszystko z planu Website", "Strona główna, Usługi, O nas i Kontakt", "15 drobnych zmian z AI miesięcznie"],
  },
} satisfies Record<UiLocale, PricingCopy>;
