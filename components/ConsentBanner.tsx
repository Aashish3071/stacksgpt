"use client";

import Link from "next/link";
import { useState } from "react";
import { CONSENT_COOKIE } from "@/lib/consent";

const TEXT: Record<string, { text: string; accept: string; decline: string; more: string }> = {
  en: { text: "We use cookies to measure how StacksGPT is used and to improve it. Say yes or no. Your website visitors are never tracked.", accept: "Accept", decline: "Decline", more: "Privacy policy" },
  de: { text: "Wir nutzen Cookies, um zu messen, wie StacksGPT genutzt wird, und es zu verbessern. Ja oder nein? Besucher Ihrer Website werden nie getrackt.", accept: "Akzeptieren", decline: "Ablehnen", more: "Datenschutz" },
  fr: { text: "Nous utilisons des cookies pour mesurer l’usage de StacksGPT et l’améliorer. Oui ou non ? Les visiteurs de votre site ne sont jamais suivis.", accept: "Accepter", decline: "Refuser", more: "Confidentialité" },
  es: { text: "Usamos cookies para medir cómo se usa StacksGPT y mejorarlo. Diga sí o no. Los visitantes de su sitio web nunca son rastreados.", accept: "Aceptar", decline: "Rechazar", more: "Privacidad" },
  it: { text: "Usiamo i cookie per misurare come viene usato StacksGPT e migliorarlo. Sì o no? I visitatori del suo sito non vengono mai tracciati.", accept: "Accetta", decline: "Rifiuta", more: "Privacy" },
  nl: { text: "We gebruiken cookies om te meten hoe StacksGPT wordt gebruikt en het te verbeteren. Ja of nee? Bezoekers van uw website worden nooit gevolgd.", accept: "Accepteren", decline: "Weigeren", more: "Privacy" },
  pl: { text: "Używamy plików cookie, aby mierzyć, jak używany jest StacksGPT, i go ulepszać. Tak czy nie? Odwiedzający Twoją stronę nigdy nie są śledzeni.", accept: "Akceptuję", decline: "Odrzucam", more: "Prywatność" },
  pt: { text: "Usamos cookies para medir como o StacksGPT é usado e melhorá-lo. Sim ou não? Os visitantes do seu site nunca são rastreados.", accept: "Aceitar", decline: "Recusar", more: "Privacidade" },
  ar: { text: "نستخدم ملفات تعريف الارتباط لقياس استخدام StacksGPT وتحسينه. وافق أو ارفض. زوار موقعك لا يُتتبَّعون أبدًا.", accept: "موافق", decline: "رفض", more: "الخصوصية" },
};

/**
 * Asks visitors from the EU, UK and Switzerland before analytics and ad tags
 * run. The choice is kept for a year; accepting reloads the page so the tags
 * start, declining just closes the bar.
 */
export function ConsentBanner({ lang }: { lang: string }) {
  const [open, setOpen] = useState(true);
  const t = TEXT[lang] ?? TEXT.en;
  if (!open) return null;
  const choose = (value: "yes" | "no") => {
    document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    setOpen(false);
    if (value === "yes") location.reload();
  };
  const button = { font: "inherit", cursor: "pointer", padding: "8px 16px", borderRadius: 999, border: "1px solid #5740b3" } as const;
  return (
    <div
      role="dialog"
      aria-label="Cookies"
      style={{ position: "fixed", left: 12, right: 12, bottom: 12, zIndex: 2147483000, maxWidth: 720, margin: "0 auto", padding: "14px 16px", background: "#fff", color: "#262238", border: "1px solid #dedbe7", borderRadius: 14, boxShadow: "0 8px 30px rgba(0,0,0,.18)", font: "14px/1.45 system-ui, sans-serif", display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}
    >
      <p style={{ margin: 0, flex: "1 1 260px" }}>
        {t.text} <Link href="/privacy" style={{ color: "#5740b3" }}>{t.more}</Link>
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" onClick={() => choose("no")} style={{ ...button, background: "#fff", color: "#5740b3" }}>{t.decline}</button>
        <button type="button" onClick={() => choose("yes")} style={{ ...button, background: "#5740b3", color: "#fff" }}>{t.accept}</button>
      </div>
    </div>
  );
}
