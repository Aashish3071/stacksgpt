import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DocPage } from "@/components/marketing/Shell";
import type { UiLocale } from "@/lib/i18n/locales";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "../site";
import { BuilderLink } from "@/components/marketing/BuilderLink";

const TITLE: Record<UiLocale, string> = {
  en: "No Google listing yet?",
  de: "Noch kein Google-Eintrag?",
  fr: "Pas encore de fiche Google ?",
  es: "¿Todavía no tiene ficha en Google?",
  it: "Non ha ancora una scheda Google?",
  nl: "Nog geen Google-vermelding?",
  pt: "Ainda não tem ficha no Google?",
  pl: "Nie masz jeszcze wizytówki Google?",
  ar: "ليس لنشاطك صفحة على Google بعد؟",
};

const DESCRIPTION: Record<UiLocale, string> = {
  en: "How to put your business on Google Maps with a free Business Profile, what to do if you work from home or visit customers, and when to come back.",
  de: "So tragen Sie Ihr Unternehmen mit einem kostenlosen Unternehmensprofil in Google Maps ein, auch wenn Sie von zu Hause arbeiten oder zu Kunden fahren.",
  fr: "Comment ajouter votre entreprise sur Google Maps avec un profil gratuit, même si vous travaillez à domicile ou chez vos clients, et quand revenir.",
  es: "Cómo poner su negocio en Google Maps con un Perfil de Empresa gratuito, también si trabaja desde casa o se desplaza a sus clientes, y cuándo volver.",
  it: "Come inserire la Sua attività su Google Maps con un Profilo dell’attività gratuito, anche se lavora da casa o va dai clienti, e quando tornare qui.",
  nl: "Zo zet u uw bedrijf op Google Maps met een gratis Bedrijfsprofiel, ook als u vanuit huis werkt of bij klanten langsgaat, en wanneer u terugkomt.",
  pt: "Como colocar a sua empresa no Google Maps com um Perfil da Empresa gratuito, mesmo que trabalhe em casa ou vá ter com os clientes, e quando voltar.",
  pl: "Jak dodać firmę do Map Google z bezpłatnym Profilem Firmy, także jeśli pracujesz z domu lub dojeżdżasz do klientów, i kiedy tu wrócić.",
  ar: "طريقة إضافة نشاطك التجاري إلى خرائط Google عبر ملف نشاط تجاري مجاني، حتى لو كان عملك من المنزل أو في أماكن العملاء، وموعد العودة إلى هنا.",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: `${TITLE[locale]} | StacksGPT`,
    description: DESCRIPTION[locale],
    alternates: { canonical: siteUrl("/no-listing") },
  };
}

