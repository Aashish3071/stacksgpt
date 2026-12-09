import type { UiLocale } from "./locales";

type PricingCopy = {
  title: string;
  heading: string;
  intro: string;
  monthly: string;
  yearly: string;
  start: string;
  ask: string;
  forthcoming: string;
  popular: string;
  founding: string;
  foundingAll: string;
  free: readonly string[];
  starter: readonly string[];
  pro: readonly string[];
};

export const PRICING = {
  en: {
    title: "Pricing",
    heading: "Build and publish your website for free.",
    intro: "Turn your Google listing into a finished website and put it live on a free StacksGPT address. Upgrade when you want your own domain.",
    monthly: "per month",
    yearly: "or {price} per year (2 months free)",
    start: "Build my free website",
    ask: "Ask about this plan",
    forthcoming: "Paid checkout opens soon. Prices include VAT in the EU and UK.",
    popular: "Most popular",
    founding: "Founding offer: 50% off your first year for the first {total} businesses. {left} places left.",
    foundingAll: "Founding offer: 50% off your first year for the first {total} businesses.",
    free: ["Full website built from your Google listing: Home, Services, About and Contact", "Use your own logo", "Live at yourname.stacksgpt.com with a “Made with StacksGPT” badge", "Enquiry form and inbox", "10 AI edits a month (one per page changed)", "No card required"],
    starter: ["Everything in Free", "Connect your own domain", "No StacksGPT badge", "Email alerts for new enquiries and visitor stats", "30 AI edits a month (one per page changed)"],
    pro: ["Everything in Starter", "Your website in a second language", "150 AI edits a month (one per page changed)", "Priority support"],
  },
  de: {
    title: "Preise",
    heading: "Erstellen und veröffentlichen Sie Ihre Website kostenlos.",
    intro: "Machen Sie aus Ihrem Google-Eintrag eine fertige Website und stellen Sie sie kostenlos unter einer StacksGPT-Adresse online. Wechseln Sie den Tarif, wenn Sie eine eigene Domain möchten.",
    monthly: "pro Monat",
    yearly: "oder {price} pro Jahr (2 Monate gratis)",
    start: "Kostenlose Website erstellen",
    ask: "Nach diesem Tarif fragen",
    forthcoming: "Bezahlte Tarife sind bald buchbar. Preise in der EU und im Vereinigten Königreich inkl. MwSt.",
    popular: "Am beliebtesten",
    founding: "Gründerangebot: 50 % Rabatt im ersten Jahr für die ersten {total} Unternehmen. Noch {left} Plätze frei.",
    foundingAll: "Gründerangebot: 50 % Rabatt im ersten Jahr für die ersten {total} Unternehmen.",
    free: ["Komplette Website aus Ihrem Google-Eintrag: Startseite, Leistungen, Über uns und Kontakt", "Ihr eigenes Logo", "Online unter ihrname.stacksgpt.com mit dem Hinweis „Erstellt mit StacksGPT“", "Anfrageformular und Posteingang", "10 KI-Änderungen pro Monat (eine pro geänderter Seite)", "Keine Kreditkarte erforderlich"],
    starter: ["Alles aus Free", "Eigene Domain verbinden", "Ohne StacksGPT-Hinweis", "E-Mail bei neuen Anfragen und Besucherstatistik", "30 KI-Änderungen pro Monat (eine pro geänderter Seite)"],
    pro: ["Alles aus Starter", "Ihre Website in einer zweiten Sprache", "150 KI-Änderungen pro Monat (eine pro geänderter Seite)", "Bevorzugter Support"],
  },
  fr: {
    title: "Tarifs",
    heading: "Créez et publiez votre site gratuitement.",
    intro: "Transformez votre fiche Google en site complet et mettez-le en ligne gratuitement sur une adresse StacksGPT. Passez à une offre payante pour utiliser votre propre domaine.",
    monthly: "par mois",
    yearly: "ou {price} par an (2 mois offerts)",
    start: "Créer mon site gratuit",
    ask: "Se renseigner sur cette offre",
    forthcoming: "Le paiement en ligne arrive bientôt. Prix TTC dans l’UE et au Royaume-Uni.",
    popular: "Le plus choisi",
    founding: "Offre fondateurs : 50 % de réduction la première année pour les {total} premières entreprises. Encore {left} places.",
    foundingAll: "Offre fondateurs : 50 % de réduction la première année pour les {total} premières entreprises.",
    free: ["Site complet créé à partir de votre fiche Google : Accueil, Services, À propos et Contact", "Votre propre logo", "En ligne sur votrenom.stacksgpt.com avec la mention « Créé avec StacksGPT »", "Formulaire de contact et boîte de réception", "10 modifications IA par mois (une par page modifiée)", "Sans carte bancaire"],
    starter: ["Tout ce qui est inclus dans Free", "Connexion de votre propre domaine", "Sans la mention StacksGPT", "Alertes e-mail pour les demandes et statistiques de visites", "30 modifications IA par mois (une par page modifiée)"],
    pro: ["Tout ce qui est inclus dans Starter", "Votre site dans une deuxième langue", "150 modifications IA par mois (une par page modifiée)", "Assistance prioritaire"],
  },
  es: {
    title: "Precios",
    heading: "Cree y publique su sitio web gratis.",
    intro: "Convierta su ficha de Google en un sitio web completo y publíquelo gratis en una dirección de StacksGPT. Cambie de plan cuando quiera usar su propio dominio.",
    monthly: "al mes",
    yearly: "o {price} al año (2 meses gratis)",
    start: "Crear mi sitio gratis",
    ask: "Consultar sobre este plan",
    forthcoming: "El pago en línea llegará pronto. Precios con IVA incluido en la UE y el Reino Unido.",
    popular: "El más elegido",
    founding: "Oferta fundadores: 50 % de descuento el primer año para las primeras {total} empresas. Quedan {left} plazas.",
    foundingAll: "Oferta fundadores: 50 % de descuento el primer año para las primeras {total} empresas.",
    free: ["Sitio completo creado a partir de su ficha de Google: inicio, servicios, quiénes somos y contacto", "Su propio logotipo", "Publicado en sunombre.stacksgpt.com con la mención «Hecho con StacksGPT»", "Formulario de contacto y bandeja de entrada", "10 cambios con IA al mes (uno por página modificada)", "Sin tarjeta bancaria"],
    starter: ["Todo lo incluido en Free", "Conexión de su propio dominio", "Sin la mención de StacksGPT", "Avisos por correo de nuevas consultas y estadísticas de visitas", "30 cambios con IA al mes (uno por página modificada)"],
    pro: ["Todo lo incluido en Starter", "Su sitio en un segundo idioma", "150 cambios con IA al mes (uno por página modificada)", "Soporte prioritario"],
  },
  it: {
    title: "Prezzi",
    heading: "Crea e pubblica il tuo sito gratis.",
    intro: "Trasforma la tua scheda Google in un sito completo e pubblicalo gratis su un indirizzo StacksGPT. Passa a un piano a pagamento quando vuoi il tuo dominio.",
    monthly: "al mese",
    yearly: "oppure {price} all’anno (2 mesi gratis)",
    start: "Crea il mio sito gratis",
    ask: "Chiedi informazioni su questo piano",
    forthcoming: "Il pagamento online arriverà a breve. Prezzi IVA inclusa in UE e Regno Unito.",
    popular: "Il più scelto",
    founding: "Offerta fondatori: 50% di sconto il primo anno per le prime {total} attività. Restano {left} posti.",
    foundingAll: "Offerta fondatori: 50% di sconto il primo anno per le prime {total} attività.",
    free: ["Sito completo creato dalla tua scheda Google: Home, Servizi, Chi siamo e Contatti", "Il tuo logo", "Online su tuonome.stacksgpt.com con la dicitura “Creato con StacksGPT”", "Modulo di contatto e posta in arrivo", "10 modifiche IA al mese (una per pagina modificata)", "Nessuna carta richiesta"],
    starter: ["Tutto ciò che è incluso in Free", "Collegamento del tuo dominio", "Senza la dicitura StacksGPT", "Avvisi e-mail per le richieste e statistiche delle visite", "30 modifiche IA al mese (una per pagina modificata)"],
    pro: ["Tutto ciò che è incluso in Starter", "Il tuo sito in una seconda lingua", "150 modifiche IA al mese (una per pagina modificata)", "Assistenza prioritaria"],
  },
  nl: {
    title: "Prijzen",
    heading: "Maak en publiceer uw website gratis.",
    intro: "Maak van uw Google-bedrijfsprofiel een complete website en zet die gratis online op een StacksGPT-adres. Stap over op een betaald abonnement voor uw eigen domein.",
    monthly: "per maand",
    yearly: "of {price} per jaar (2 maanden gratis)",
    start: "Maak mijn gratis website",
    ask: "Vraag naar dit abonnement",
    forthcoming: "Online betalen komt binnenkort. Prijzen in de EU en het VK zijn inclusief btw.",
    popular: "Meest gekozen",
    founding: "Oprichtersaanbod: 50% korting in het eerste jaar voor de eerste {total} bedrijven. Nog {left} plaatsen.",
    foundingAll: "Oprichtersaanbod: 50% korting in het eerste jaar voor de eerste {total} bedrijven.",
    free: ["Complete website uit uw Google-profiel: Home, Diensten, Over ons en Contact", "Uw eigen logo", "Online op uwnaam.stacksgpt.com met de vermelding ‘Gemaakt met StacksGPT’", "Contactformulier en inbox", "10 AI-bewerkingen per maand (één per gewijzigde pagina)", "Geen creditcard nodig"],
    starter: ["Alles uit Free", "Uw eigen domein koppelen", "Zonder StacksGPT-vermelding", "E-mailmeldingen bij aanvragen en bezoekersstatistieken", "30 AI-bewerkingen per maand (één per gewijzigde pagina)"],
    pro: ["Alles uit Starter", "Uw website in een tweede taal", "150 AI-bewerkingen per maand (één per gewijzigde pagina)", "Voorrang bij support"],
  },
  pt: {
    title: "Preços",
    heading: "Crie e publique o seu site gratuitamente.",
    intro: "Transforme o seu Perfil da Empresa no Google num site completo e publique-o gratuitamente num endereço StacksGPT. Mude de plano quando quiser o seu próprio domínio.",
    monthly: "por mês",
    yearly: "ou {price} por ano (2 meses grátis)",
    start: "Criar o meu site grátis",
    ask: "Pedir informações sobre este plano",
    forthcoming: "O pagamento online chega em breve. Preços com IVA incluído na UE e no Reino Unido.",
    popular: "O mais escolhido",
    founding: "Oferta fundadores: 50% de desconto no primeiro ano para as primeiras {total} empresas. Restam {left} lugares.",
    foundingAll: "Oferta fundadores: 50% de desconto no primeiro ano para as primeiras {total} empresas.",
    free: ["Site completo criado a partir do seu perfil Google: início, serviços, sobre e contactos", "O seu próprio logótipo", "Online em onome.stacksgpt.com com a menção “Feito com StacksGPT”", "Formulário de contacto e caixa de entrada", "10 alterações com IA por mês (uma por página alterada)", "Não requer cartão"],
    starter: ["Tudo o que está incluído no Free", "Ligação ao seu próprio domínio", "Sem a menção StacksGPT", "Alertas por e-mail de pedidos e estatísticas de visitas", "30 alterações com IA por mês (uma por página alterada)"],
    pro: ["Tudo o que está incluído no Starter", "O seu site num segundo idioma", "150 alterações com IA por mês (uma por página alterada)", "Suporte prioritário"],
  },
  pl: {
    title: "Cennik",
    heading: "Stwórz i opublikuj stronę za darmo.",
    intro: "Zamień wizytówkę Google w gotową stronę i opublikuj ją bezpłatnie pod adresem StacksGPT. Przejdź na płatny plan, gdy zechcesz własną domenę.",
    monthly: "miesięcznie",
    yearly: "lub {price} rocznie (2 miesiące gratis)",
    start: "Utwórz darmową stronę",
    ask: "Zapytaj o ten plan",
    forthcoming: "Płatności online wkrótce. Ceny w UE i Wielkiej Brytanii zawierają VAT.",
    popular: "Najczęściej wybierany",
    founding: "Oferta dla pierwszych: 50% zniżki na pierwszy rok dla pierwszych {total} firm. Zostało {left} miejsc.",
    foundingAll: "Oferta dla pierwszych: 50% zniżki na pierwszy rok dla pierwszych {total} firm.",
    free: ["Pełna strona z Twojej wizytówki Google: strona główna, usługi, o nas i kontakt", "Twoje własne logo", "Online pod adresem twojanazwa.stacksgpt.com z dopiskiem „Stworzone w StacksGPT”", "Formularz kontaktowy i skrzynka zapytań", "10 zmian z AI miesięcznie (jedna na każdą zmienioną stronę)", "Karta płatnicza nie jest wymagana"],
    starter: ["Wszystko z planu Free", "Podłączenie własnej domeny", "Bez dopisku StacksGPT", "Powiadomienia e-mail o zapytaniach i statystyki odwiedzin", "30 zmian z AI miesięcznie (jedna na każdą zmienioną stronę)"],
    pro: ["Wszystko z planu Starter", "Strona w drugim języku", "150 zmian z AI miesięcznie (jedna na każdą zmienioną stronę)", "Priorytetowa pomoc"],
  },
} satisfies Record<UiLocale, PricingCopy>;
