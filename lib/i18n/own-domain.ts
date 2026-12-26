import type { UiLocale } from "./locales";

/**
 * What connecting an own domain means, for the pricing page. It is shown only
 * while the feature is switched on (lib/domains/vercel.ts). We sell
 * domains only in India (lib/domains/orders.ts), and never include one in a plan.
 */
type OwnDomainCopy = {
  title: string;
  lead: string;
  steps: readonly { title: string; text: string }[];
  /** What is included once it works. */
  includedTitle: string;
  included: readonly string[];
  note: string;
};

export const OWN_DOMAIN: Record<UiLocale, OwnDomainCopy> = {
  en: {
    title: "Put your website on your own domain",
    lead: "With Pro, or Starter paid yearly, customers find you at an address like www.yourbusiness.com instead of yourbusiness.stacksgpt.com.",
    steps: [
      { title: "Choose a name", text: "Already have a domain? Use it. If not, search in StacksGPT to see which names are free, then buy one from any domain provider or, in India, directly in StacksGPT." },
      { title: "Connect it", text: "Type your domain in StacksGPT. We show you the exact records to copy into your domain provider’s settings." },
      { title: "We do the rest", text: "Your website usually appears on your domain within an hour, though it can take up to 48 hours." },
    ],
    includedTitle: "Included",
    included: ["Works with and without www", "Secure https connection, renewed automatically", "Your StacksGPT address forwards to your domain", "Remove or change your domain at any time"],
    note: "The domain name itself is not included in the plan. You pay for it separately, and it stays yours.",
  },
  de: {
    title: "Ihre Website unter Ihrer eigenen Domain",
    lead: "Mit Pro oder jährlich bezahltem Starter finden Kunden Sie unter einer Adresse wie www.ihrunternehmen.de statt unter ihrunternehmen.stacksgpt.com.",
    steps: [
      { title: "Namen wählen", text: "Sie haben schon eine Domain? Dann nutzen Sie diese. Wenn nicht, sehen Sie in StacksGPT, welche Namen frei sind, und kaufen einen davon bei einem beliebigen Domain-Anbieter oder, in Indien, direkt in StacksGPT." },
      { title: "Domain verbinden", text: "Geben Sie Ihre Domain in StacksGPT ein. Wir zeigen Ihnen genau, welche Einträge Sie in die Einstellungen Ihres Domain-Anbieters kopieren." },
      { title: "Den Rest erledigen wir", text: "Meist erscheint Ihre Website innerhalb einer Stunde unter Ihrer Domain. Es kann aber bis zu 48 Stunden dauern." },
    ],
    includedTitle: "Inklusive",
    included: ["Funktioniert mit und ohne www", "Sichere https-Verbindung, automatisch erneuert", "Ihre StacksGPT-Adresse leitet auf Ihre Domain weiter", "Domain jederzeit entfernen oder wechseln"],
    note: "Der Domainname selbst ist nicht im Tarif enthalten. Sie bezahlen ihn separat, und er gehört Ihnen.",
  },
  fr: {
    title: "Votre site sur votre propre domaine",
    lead: "Avec Pro, ou Starter payé à l’année, vos clients vous trouvent à une adresse comme www.votreentreprise.fr au lieu de votreentreprise.stacksgpt.com.",
    steps: [
      { title: "Choisissez un nom", text: "Vous avez déjà un domaine ? Utilisez-le. Sinon, cherchez dans StacksGPT les noms disponibles, puis achetez-en un chez le fournisseur de domaines de votre choix ou, en Inde, directement dans StacksGPT." },
      { title: "Connectez-le", text: "Saisissez votre domaine dans StacksGPT. Nous vous montrons les enregistrements exacts à copier dans les réglages de votre fournisseur." },
      { title: "Nous faisons le reste", text: "Votre site apparaît en général sur votre domaine en moins d’une heure, mais cela peut prendre jusqu’à 48 heures." },
    ],
    includedTitle: "Inclus",
    included: ["Fonctionne avec et sans www", "Connexion https sécurisée, renouvelée automatiquement", "Votre adresse StacksGPT redirige vers votre domaine", "Domaine à retirer ou à changer à tout moment"],
    note: "Le nom de domaine n’est pas inclus dans l’offre. Vous le payez séparément et il reste à vous.",
  },
  es: {
    title: "Su sitio web en su propio dominio",
    lead: "Con Pro, o con Starter y pago anual, sus clientes le encuentran en una dirección como www.sunegocio.com en lugar de sunegocio.stacksgpt.com.",
    steps: [
      { title: "Elija un nombre", text: "¿Ya tiene un dominio? Úselo. Si no, busque en StacksGPT qué nombres están libres y compre uno en el proveedor de dominios que prefiera o, en la India, directamente en StacksGPT." },
      { title: "Conéctelo", text: "Escriba su dominio en StacksGPT. Le mostramos los registros exactos que debe copiar en los ajustes de su proveedor." },
      { title: "Nosotros hacemos el resto", text: "Su sitio suele aparecer en su dominio en menos de una hora, aunque puede tardar hasta 48 horas." },
    ],
    includedTitle: "Incluido",
    included: ["Funciona con y sin www", "Conexión https segura, renovada automáticamente", "Su dirección de StacksGPT redirige a su dominio", "Quite o cambie su dominio cuando quiera"],
    note: "El nombre de dominio no está incluido en el plan. Se paga aparte y sigue siendo suyo.",
  },
  it: {
    title: "Il tuo sito sul tuo dominio",
    lead: "Con Pro, o con Starter e pagamento annuale, i clienti ti trovano a un indirizzo come www.latuaattivita.it invece di latuaattivita.stacksgpt.com.",
    steps: [
      { title: "Scegli un nome", text: "Hai già un dominio? Usalo. Altrimenti cerca in StacksGPT quali nomi sono liberi e acquistane uno dal fornitore di domini che preferisci o, in India, direttamente in StacksGPT." },
      { title: "Collegalo", text: "Scrivi il tuo dominio in StacksGPT. Ti mostriamo i record esatti da copiare nelle impostazioni del tuo fornitore." },
      { title: "Al resto pensiamo noi", text: "Di solito il sito compare sul tuo dominio entro un’ora, ma possono servire fino a 48 ore." },
    ],
    includedTitle: "Incluso",
    included: ["Funziona con e senza www", "Connessione https sicura, rinnovata automaticamente", "Il tuo indirizzo StacksGPT reindirizza al tuo dominio", "Rimuovi o cambia il dominio quando vuoi"],
    note: "Il nome di dominio non è incluso nel piano. Si paga a parte e resta tuo.",
  },
  nl: {
    title: "Uw website op uw eigen domein",
    lead: "Met Pro, of met Starter per jaar betaald, vinden klanten u op een adres als www.uwbedrijf.nl in plaats van uwbedrijf.stacksgpt.com.",
    steps: [
      { title: "Kies een naam", text: "Hebt u al een domein? Gebruik dat dan. Zo niet, zoek in StacksGPT welke namen vrij zijn en koop er een bij een domeinprovider naar keuze of, in India, rechtstreeks in StacksGPT." },
      { title: "Koppel het", text: "Typ uw domein in StacksGPT. Wij tonen precies welke records u naar de instellingen van uw domeinprovider kopieert." },
      { title: "Wij doen de rest", text: "Meestal staat uw website binnen een uur op uw domein, maar het kan tot 48 uur duren." },
    ],
    includedTitle: "Inbegrepen",
    included: ["Werkt met en zonder www", "Veilige https-verbinding, automatisch verlengd", "Uw StacksGPT-adres stuurt door naar uw domein", "Verwijder of wijzig uw domein wanneer u wilt"],
    note: "De domeinnaam zelf zit niet in het abonnement. U betaalt die apart en hij blijft van u.",
  },
  pt: {
    title: "O seu site no seu próprio domínio",
    lead: "Com o Pro, ou com o Starter e pagamento anual, os clientes encontram-no num endereço como www.oseunegocio.pt em vez de oseunegocio.stacksgpt.com.",
    steps: [
      { title: "Escolha um nome", text: "Já tem um domínio? Use-o. Se não, pesquise no StacksGPT que nomes estão livres e compre um no fornecedor de domínios que preferir ou, na Índia, diretamente no StacksGPT." },
      { title: "Ligue-o", text: "Escreva o seu domínio no StacksGPT. Mostramos-lhe os registos exatos a copiar para as definições do seu fornecedor." },
      { title: "Nós tratamos do resto", text: "Normalmente o site aparece no seu domínio em menos de uma hora, mas pode demorar até 48 horas." },
    ],
    includedTitle: "Incluído",
    included: ["Funciona com e sem www", "Ligação https segura, renovada automaticamente", "O seu endereço StacksGPT reencaminha para o seu domínio", "Remova ou mude o domínio quando quiser"],
    note: "O nome de domínio não está incluído no plano. Paga-se à parte e continua a ser seu.",
  },
  pl: {
    title: "Twoja strona pod własną domeną",
    lead: "W planie Pro lub Starter opłaconym rocznie klienci znajdą Cię pod adresem takim jak www.twojafirma.pl zamiast twojafirma.stacksgpt.com.",
    steps: [
      { title: "Wybierz nazwę", text: "Masz już domenę? Użyj jej. Jeśli nie, sprawdź w StacksGPT, które nazwy są wolne, i kup jedną u dowolnego dostawcy domen lub, w Indiach, bezpośrednio w StacksGPT." },
      { title: "Podłącz ją", text: "Wpisz domenę w StacksGPT. Pokażemy dokładnie, które rekordy skopiować do ustawień u dostawcy domeny." },
      { title: "Resztą zajmiemy się my", text: "Strona zwykle pojawia się pod Twoją domeną w ciągu godziny, ale może to potrwać do 48 godzin." },
    ],
    includedTitle: "W cenie",
    included: ["Działa z www i bez www", "Bezpieczne połączenie https, odnawiane automatycznie", "Adres StacksGPT przekierowuje na Twoją domenę", "Domenę możesz usunąć lub zmienić w każdej chwili"],
    note: "Sama nazwa domeny nie jest wliczona w plan. Płacisz za nią osobno i pozostaje Twoja.",
  },
  ar: {
    title: "موقعك على نطاقك الخاص",
    lead: "مع خطة Pro، أو Starter بالدفع السنوي، يجدك العملاء على عنوان مثل \u2066www.yourbusiness.com\u2069 بدلًا من \u2066yourbusiness.stacksgpt.com\u2069.",
    steps: [
      { title: "اختر اسمًا", text: "لديك نطاق بالفعل؟ استخدمه. وإن لم يكن لديك، فابحث في StacksGPT عن الأسماء المتاحة، ثم اشترِ أحدها من أي مزوّد نطاقات، أو مباشرةً من StacksGPT إذا كنت في الهند." },
      { title: "اربطه", text: "اكتب نطاقك في StacksGPT، وسنعرض لك السجلات التي تنسخها إلى إعدادات مزوّد النطاق بالضبط." },
      { title: "ونتولى نحن الباقي", text: "يظهر موقعك على نطاقك عادةً خلال ساعة، وقد يستغرق الأمر حتى 48 ساعة." },
    ],
    includedTitle: "يشمل ذلك",
    included: ["يعمل مع www وبدونها", "اتصال https آمن يتجدد تلقائيًا", "عنوان StacksGPT يحوّل الزوار إلى نطاقك", "يمكنك إزالة النطاق أو تغييره في أي وقت"],
    note: "اسم النطاق نفسه غير مشمول في الخطة. تدفع ثمنه بشكل منفصل ويبقى ملكًا لك.",
  },
};
