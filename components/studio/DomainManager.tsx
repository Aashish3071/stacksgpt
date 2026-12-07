"use client";

import { useState, useTransition } from "react";
import { checkDomainAction, connectDomainAction, removeDomainAction, type DomainResult, type DomainView } from "@/app/studio/sites/[id]/domain/actions";
import { Icon } from "@/components/ui/Icon";

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="st-icon-btn"
      title="Copy"
      aria-label={`Copy ${text}`}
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

export function DomainManager({ siteId, initial, published }: { siteId: string; initial: DomainView | null; published: boolean }) {
  const [view, setView] = useState<DomainView | null>(initial);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<DomainResult>) =>
    start(async () => {
      const result = await fn();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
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
          <span>Your domain</span>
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
          Enter a domain you have bought from a domain provider (such as GoDaddy, Namecheap, Squarespace, Cloudflare or your local
          provider). We recommend the www form, for example www.yourbusiness.com.
        </p>
        {error && (
          <p className="st-error" role="alert">
            {error}
          </p>
        )}
        <button className="st-btn" disabled={pending}>
          {pending ? "Connecting…" : "Connect domain"}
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
            Working
          </span>
        ) : (
          <span className="st-badge">Waiting for your domain settings</span>
        )}
      </div>

      {view.live ? (
        <p>
          {published ? (
            <>
              Your website is now at{" "}
              <a href={`https://${view.domain}`} target="_blank" rel="noopener noreferrer">
                https://{view.domain}
              </a>
              . It has a secure (https) certificate, which renews by itself. Your StacksGPT address forwards visitors there.
            </>
          ) : (
            <>Your domain is ready. It will show your website as soon as you publish it.</>
          )}
        </p>
      ) : (
        <>
          <p>
            Sign in at your domain provider, open the DNS settings for your domain and add {view.records.length + view.verification.length === 1 ? "this record" : "these records"}.
            Remove any other A or CNAME record with the same name.
          </p>
          <table className="st-dom-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Name</th>
                <th>Value</th>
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
            Changes usually work within an hour, but can take up to 48 hours. We set up a secure (https) certificate automatically once
            they do. {view.configured ? "Your records look right; we are finishing the setup." : ""}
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
            {pending ? "Checking…" : "Check again"}
          </button>
        )}
        <button
          type="button"
          className="st-btn st-btn-ghost"
          disabled={pending}
          onClick={() => {
            if (confirm(`Stop using ${view.domain} for this website?`)) run(() => removeDomainAction(siteId));
          }}
        >
          Remove domain
        </button>
      </div>
    </div>
  );
}
