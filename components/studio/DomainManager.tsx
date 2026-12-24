"use client";

import { useState, useTransition } from "react";
import { checkDomainAction, connectDomainAction, removeDomainAction, type DomainResult, type DomainView } from "@/app/studio/sites/[id]/domain/actions";
import { useI18n } from "./I18n";
import { Icon } from "@/components/ui/Icon";

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="st-icon-btn"
      title={t.domain.copy}
      aria-label={t.domain.copyValue.replace("{text}", text)}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      <Icon name={done ? "check" : "copy"} size={16} />
    </button>
  );
}

export function DomainManager({ siteId, initial, notice, published }: { siteId: string; initial: DomainView | null; notice?: string; published: boolean }) {
  const [view, setView] = useState<DomainView | null>(initial);
  const [input, setInput] = useState("");
  const [pending, start] = useTransition();
  const { t: all, msg, count } = useI18n();
  const t = all.domain;
  const [error, setError] = useState<string | null>(notice ? msg(notice) : null);

  const run = (fn: () => Promise<DomainResult>) =>
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        setError(msg(result.message));
        return;
      }
      setError(result.notice ? msg(result.notice) : null);
      setView(result.view);
    });

  if (!view) {
    return (
      <form
        className="st-card st-dom-card"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => connectDomainAction(siteId, input));
        }}
      >
        <label className="st-field">
          <span>{t.yourDomain}</span>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="www.yourbusiness.com"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </label>
        <p className="st-hint">
          {t.providerHint}
        </p>
        {error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}
        <button className="st-btn" disabled={pending}>
          {pending ? t.connecting : t.connect}
        </button>
      </form>
    );
  }

  return (
    <div className="st-card st-dom-card">
      <div className="st-dom-head">
        <p className="st-dom-name">{view.domain}</p>
        {view.live ? (
          <span className="st-badge is-live">
            <span className="st-dot" />
            {t.working}
          </span>
        ) : (
          <span className="st-badge">{t.waiting}</span>
        )}
      </div>

      {view.live ? (
        <p>
          {published ? (
            <>
              {t.nowAt}{" "}
              <a href={`https://${view.domain}`} target="_blank" rel="noopener noreferrer">
                https://{view.domain}
              </a>
              {t.nowAtAfter}
            </>
          ) : (
            <>{t.ready}</>
          )}
        </p>
      ) : (
        <>
          <p>
            {count(view.records.length + view.verification.length, t.addRecords)}
          </p>
          <table className="st-dom-table">
            <thead>
              <tr>
                <th>{t.type}</th>
                <th>{t.name}</th>
                <th>{t.value}</th>
              </tr>
            </thead>
            <tbody>
              {[...view.records, ...view.verification.map((v) => ({ type: v.type, name: v.domain, value: v.value }))].map((r) => (
                <tr key={`${r.type}-${r.name}-${r.value}`}>
                  <td>{r.type}</td>
                  <td>
                    <code>{r.name}</code>
                  </td>
                  <td>
                    <code>{r.value}</code>
                    <CopyButton text={r.value} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="st-hint">
            {t.timing} {view.configured ? t.looksRight : ""}
          </p>
        </>
      )}

      {error && (
        <p className="st-error" role="alert">
          {error}
        </p>
      )}
      <div className="st-dom-actions">
        {!view.live && (
          <button type="button" className="st-btn" disabled={pending} onClick={() => run(() => checkDomainAction(siteId))}>
            {pending ? t.checking : t.checkAgain}
          </button>
        )}
        <button
          type="button"
          className="st-btn st-btn-ghost"
          disabled={pending}
          onClick={() => {
            if (confirm(t.stopConfirm.replace("{domain}", view.domain))) run(() => removeDomainAction(siteId));
          }}
        >
          {t.remove}
        </button>
      </div>
    </div>
  );
}