/** The help text in each language. Shown in the visitor's language at the same address. */
const BODY: Record<UiLocale, ReactNode> = {
  en: (
    <>
    <p>
      StacksGPT builds your website from your business’s listing on Google Maps. If your business is not on Google Maps yet, you can
      add it with a free Google Business Profile. It also helps people find you in Google Search and Maps.
    </p>

    <h2>1. Check that you are not already listed</h2>
    <p>
      Search for your business name and town on <a href="https://www.google.com/maps">Google Maps</a>. Customers or Google sometimes
      add a business before its owner does. If you find it, open it and choose <b>Own this business?</b> or <b>Claim this business</b>{" "}
      to manage it.
    </p>

    <h2>2. Create your Business Profile</h2>
    <ol>
      <li>
        Go to <a href="https://www.google.com/business/">google.com/business</a> and sign in with a Google account you will keep using
        for the business.
      </li>
      <li>Enter your business name and choose the category that fits best, such as “Dentist” or “Interior designer”.</li>
      <li>Add the address where customers visit you, or the areas you serve if you go to them.</li>
      <li>Add your phone number and opening hours, so they can appear on your website too.</li>
    </ol>
    <p>
      Google’s own guide has the details: <a href="https://support.google.com/business/answer/2911778">Add or claim your Business Profile</a>.
    </p>

    <h2>3. Verify it</h2>
    <p>
      Google asks you to prove that the business is yours, for example by phone, email or a short video. Until it is verified, your
      listing may not show on Google Maps. Verification can take a few days. See{" "}
      <a href="https://support.google.com/business/answer/7107242">how verification works</a>.
    </p>

    <h2>4. Make it worth showing</h2>
    <ul>
      <li>Add a few clear photos of the outside, the inside and your work.</li>
      <li>Write a short description of what you do.</li>
      <li>Ask happy customers to leave a review.</li>
    </ul>
    <p>Everything you add on Google appears on your StacksGPT website automatically, and stays up to date when you change it there.</p>

    <h2>Working from home or visiting customers?</h2>
    <p>
      You can still have a profile. Choose that you serve customers at their location, list the areas you cover, and hide your home
      address.
    </p>

    <h2>When your listing is live</h2>
    <p>
      Find your business on Google Maps, choose <b>Share</b>, copy the link and paste it into StacksGPT. You can also type your
      business name and town.
    </p>
    <p>
      <BuilderLink href="/studio/new">Build my website</BuilderLink>
    </p>
    </>
  ),
  de: (
    <>
    <p>
      StacksGPT erstellt Ihre Website aus dem Eintrag Ihres Unternehmens in Google Maps. Wenn Ihr Unternehmen noch nicht in Google
      Maps zu finden ist, können Sie es mit einem kostenlosen Google Unternehmensprofil eintragen. So finden Kunden Sie auch in der
      Google-Suche und in Maps.
    </p>

    <h2>1. Prüfen Sie, ob Sie schon eingetragen sind</h2>
    <p>
      Suchen Sie in <a href="https://www.google.com/maps">Google Maps</a> nach Ihrem Firmennamen und Ort. Manchmal legen Kunden oder
      Google einen Eintrag an, bevor der Inhaber es tut. Wenn Sie ihn finden, öffnen Sie ihn und wählen Sie die Option, mit der Sie
      das Unternehmen als Inhaber beanspruchen.
    </p>

    <h2>2. Erstellen Sie Ihr Unternehmensprofil</h2>
    <ol>
      <li>
        Rufen Sie <a href="https://www.google.com/business/">google.com/business</a> auf und melden Sie sich mit einem Google-Konto
        an, das Sie dauerhaft für Ihr Unternehmen nutzen.
      </li>
      <li>Geben Sie Ihren Firmennamen ein und wählen Sie die passende Kategorie, zum Beispiel „Zahnarzt“ oder „Innenarchitekt“.</li>
      <li>Tragen Sie die Adresse ein, an der Kunden Sie besuchen, oder die Gebiete, in denen Sie zu Kunden fahren.</li>
      <li>Ergänzen Sie Telefonnummer und Öffnungszeiten, damit sie auch auf Ihrer Website erscheinen.</li>
    </ol>
    <p>
      Details finden Sie in der Anleitung von Google:{" "}
      <a href="https://support.google.com/business/answer/2911778?hl=de">Unternehmensprofil hinzufügen oder beanspruchen</a>.
    </p>

    <h2>3. Lassen Sie es bestätigen</h2>
    <p>
      Google bittet Sie nachzuweisen, dass das Unternehmen Ihnen gehört, zum Beispiel per Telefon, E-Mail oder kurzem Video. Bis zur
      Bestätigung erscheint Ihr Eintrag eventuell nicht in Google Maps. Das kann einige Tage dauern. Lesen Sie,{" "}
      <a href="https://support.google.com/business/answer/7107242?hl=de">wie die Bestätigung funktioniert</a>.
    </p>

    <h2>4. Machen Sie ihn sehenswert</h2>
    <ul>
      <li>Fügen Sie einige gute Fotos von außen, von innen und von Ihrer Arbeit hinzu.</li>
      <li>Schreiben Sie eine kurze Beschreibung Ihrer Tätigkeit.</li>
      <li>Bitten Sie zufriedene Kunden um eine Bewertung.</li>
    </ul>
    <p>
      Alles, was Sie bei Google ergänzen, erscheint automatisch auf Ihrer StacksGPT-Website und bleibt aktuell, wenn Sie es dort
      ändern.
    </p>

    <h2>Sie arbeiten von zu Hause oder fahren zu Kunden?</h2>
    <p>
      Auch dann können Sie ein Profil anlegen. Geben Sie an, dass Sie Kunden vor Ort bedienen, nennen Sie Ihr Einsatzgebiet und
      blenden Sie Ihre Privatadresse aus.
    </p>

    <h2>Wenn Ihr Eintrag online ist</h2>
    <p>
      Suchen Sie Ihr Unternehmen in Google Maps, wählen Sie <b>Teilen</b>, kopieren Sie den Link und fügen Sie ihn in StacksGPT ein.
      Sie können auch einfach Firmenname und Ort eingeben.
    </p>
    <p>
      <BuilderLink href="/studio/new">Meine Website erstellen</BuilderLink>
    </p>
    </>
  ),
  fr: (
    <>
    <p>
      StacksGPT crée votre site web à partir de la fiche de votre entreprise sur Google Maps. Si votre entreprise n’est pas encore
      sur Google Maps, vous pouvez l’ajouter gratuitement en créant un profil d’entreprise Google. Il aide aussi vos clients à vous
      trouver dans la recherche Google et dans Maps.
    </p>

    <h2>1. Vérifiez que vous n’êtes pas déjà référencé</h2>
    <p>
      Recherchez le nom de votre entreprise et votre ville sur <a href="https://www.google.com/maps">Google Maps</a>. Il arrive que
      des clients ou Google ajoutent une entreprise avant son propriétaire. Si vous la trouvez, ouvrez la fiche et choisissez
      l’option qui vous permet de la revendiquer en tant que propriétaire.
    </p>

    <h2>2. Créez votre profil d’entreprise</h2>
    <ol>
      <li>
        Rendez-vous sur <a href="https://www.google.com/business/">google.com/business</a> et connectez-vous avec un compte Google
        que vous garderez pour votre entreprise.
      </li>
      <li>Saisissez le nom de votre entreprise et choisissez la catégorie la plus adaptée, par exemple « Dentiste » ou « Architecte d’intérieur ».</li>
      <li>Ajoutez l’adresse où vos clients viennent vous voir, ou les zones où vous vous déplacez.</li>
      <li>Ajoutez votre numéro de téléphone et vos horaires, pour qu’ils apparaissent aussi sur votre site.</li>
    </ol>
    <p>
      Le guide de Google donne tous les détails :{" "}
      <a href="https://support.google.com/business/answer/2911778?hl=fr">Ajouter ou revendiquer votre profil d’entreprise</a>.
    </p>

    <h2>3. Faites-le valider</h2>
    <p>
      Google vous demande de prouver que l’entreprise vous appartient, par exemple par téléphone, par e-mail ou par une courte vidéo.
      Tant que la validation n’est pas faite, votre fiche peut ne pas apparaître sur Google Maps. Cela peut prendre quelques jours.
      Découvrez <a href="https://support.google.com/business/answer/7107242?hl=fr">comment fonctionne la validation</a>.
    </p>

    <h2>4. Soignez votre fiche</h2>
    <ul>
      <li>Ajoutez quelques photos nettes de l’extérieur, de l’intérieur et de votre travail.</li>
      <li>Rédigez une courte description de votre activité.</li>
      <li>Demandez à vos clients satisfaits de laisser un avis.</li>
    </ul>
    <p>
      Tout ce que vous ajoutez sur Google apparaît automatiquement sur votre site StacksGPT et reste à jour quand vous le modifiez.
    </p>

    <h2>Vous travaillez à domicile ou chez vos clients ?</h2>
    <p>
      Vous pouvez quand même avoir un profil. Indiquez que vous vous déplacez chez vos clients, listez les zones que vous couvrez et
      masquez votre adresse personnelle.
    </p>

    <h2>Quand votre fiche est en ligne</h2>
    <p>
      Trouvez votre entreprise sur Google Maps, choisissez <b>Partager</b>, copiez le lien et collez-le dans StacksGPT. Vous pouvez
      aussi saisir le nom de votre entreprise et votre ville.
    </p>
    <p>
      <BuilderLink href="/studio/new">Créer mon site</BuilderLink>
    </p>
    </>
  ),
  es: (
    <>
    <p>
      StacksGPT crea su sitio web a partir de la ficha de su negocio en Google Maps. Si su negocio todavía no está en Google Maps,
      puede añadirlo con un Perfil de Empresa de Google gratuito. Además, ayuda a que le encuentren en la Búsqueda de Google y en
      Maps.
    </p>

    <h2>1. Compruebe que no aparece ya</h2>
    <p>
      Busque el nombre de su negocio y su ciudad en <a href="https://www.google.com/maps">Google Maps</a>. A veces los clientes o
      Google añaden un negocio antes que su propietario. Si lo encuentra, ábralo y elija la opción para reclamarlo como propietario.
    </p>

    <h2>2. Cree su Perfil de Empresa</h2>
    <ol>
      <li>
        Vaya a <a href="https://www.google.com/business/">google.com/business</a> e inicie sesión con una cuenta de Google que vaya a
        seguir usando para el negocio.
      </li>
      <li>Escriba el nombre de su negocio y elija la categoría que mejor encaje, por ejemplo «Dentista» o «Interiorista».</li>
      <li>Añada la dirección donde le visitan los clientes, o las zonas que atiende si es usted quien se desplaza.</li>
      <li>Añada su teléfono y su horario, para que aparezcan también en su sitio web.</li>
    </ol>
    <p>
      La guía de Google tiene todos los detalles:{" "}
      <a href="https://support.google.com/business/answer/2911778?hl=es">Añadir o reclamar su Perfil de Empresa</a>.
    </p>

    <h2>3. Verifíquelo</h2>
    <p>
      Google le pedirá que demuestre que el negocio es suyo, por ejemplo por teléfono, correo electrónico o un vídeo corto. Hasta que
      esté verificado, puede que su ficha no aparezca en Google Maps. La verificación puede tardar unos días. Consulte{" "}
      <a href="https://support.google.com/business/answer/7107242?hl=es">cómo funciona la verificación</a>.
    </p>

    <h2>4. Haga que merezca la pena verla</h2>
    <ul>
      <li>Añada algunas fotos nítidas del exterior, del interior y de su trabajo.</li>
      <li>Escriba una breve descripción de lo que hace.</li>
      <li>Pida a sus clientes satisfechos que dejen una reseña.</li>
    </ul>
    <p>
      Todo lo que añada en Google aparece automáticamente en su sitio web de StacksGPT y se mantiene al día cuando lo cambia allí.
    </p>

    <h2>¿Trabaja desde casa o se desplaza a sus clientes?</h2>
    <p>
      También puede tener un perfil. Indique que atiende a los clientes en su ubicación, enumere las zonas que cubre y oculte la
      dirección de su casa.
    </p>

    <h2>Cuando su ficha esté publicada</h2>
    <p>
      Busque su negocio en Google Maps, elija <b>Compartir</b>, copie el enlace y péguelo en StacksGPT. También puede escribir el
      nombre de su negocio y su ciudad.
    </p>
    <p>
      <BuilderLink href="/studio/new">Crear mi sitio web</BuilderLink>
    </p>
    </>
  ),
  it: (
    <>
      <p>StacksGPT crea il Suo sito dalla scheda della Sua attività su Google Maps. Se la Sua attività non è ancora su Google Maps, può aggiungerla con un Profilo dell’attività gratuito. Aiuta anche le persone a trovarLa nella Ricerca Google e su Maps.</p>

      <h2>1. Controlli di non essere già presente</h2>
      <p>Cerchi il nome della Sua attività e la città su <a href="https://www.google.com/maps">Google Maps</a>. A volte clienti o Google aggiungono un’attività prima del titolare. Se la trova, la apra e scelga l’opzione per rivendicarla come titolare.</p>

      <h2>2. Crei il Suo Profilo dell’attività</h2>
      <ol>
        <li>Vada su <a href="https://www.google.com/business/">google.com/business</a> e acceda con un account Google che userà a lungo per l’attività.</li>
        <li>Inserisca il nome dell’attività e scelga la categoria più adatta, ad esempio «Dentista» o «Interior designer».</li>
        <li>Aggiunga l’indirizzo dove i clienti La visitano, o le zone che serve se va Lei da loro.</li>
        <li>Aggiunga telefono e orari, così compariranno anche sul Suo sito.</li>
      </ol>
      <p>
        La guida di Google ha tutti i dettagli:{" "}
        <a href="https://support.google.com/business/answer/2911778?hl=it">Aggiungere o rivendicare il Profilo dell’attività</a>.
      </p>

      <h2>3. Lo faccia verificare</h2>
      <p>
        Google Le chiede di dimostrare che l’attività è Sua, ad esempio per telefono, email o con un breve video. Finché non è verificata, la scheda potrebbe non comparire su Google Maps. Possono servire alcuni giorni. Scopra{" "}
        <a href="https://support.google.com/business/answer/7107242?hl=it">come funziona la verifica</a>.
      </p>

      <h2>4. La renda interessante</h2>
      <ul>
        <li>Aggiunga alcune foto nitide dell’esterno, dell’interno e del Suo lavoro.</li>
        <li>Scriva una breve descrizione di ciò che fa.</li>
        <li>Chieda ai clienti soddisfatti di lasciare una recensione.</li>
      </ul>
      <p>Tutto ciò che aggiunge su Google compare automaticamente sul Suo sito StacksGPT e resta aggiornato quando lo modifica lì.</p>

      <h2>Lavora da casa o va dai clienti?</h2>
      <p>Può comunque avere un profilo. Indichi che serve i clienti presso di loro, elenchi le zone che copre e nasconda l’indirizzo di casa.</p>

      <h2>Quando la scheda è online</h2>
      <p>
        Trovi la Sua attività su Google Maps, scelga <b>Condividi</b>, copi il link e lo incolli in StacksGPT. Può anche scrivere il nome dell’attività e la città.
      </p>
      <p>
        <BuilderLink href="/studio/new">Crea il mio sito</BuilderLink>
      </p>
    </>
  ),
  nl: (
    <>
      <p>StacksGPT maakt uw website van de vermelding van uw bedrijf in Google Maps. Staat uw bedrijf nog niet op Google Maps, dan kunt u het toevoegen met een gratis Google Bedrijfsprofiel. Daarmee vinden mensen u ook in Google Zoeken en Maps.</p>

      <h2>1. Controleer of u er al op staat</h2>
      <p>Zoek uw bedrijfsnaam en plaats op <a href="https://www.google.com/maps">Google Maps</a>. Soms voegen klanten of Google een bedrijf toe voordat de eigenaar dat doet. Vindt u het, open het dan en kies de optie om het als eigenaar te claimen.</p>

      <h2>2. Maak uw Bedrijfsprofiel</h2>
      <ol>
        <li>Ga naar <a href="https://www.google.com/business/">google.com/business</a> en log in met een Google-account dat u voor het bedrijf blijft gebruiken.</li>
        <li>Vul uw bedrijfsnaam in en kies de categorie die het best past, zoals “Tandarts” of “Interieurontwerper”.</li>
        <li>Voeg het adres toe waar klanten u bezoeken, of de regio’s waar u naar klanten gaat.</li>
        <li>Voeg uw telefoonnummer en openingstijden toe, zodat die ook op uw website komen.</li>
      </ol>
      <p>
        De handleiding van Google geeft alle details:{" "}
        <a href="https://support.google.com/business/answer/2911778?hl=nl">Uw Bedrijfsprofiel toevoegen of claimen</a>.
      </p>

      <h2>3. Laat het verifiëren</h2>
      <p>
        Google vraagt u te bewijzen dat het bedrijf van u is, bijvoorbeeld via telefoon, e-mail of een korte video. Tot het geverifieerd is, staat uw vermelding misschien niet op Google Maps. Dat kan een paar dagen duren. Lees{" "}
        <a href="https://support.google.com/business/answer/7107242?hl=nl">hoe verificatie werkt</a>.
      </p>

      <h2>4. Maak het de moeite waard</h2>
      <ul>
        <li>Voeg een paar duidelijke foto’s toe van buiten, binnen en van uw werk.</li>
        <li>Schrijf een korte beschrijving van wat u doet.</li>
        <li>Vraag tevreden klanten om een review.</li>
      </ul>
      <p>Alles wat u op Google toevoegt, verschijnt automatisch op uw StacksGPT-website en blijft actueel als u het daar wijzigt.</p>

      <h2>Werkt u vanuit huis of gaat u naar klanten?</h2>
      <p>Dan kunt u toch een profiel hebben. Geef aan dat u klanten op locatie bedient, noem de regio’s die u bedient en verberg uw huisadres.</p>

      <h2>Als uw vermelding live staat</h2>
      <p>
        Zoek uw bedrijf in Google Maps, kies <b>Delen</b>, kopieer de link en plak die in StacksGPT. U kunt ook uw bedrijfsnaam en plaats typen.
      </p>
      <p>
        <BuilderLink href="/studio/new">Maak mijn website</BuilderLink>
      </p>
    </>
  ),
  pt: (
    <>
      <p>O StacksGPT cria o seu site a partir da ficha da sua empresa no Google Maps. Se a sua empresa ainda não está no Google Maps, pode adicioná-la com um Perfil da Empresa gratuito no Google. Também ajuda as pessoas a encontrá-lo na Pesquisa Google e no Maps.</p>

      <h2>1. Confirme que ainda não aparece</h2>
      <p>Procure o nome da sua empresa e a cidade no <a href="https://www.google.com/maps">Google Maps</a>. Por vezes, clientes ou o Google adicionam uma empresa antes do proprietário. Se a encontrar, abra-a e escolha a opção para a reivindicar como proprietário.</p>

      <h2>2. Crie o seu Perfil da Empresa</h2>
      <ol>
        <li>Aceda a <a href="https://www.google.com/business/">google.com/business</a> e entre com uma conta Google que vá continuar a usar para a empresa.</li>
        <li>Escreva o nome da empresa e escolha a categoria mais adequada, por exemplo «Dentista» ou «Designer de interiores».</li>
        <li>Adicione a morada onde os clientes o visitam, ou as zonas que serve se for o próprio a deslocar-se.</li>
        <li>Adicione o telefone e o horário, para aparecerem também no seu site.</li>
      </ol>
      <p>
        O guia do Google tem todos os detalhes:{" "}
        <a href="https://support.google.com/business/answer/2911778?hl=pt-PT">Adicionar ou reivindicar o seu Perfil da Empresa</a>.
      </p>

      <h2>3. Faça a verificação</h2>
      <p>
        O Google pede-lhe que prove que a empresa é sua, por exemplo por telefone, email ou um vídeo curto. Até estar verificada, a ficha pode não aparecer no Google Maps. Pode demorar alguns dias. Veja{" "}
        <a href="https://support.google.com/business/answer/7107242?hl=pt-PT">como funciona a verificação</a>.
      </p>

      <h2>4. Torne-a apelativa</h2>
      <ul>
        <li>Adicione algumas fotos nítidas do exterior, do interior e do seu trabalho.</li>
        <li>Escreva uma descrição curta do que faz.</li>
        <li>Peça aos clientes satisfeitos que deixem uma avaliação.</li>
      </ul>
      <p>Tudo o que adicionar no Google aparece automaticamente no seu site StacksGPT e mantém-se atualizado quando o altera lá.</p>

      <h2>Trabalha em casa ou desloca-se aos clientes?</h2>
      <p>Pode ter um perfil na mesma. Indique que atende os clientes no local deles, liste as zonas que cobre e esconda a morada de casa.</p>

      <h2>Quando a sua ficha estiver online</h2>
      <p>
        Encontre a sua empresa no Google Maps, escolha <b>Partilhar</b>, copie o link e cole-o no StacksGPT. Também pode escrever o nome da empresa e a cidade.
      </p>
      <p>
        <BuilderLink href="/studio/new">Criar o meu site</BuilderLink>
      </p>
    </>
  ),
  pl: (
    <>
      <p>StacksGPT buduje Twoją stronę z wizytówki firmy w Mapach Google. Jeśli Twojej firmy nie ma jeszcze w Mapach Google, możesz ją dodać za pomocą bezpłatnego Profilu Firmy w Google. Pomaga on też klientom znaleźć Cię w wyszukiwarce i Mapach Google.</p>

      <h2>1. Sprawdź, czy Twoja firma już tam nie jest</h2>
      <p>Wyszukaj nazwę firmy i miejscowość w <a href="https://www.google.com/maps">Google Maps</a>. Czasem klienci lub Google dodają firmę, zanim zrobi to właściciel. Jeśli ją znajdziesz, otwórz wizytówkę i wybierz opcję przejęcia jej jako właściciel.</p>

      <h2>2. Utwórz Profil Firmy</h2>
      <ol>
        <li>Wejdź na <a href="https://www.google.com/business/">google.com/business</a> i zaloguj się kontem Google, którego będziesz dalej używać dla firmy.</li>
        <li>Wpisz nazwę firmy i wybierz najlepiej pasującą kategorię, na przykład „Dentysta” lub „Projektant wnętrz”.</li>
        <li>Dodaj adres, pod którym przyjmujesz klientów, albo obszar, na którym do nich dojeżdżasz.</li>
        <li>Dodaj numer telefonu i godziny otwarcia, aby pojawiły się też na stronie.</li>
      </ol>
      <p>
        Szczegóły znajdziesz w przewodniku Google:{" "}
        <a href="https://support.google.com/business/answer/2911778?hl=pl">Dodawanie lub przejmowanie Profilu Firmy</a>.
      </p>

      <h2>3. Zweryfikuj profil</h2>
      <p>
        Google poprosi o potwierdzenie, że firma należy do Ciebie, na przykład telefonicznie, e-mailem lub krótkim filmem. Do czasu weryfikacji wizytówka może nie być widoczna w Mapach Google. Może to potrwać kilka dni. Zobacz,{" "}
        <a href="https://support.google.com/business/answer/7107242?hl=pl">jak działa weryfikacja</a>.
      </p>

      <h2>4. Zadbaj o wizytówkę</h2>
      <ul>
        <li>Dodaj kilka wyraźnych zdjęć z zewnątrz, ze środka i swojej pracy.</li>
        <li>Napisz krótki opis tego, czym się zajmujesz.</li>
        <li>Poproś zadowolonych klientów o opinię.</li>
      </ul>
      <p>Wszystko, co dodasz w Google, automatycznie pojawi się na Twojej stronie StacksGPT i będzie aktualne, gdy to tam zmienisz.</p>

      <h2>Pracujesz z domu albo dojeżdżasz do klientów?</h2>
      <p>Nadal możesz mieć profil. Zaznacz, że obsługujesz klientów u nich, wypisz obszar działania i ukryj adres domowy.</p>

      <h2>Gdy wizytówka będzie widoczna</h2>
      <p>
        Znajdź firmę w Mapach Google, wybierz <b>Udostępnij</b>, skopiuj link i wklej go w StacksGPT. Możesz też wpisać nazwę firmy i miejscowość.
      </p>
      <p>
        <BuilderLink href="/studio/new">Zbuduj moją stronę</BuilderLink>
      </p>
    </>
  ),
  ar: (
    <>
    <p>
      يبني StacksGPT موقعك الإلكتروني من صفحة نشاطك التجاري على خرائط Google. إذا لم يكن نشاطك على خرائط Google بعد، يمكنك
      إضافته من خلال ملف نشاط تجاري مجاني على Google. ويساعد هذا الملف الناس أيضًا في العثور عليك في بحث Google وخرائط Google.
    </p>

    <h2>1. تأكّد أولًا أن نشاطك غير مُدرج بالفعل</h2>
    <p>
      ابحث عن اسم نشاطك ومدينتك في <a href="https://www.google.com/maps">خرائط Google</a>. أحيانًا يضيف العملاء أو Google النشاط
      قبل أن يضيفه صاحبه. إذا وجدته، افتح صفحته واختر الخيار الذي يتيح لك المطالبة بملكيته لتتمكن من إدارته.
    </p>

    <h2>2. أنشئ ملف نشاطك التجاري</h2>
    <ol>
      <li>
        انتقل إلى <a href="https://www.google.com/business/">google.com/business</a> وسجّل الدخول بحساب Google ستواصل استخدامه
        للنشاط.
      </li>
      <li>أدخل اسم نشاطك واختر الفئة الأنسب له، مثل «طبيب أسنان» أو «مصمم ديكور داخلي».</li>
      <li>أضف العنوان الذي يزورك فيه العملاء، أو المناطق التي تخدمها إن كنت تذهب إليهم.</li>
      <li>أضف رقم هاتفك وساعات العمل، لتظهر على موقعك الإلكتروني أيضًا.</li>
    </ol>
    <p>
      تجد التفاصيل في دليل Google نفسه: <a href="https://support.google.com/business/answer/2911778?hl=ar">إضافة ملف نشاطك التجاري أو المطالبة بملكيته</a>.
    </p>

    <h2>3. أكمل التحقق من الملكية</h2>
    <p>
      تطلب منك Google إثبات أن النشاط ملكك، مثلًا عبر الهاتف أو البريد الإلكتروني أو فيديو قصير. وإلى أن يتم التحقق، قد لا تظهر
      صفحتك على خرائط Google. وقد يستغرق التحقق بضعة أيام. اطّلع على{" "}
      <a href="https://support.google.com/business/answer/7107242?hl=ar">طريقة عمل التحقق</a>.
    </p>

    <h2>4. اجعل صفحتك جديرة بالزيارة</h2>
    <ul>
      <li>أضف بعض الصور الواضحة للمكان من الخارج والداخل ولأعمالك.</li>
      <li>اكتب وصفًا قصيرًا لما تقدّمه.</li>
      <li>اطلب من عملائك الراضين كتابة مراجعة.</li>
    </ul>
    <p>كل ما تضيفه على Google يظهر تلقائيًا على موقعك في StacksGPT، ويبقى محدَّثًا عندما تغيّره هناك.</p>

    <h2>عملك من المنزل أو في أماكن العملاء؟</h2>
    <p>
      يظل بإمكانك إنشاء ملف. اختر أنك تخدم العملاء في أماكنهم، وحدّد المناطق التي تغطيها، وأخفِ عنوان منزلك.
    </p>

    <h2>بعد أن تظهر صفحة نشاطك</h2>
    <p>
      ابحث عن نشاطك على خرائط Google، واختر <b>مشاركة</b>، ثم انسخ الرابط والصقه في StacksGPT. يمكنك أيضًا كتابة اسم نشاطك
      ومدينتك.
    </p>
    <p>
      <BuilderLink href="/studio/new">إنشاء موقعي الإلكتروني</BuilderLink>
    </p>
    </>
  ),
};

export default async function NoListing() {
  const locale = await getLocale();
  return (
    <DocPage title={TITLE[locale]} locale={locale}>
      {BODY[locale]}
    </DocPage>
  );
}
