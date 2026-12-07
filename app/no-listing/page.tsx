import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DocPage } from "@/components/marketing/Shell";
import type { UiLocale } from "@/lib/i18n/locales";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "../site";

const TITLE: Record<UiLocale, string> = {
  en: "No Google listing yet?",
  de: "Noch kein Google-Eintrag?",
  fr: "Pas encore de fiche Google ?",
  es: "¿Todavía no tiene ficha en Google?",
};

const DESCRIPTION: Record<UiLocale, string> = {
  en: "How to put your business on Google Maps with a free Business Profile, what to do if you work from home or visit customers, and when to come back.",
  de: "So tragen Sie Ihr Unternehmen mit einem kostenlosen Unternehmensprofil in Google Maps ein, auch wenn Sie von zu Hause arbeiten oder zu Kunden fahren.",
  fr: "Comment ajouter votre entreprise sur Google Maps avec un profil gratuit, même si vous travaillez à domicile ou chez vos clients, et quand revenir.",
  es: "Cómo poner su negocio en Google Maps con un Perfil de Empresa gratuito, también si trabaja desde casa o se desplaza a sus clientes, y cuándo volver.",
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
      <Link href="/studio/new">Build my website</Link>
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
      <Link href="/studio/new">Meine Website erstellen</Link>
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
      <Link href="/studio/new">Créer mon site</Link>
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
      <Link href="/studio/new">Crear mi sitio web</Link>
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
