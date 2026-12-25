"use client";

import Link from "@/components/studio/StudioLink";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { deleteCheckAction, deleteSiteAction, renameSiteAction, type DeleteCheck } from "@/app/studio/actions";
import { Icon, type IconName } from "@/components/ui/Icon";
import { BillingPortalButton } from "./BillingPortalButton";
import { useI18n } from "./I18n";

/**
 * The "…" menu on a dashboard card: the site's pages (plan, stats, domain…),
 * a private Studio name, and deleting it. Nothing here edits the website's
 * content; that is always done by asking the AI in the editor.
 */

type Props = {
  siteId: string;
  /** The name shown in Studio: the owner's own label, else the Google name. */
  name: string;
  /** The owner's label, if they set one. */
  label: string | null;
  published: boolean;
  liveUrl: string | null;
  addressLabel: string | null;
};

/** Dialogs are put at the top of the Studio, outside the card, so the card's overflow and links do not get in the way. */
function Layer({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => setHost(document.querySelector(".st") ?? document.body), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!host) return null;
  return createPortal(
    <div className="ob-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="st-dialog" role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    host,
  );
}

export function SiteMenu({ siteId, name, label, published, liveUrl, addressLabel }: Props) {
  const { t: all } = useI18n();
  const t = all.siteMenu;
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const base = `/studio/sites/${siteId}`;
  const links: [string, IconName, string][] = [
    [`${base}/home`, "layout", t.home],
    [base, "chat", t.edit],
    [`${base}/plan`, "sliders", t.plan],
    [`${base}/stats`, "eye", t.stats],
    [`${base}/enquiries`, "mail", t.enquiries],
    [`${base}/directory`, "search", t.directory],
    [`${base}/domain`, "link", t.domain],
    [`${base}/languages`, "globe", t.languages],
  ];

  return (
    <div className={`st-site-menu ${open ? "is-open" : ""}`} ref={ref}>
      <button
        type="button"
        className="st-site-menu-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.open.replace("{name}", name)}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="dots" size={18} />
      </button>
      {open && (
        <div className="st-menu" role="menu">
          {links.map(([href, icon, text]) => (
            <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)}>
              <Icon name={icon} size={16} />
              {text}
            </Link>
          ))}
          {published && liveUrl && (
            <a href={liveUrl} target="_blank" rel="noopener noreferrer" role="menuitem" onClick={() => setOpen(false)}>
              <Icon name="external" size={16} />
              {t.viewLive}
            </a>
          )}
          <hr />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setDialog("rename");
            }}
          >
            <Icon name="pencil" size={16} />
            {t.rename}
          </button>
          <button
            type="button"
            role="menuitem"
            className="is-danger"
            onClick={() => {
              setOpen(false);
              setDialog("delete");
            }}
          >
            <Icon name="trash" size={16} />
            {t.delete}
          </button>
        </div>
      )}
      {dialog === "rename" && <RenameDialog siteId={siteId} label={label} name={name} onClose={() => setDialog(null)} />}
      {dialog === "delete" && (
        <DeleteSiteDialog siteId={siteId} name={name} addressLabel={published ? addressLabel : null} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

function RenameDialog({ siteId, label, name, onClose }: { siteId: string; label: string | null; name: string; onClose: () => void }) {
  const { t: all } = useI18n();
  const t = all.siteMenu;
  const [value, setValue] = useState(label ?? name);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(next: string) {
    setBusy(true);
    setFailed(false);
    const result = await renameSiteAction(siteId, next).catch(() => ({ ok: false }));
    if (result.ok) onClose();
    else {
      setBusy(false);
      setFailed(true);
    }
  }

  return (
    <Layer onClose={onClose}>
      <form
        className="st-dialog-body"
        onSubmit={(e) => {
          e.preventDefault();
          void save(value);
        }}
      >
        <h2>{t.renameTitle}</h2>
        <p className="st-dialog-lead">{t.renameLead}</p>
        <label className="st-field">
          <span>{t.renameLabel}</span>
          <input value={value} maxLength={60} autoFocus onChange={(e) => setValue(e.target.value)} />
        </label>
        {failed && (
          <p className="pub-error" role="alert">
            {t.failed}
          </p>
        )}
        <div className="st-dialog-actions">
          {label && (
            <button type="button" className="st-btn st-btn-ghost st-dialog-left" disabled={busy} onClick={() => void save("")}>
              {t.renameReset}
            </button>
          )}
          <button type="button" className="st-btn st-btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="st-btn" disabled={busy || !value.trim()}>
            {busy ? t.saving : t.save}
          </button>
        </div>
      </form>
    </Layer>
  );
}

/**
 * Deleting a site, from the dashboard or the editor's settings. Asks the
 * server first whether a Paddle subscription would keep charging; if so the
 * owner is sent to cancel it, and the site is not deleted.
 */
export function DeleteSiteDialog({ siteId, name, addressLabel, onClose }: { siteId: string; name: string; addressLabel: string | null; onClose: () => void }) {
  const { t: all, locale } = useI18n();
  const t = all.siteMenu;
  const word = all.account.deleteWord;
  const [check, setCheck] = useState<DeleteCheck | null>(null);
  const [error, setError] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setCheck(null);
    setError(false);
    deleteCheckAction(siteId)
      .then((c) => alive && setCheck(c))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [siteId, attempt]);

  const confirmed = typed.trim().toUpperCase() === word.toUpperCase() || typed.trim().toUpperCase() === "DELETE";
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(iso));

  async function remove() {
    setBusy(true);
    setError(false);
    try {
      // On success the server redirects to the dashboard.
      const result = await deleteSiteAction(siteId);
      if (!result) return;
      setCheck(result);
      setBusy(false);
    } catch (e) {
      // Deleted: the redirect also arrives here, once Next.js is already on its
      // way to the dashboard. Thrown on, it was only reported as an error.
      if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) return;
      setBusy(false);
      setError(true);
    }
  }

  let body: ReactNode;
  if (!check && !error) {
    body = <p className="st-dialog-lead">{t.checking}</p>;
  } else if (!check) {
    body = (
      <>
        <p className="pub-error" role="alert">
          {t.blockedUnknown}
        </p>
        <div className="st-dialog-actions">
          <button type="button" className="st-btn" onClick={() => setAttempt((n) => n + 1)}>
            {t.tryAgain}
          </button>
        </div>
      </>
    );
  } else if (check && !check.ok && check.reason !== "missing") {
    body = (
      <>
        {check.reason === "renews" && (
          <h3 className="st-dialog-warn">
            <Icon name="lock" size={16} />
            {t.blockedTitle}
          </h3>
        )}
        <p className="st-dialog-lead">{check.reason === "renews" ? t.blockedText : t.blockedUnknown}</p>
        <div className="st-dialog-actions">
          {check.reason === "unknown" && (
            <button type="button" className="st-btn st-btn-ghost" onClick={() => setAttempt((n) => n + 1)}>
              {t.tryAgain}
            </button>
          )}
          {check.portal && <BillingPortalButton siteId={siteId} />}
          <Link href={`/studio/sites/${siteId}/plan`} className="st-btn">
            {t.goToPlan}
          </Link>
        </div>
      </>
    );
  } else if (check && !check.ok) {
    body = <p className="st-dialog-lead">{t.missing}</p>;
  } else {
    const ok = check?.ok ? check : null;
    body = (
      <form
        className="st-dialog-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (confirmed && !busy) void remove();
        }}
      >
        <ul className="st-dialog-list">
          <li>{t.deleteIntro}</li>
          {ok?.live && <li>{t.deleteLive.replace("{address}", addressLabel ?? "")}</li>}
          {ok?.domain && <li>{t.deleteDomain.replace("{domain}", ok.domain)}</li>}
          {ok?.paidUntil && (
            <li>
              <b>{t.deletePaid.replace("{date}", date(ok.paidUntil))}</b>
            </li>
          )}
          <li>{t.deleteFinal}</li>
        </ul>
        <label className="st-field">
          <span>{all.account.deleteConfirm.replace("{word}", word)}</span>
          <input value={typed} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setTyped(e.target.value)} />
        </label>
        {error && (
          <p className="pub-error" role="alert">
            {t.failed}
          </p>
        )}
        <div className="st-dialog-actions">
          <button type="button" className="st-btn st-btn-ghost" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="st-btn st-btn-danger" disabled={!confirmed || busy || !ok}>
            {busy ? t.deleting : t.deleteButton}
          </button>
        </div>
      </form>
    );
  }

  return (
    <Layer onClose={onClose}>
      <div className="st-dialog-body">
        <button type="button" className="st-icon-btn st-dialog-close" onClick={onClose} aria-label={t.cancel}>
          <Icon name="close" size={16} />
        </button>
        <h2>{t.deleteTitle.replace("{name}", name)}</h2>
        {body}
      </div>
    </Layer>
  );
}
