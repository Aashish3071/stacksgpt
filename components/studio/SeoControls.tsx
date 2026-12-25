"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { latestSeoReportAction, runSeoCheckAction, saveSearchesAction } from "@/app/studio/sites/[id]/seo/actions";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";
import { failedAction } from "./useActionError";

const POLL_MS = 5_000;
const POLL_FOR_MS = 150_000;

/** After a lost connection: true once the server has saved a report newer than `lastReport`. */
async function reportArrived(siteId: string, lastReport: string | null): Promise<boolean> {
  const until = Date.now() + POLL_FOR_MS;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, POLL_MS));
    const id = await latestSeoReportAction(siteId).catch(() => null);
    if (id && id !== lastReport) return true;
  }
  return false;
}

/** Runs a check now. It takes about half a minute, so the button says what is happening. */
export function RunSeoCheck({ siteId, lastReport, label }: { siteId: string; lastReport: string | null; label: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const t = useI18n().t.seo;
  return (
    <div className="seo-run">
      <button
        type="button"
        className="st-btn"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const result = await runSeoCheckAction(siteId).catch(async () =>
              // The connection dropped; the check usually still finishes on the server.
              (await reportArrived(siteId, lastReport)) ? { ok: true as const } : { ok: false as const, message: "error" as const },
            );
            if (result.ok) router.refresh();
            else setError(result.message === "unreachable" ? t.unreachable : result.message === "notYet" ? t.notYet : result.message === "notLive" ? t.notLive : t.error);
          })
        }
      >
        <Icon name="search" size={16} /> {label}
      </button>
      {pending && (
        <p className="st-note" role="status">
          {t.running}
        </p>
      )}
      {error && (
        <p className="st-note seo-err" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The owner's list of customer searches (up to ten). */
export function SeoSearches({ siteId, initial }: { siteId: string; initial: string[] }) {
  const [list, setList] = useState(initial.length ? initial : [""]);
  const [state, setState] = useState<"idle" | "saved" | "error">("idle");
  const [pending, start] = useTransition();
  const t = useI18n().t.seo;
  const set = (next: string[]) => {
    setState("idle");
    setList(next);
  };
  return (
    <form
      className="seo-searches"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const result = await saveSearchesAction(siteId, list).catch(failedAction);
          setState(result.ok ? "saved" : "error");
        });
      }}
    >
      {list.map((q, i) => (
        <div className="seo-search-row" key={i}>
          <input value={q} maxLength={80} aria-label={t.search} onChange={(e) => set(list.map((x, j) => (j === i ? e.target.value : x)))} />
          {list.length > 1 && (
            <button type="button" className="bk-x" aria-label={t.remove} onClick={() => set(list.filter((_, j) => j !== i))}>
              <Icon name="close" size={14} />
            </button>
          )}
        </div>
      ))}
      <div className="bk-actions">
        {list.length < 10 && (
          <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={() => set([...list, ""])}>
            <Icon name="plus" size={15} /> {t.addSearch}
          </button>
        )}
        <button type="submit" className="st-btn st-btn-sm" disabled={pending}>
          {t.saveSearches}
        </button>
        {state === "saved" && (
          <span className="st-note bk-ok" role="status">
            <Icon name="check" size={15} /> {t.saved}
          </span>
        )}
        {state === "error" && (
          <span className="st-note bk-err" role="alert">
            {t.error}
          </span>
        )}
      </div>
    </form>
  );
}
