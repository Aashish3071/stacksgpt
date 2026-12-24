import type { UiLocale } from "./locales";

/**
 * What connecting an own domain means, for the pricing page. It is shown only
 * while the feature is switched on (lib/domains/vercel.ts). A yearly plan
 * includes one ordinary name free for its first year; on monthly plans the
 * owner buys the name from any provider.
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
    lead: "With Starter and Pro, customers find you at an address like www.yourbusiness.com instead of yourbusiness.stacksgpt.com.",
    steps: [
      { title: "Choose a name", text: "Already have a domain? Use it. If not, search in StacksGPT to see which names are free, then buy one from any domain provider." },
      { title: "Connect it", text: "Type your domain in StacksGPT. We show you the exact records to copy into your domain provider’s settings." },
      { title: "We do the rest", text: "Your website usually appears on your domain within an hour, though it can take up to 48 hours." },
    ],
    includedTitle: "Included",
    included: ["Works with and without www", "Secure https connection, renewed automatically", "Your StacksGPT address forwards to your domain", "Remove or change your domain at any time"],
    note: "If you pay yearly, one standard domain name such as a .com is free for its first year; after that you pay its yearly renewal. On monthly plans you buy the name from a domain provider. Either way it is yours.",
  },
  de: {
    title: "Ihre Website unter Ihrer eigenen Domain",
    lead: "Mit Starter und Pro finden Kunden Sie unter einer Adresse wie www.ihrunternehmen.de statt unter ihrunternehmen.stacksgpt.com.",
    steps: [
      { title: "Namen wählen", text: "Sie haben schon eine Domain? Dann nutzen Sie diese. Wenn nicht, sehen Sie in StacksGPT, welche Namen frei sind, und kaufen einen davon bei einem beliebigen Domain-Anbieter." },
      { title: "Domain verbinden", text: "Geben Sie Ihre Domain in StacksGPT ein. Wir zeigen Ihnen genau, welche Einträge Sie in die Einstellungen Ihres Domain-Anbieters kopieren." },
      { title: "Den Rest erledigen wir", text: "Meist erscheint Ihre Website innerhalb einer Stunde unter Ihrer Domain. Es kann aber bis zu 48 Stunden dauern." },
    ],
    includedTitle: "Inklusive",
    included: ["Funktioniert mit und ohne www", "Sichere https-Verbindung, automatisch erneuert", "Ihre StacksGPT-Adresse leitet auf Ihre Domain weiter", "Domain jederzeit entfernen oder wechseln"],
    note: "Bei jährlicher Zahlung ist ein Standard-Domainname, etwa eine .com, im ersten Jahr kostenlos; danach zahlen Sie die jährliche Verlängerung. Bei monatlicher Zahlung kaufen Sie den Namen bei einem Domain-Anbieter. In beiden Fällen gehört er Ihnen.",
  },
  fr: {
    title: "Votre site sur votre propre domaine",
    lead: "Avec Starter et Pro, vos clients vous trouvent à une adresse comme www.votreentreprise.fr au lieu de votreentreprise.stacksgpt.com.",
    steps: [
      { title: "Choisissez un nom", text: "Vous avez déjà un domaine ? Utilisez-le. Sinon, cherchez dans StacksGPT les noms disponibles, puis achetez-en un chez le fournisseur de domaines de votre choix." },
      { title: "Connectez-le", text: "Saisissez votre domaine dans StacksGPT. Nous vous montrons les enregistrements exacts à copier dans les réglages de votre fournisseur." },
      { title: "Nous faisons le reste", text: "Votre site apparaît en général sur votre domaine en moins d’une heure, mais cela peut prendre jusqu’à 48 heures." },
    ],
    includedTitle: "Inclus",
    included: ["Fonctionne avec et sans www", "Connexion https sécurisée, renouvelée automatiquement", "Votre adresse StacksGPT redirige vers votre domaine", "Domaine à retirer ou à changer à tout moment"],
    note: "Avec le paiement annuel, un nom de domaine standard, comme un .com, est gratuit la première année ; ensuite, vous payez son renouvellement annuel. Avec le paiement mensuel, vous achetez le nom chez un fournisseur de domaines. Dans les deux cas, il vous appartient.",
  },
  es: {
    title: "Su sitio web en su propio dominio",
    lead: "Con Starter y Pro, sus clientes le encuentran en una dirección como www.sunegocio.com en lugar de sunegocio.stacksgpt.com.",
    steps: [
      { title: "Elija un nombre", text: "¿Ya tiene un dominio? Úselo. Si no, busque en StacksGPT qué nombres están libres y compre uno en el proveedor de dominios que prefiera." },
      { title: "Conéctelo", text: "Escriba su dominio en StacksGPT. Le mostramos los registros exactos que debe copiar en los ajustes de su proveedor." },
      { title: "Nosotros hacemos el resto", text: "Su sitio suele aparecer en su dominio en menos de una hora, aunque puede tardar hasta 48 horas." },
    ],
    includedTitle: "Incluido",
    included: ["Funciona con y sin www", "Conexión https segura, renovada automáticamente", "Su dirección de StacksGPT redirige a su dominio", "Quite o cambie su dominio cuando quiera"],
    note: "Con el pago anual, un nombre de dominio estándar, como un .com, es gratis el primer año; después usted paga su renovación anual. Con el pago mensual, compra el nombre a un proveedor de dominios. En ambos casos es suyo.",
  },
  it: {
    title: "Il tuo sito sul tuo dominio",
    lead: "Con Starter e Pro i clienti ti trovano a un indirizzo come www.latuaattivita.it invece di latuaattivita.stacksgpt.com.",
    steps: [
      { title: "Scegli un nome", text: "Hai già un dominio? Usalo. Altrimenti cerca in StacksGPT quali nomi sono liberi e acquistane uno dal fornitore di domini che preferisci." },
      { title: "Collegalo", text: "Scrivi il tuo dominio in StacksGPT. Ti mostriamo i record esatti da copiare nelle impostazioni del tuo fornitore." },
      { title: "Al resto pensiamo noi", text: "Di solito il sito compare sul tuo dominio entro un’ora, ma possono servire fino a 48 ore." },
    ],
    includedTitle: "Incluso",
    included: ["Funziona con e senza www", "Connessione https sicura, rinnovata automaticamente", "Il tuo indirizzo StacksGPT reindirizza al tuo dominio", "Rimuovi o cambia il dominio quando vuoi"],
    note: "Con il pagamento annuale un nome di dominio standard, come un .com, è gratis per il primo anno; poi il rinnovo annuale è a tuo carico. Con il pagamento mensile acquisti il nome da un fornitore di domini. In entrambi i casi è tuo.",
  },
  nl: {
    title: "Uw website op uw eigen domein",
    lead: "Met Starter en Pro vinden klanten u op een adres als www.uwbedrijf.nl in plaats van uwbedrijf.stacksgpt.com.",
    steps: [
      { title: "Kies een naam", text: "Hebt u al een domein? Gebruik dat dan. Zo niet, zoek in StacksGPT welke namen vrij zijn en koop er een bij een domeinprovider naar keuze." },
      { title: "Koppel het", text: "Typ uw domein in StacksGPT. Wij tonen precies welke records u naar de instellingen van uw domeinprovider kopieert." },
      { title: "Wij doen de rest", text: "Meestal staat uw website binnen een uur op uw domein, maar het kan tot 48 uur duren." },
    ],
    includedTitle: "Inbegrepen",
    included: ["Werkt met en zonder www", "Veilige https-verbinding, automatisch verlengd", "Uw StacksGPT-adres stuurt door naar uw domein", "Verwijder of wijzig uw domein wanneer u wilt"],
    note: "Bij jaarlijkse betaling is één standaard domeinnaam, zoals een .com, het eerste jaar gratis; daarna betaalt u de jaarlijkse verlenging. Bij maandelijkse betaling koopt u de naam bij een domeinprovider. In beide gevallen is hij van u.",
  },
  pt: {
    title: "O seu site no seu próprio domínio",
    lead: "Com o Starter e o Pro, os clientes encontram-no num endereço como www.oseunegocio.pt em vez de oseunegocio.stacksgpt.com.",
    steps: [
      { title: "Escolha um nome", text: "Já tem um domínio? Use-o. Se não, pesquise no StacksGPT que nomes estão livres e compre um no fornecedor de domínios que preferir." },
      { title: "Ligue-o", text: "Escreva o seu domínio no StacksGPT. Mostramos-lhe os registos exatos a copiar para as definições do seu fornecedor." },
      { title: "Nós tratamos do resto", text: "Normalmente o site aparece no seu domínio em menos de uma hora, mas pode demorar até 48 horas." },
    ],
    includedTitle: "Incluído",
    included: ["Funciona com e sem www", "Ligação https segura, renovada automaticamente", "O seu endereço StacksGPT reencaminha para o seu domínio", "Remova ou mude o domínio quando quiser"],
    note: "Com o pagamento anual, um nome de domínio normal, como um .com, é grátis no primeiro ano; depois paga a renovação anual. Com o pagamento mensal, compra o nome a um fornecedor de domínios. Em ambos os casos, é seu.",
  },
  pl: {
    title: "Twoja strona pod własną domeną",
    lead: "W planach Starter i Pro klienci znajdą Cię pod adresem takim jak www.twojafirma.pl zamiast twojafirma.stacksgpt.com.",
    steps: [
      { title: "Wybierz nazwę", text: "Masz już domenę? Użyj jej. Jeśli nie, sprawdź w StacksGPT, które nazwy są wolne, i kup jedną u dowolnego dostawcy domen." },
      { title: "Podłącz ją", text: "Wpisz domenę w StacksGPT. Pokażemy dokładnie, które rekordy skopiować do ustawień u dostawcy domeny." },
      { title: "Resztą zajmiemy się my", text: "Strona zwykle pojawia się pod Twoją domeną w ciągu godziny, ale może to potrwać do 48 godzin." },
    ],
    includedTitle: "W cenie",
    included: ["Działa z www i bez www", "Bezpieczne połączenie https, odnawiane automatycznie", "Adres StacksGPT przekierowuje na Twoją domenę", "Domenę możesz usunąć lub zmienić w każdej chwili"],
    note: "Przy płatności rocznej jedna standardowa domena, na przykład .com, jest bezpłatna przez pierwszy rok; potem płacisz za jej coroczne odnowienie. Przy płatności miesięcznej kupujesz nazwę u dostawcy domen. W obu przypadkach należy do Ciebie.",
  },
  ar: {
    title: "موقعك على نطاقك الخاص",
    lead: "مع Starter وPro يجدك العملاء على عنوان مثل \u2066www.yourbusiness.com\u2069 بدلًا من \u2066yourbusiness.stacksgpt.com\u2069.",
    steps: [
      { title: "اختر اسمًا", text: "لديك نطاق بالفعل؟ استخدمه. وإن لم يكن لديك، فابحث في StacksGPT عن الأسماء المتاحة، ثم اشترِ أحدها من أي مزوّد نطاقات." },
      { title: "اربطه", text: "اكتب نطاقك في StacksGPT، وسنعرض لك السجلات التي تنسخها إلى إعدادات مزوّد النطاق بالضبط." },
      { title: "ونتولى نحن الباقي", text: "يظهر موقعك على نطاقك عادةً خلال ساعة، وقد يستغرق الأمر حتى 48 ساعة." },
    ],
    includedTitle: "يشمل ذلك",
    included: ["يعمل مع www وبدونها", "اتصال https آمن يتجدد تلقائيًا", "عنوان StacksGPT يحوّل الزوار إلى نطاقك", "يمكنك إزالة النطاق أو تغييره في أي وقت"],
    note: "عند الدفع سنويًا تحصل على اسم نطاق عادي واحد، مثل ‎.com، مجانًا في سنته الأولى، ثم تدفع تجديده السنوي. وفي الخطط الشهرية تشتري الاسم من مزوّد نطاقات. وفي الحالتين يبقى ملكًا لك.",
  },
};
