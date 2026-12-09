"use client";

import { useState } from "react";
import { sendHelpAction } from "@/app/studio/help/actions";
import { HELP_TOPICS, type HelpTopic } from "@/app/studio/help/topics";
import { useI18n } from "./I18n";

/** The Studio's help form: the request is emailed to support with the owner's address as reply-to. */
export function HelpForm({ sites, initialSite, contactEmail }: { sites: { id: string; name: string }[]; initialSite: string; contactEmail: string }) {
  const { t: all } = useI18n();
  const t = all.help;
  const [topic, setTopic] = useState<HelpTopic>("design");
  const [site, setSite] = useState(initialSite || (sites.length === 1 ? sites[0].id : ""));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) return <p className="st-card st-dom-card st-help-sent" role="status">{t.sent}</p>;

  return (
    <form
      className="st-card st-acct-card st-help-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const result = await sendHelpAction(topic, message, site).catch(() => ({ ok: false as const, error: "failed" as const }));
        setBusy(false);
        if (result.ok) setSent(true);
        else setError(t[result.error].replace("{email}", contactEmail));
      }}
    >
      <label>
        <span>{t.topic}</span>
        <select value={topic} onChange={(e) => setTopic(e.target.value as HelpTopic)}>
          {HELP_TOPICS.map((k) => (
            <option key={k} value={k}>
              {t.topics[k]}
            </option>
          ))}
        </select>
      </label>
      {sites.length > 0 && (
        <label>
          <span>{t.site}</span>
          <select value={site} onChange={(e) => setSite(e.target.value)}>
            <option value="">{t.noSite}</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        <span>{t.message}</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={6} maxLength={5000} required placeholder={t.placeholder} />
      </label>
      {error && (
        <p className="pub-error" role="alert">
          {error}
        </p>
      )}
      <p>
        <button className="st-btn" disabled={busy}>
          {busy ? t.sending : t.send}
        </button>
      </p>
    </form>
  );
}
