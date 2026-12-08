"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buildLabAction, deleteLabRunAction, prepareLabAction, scoreLabAction } from "@/app/studio/lab/actions";

export type LabSite = {
  id: string;
  model: string;
  status: "waiting" | "built" | "failed";
  seconds?: number;
  reason?: string;
  score?: number;
  note?: string;
};
export type LabRun = { run: string; startedAt: string; benchmarks: { benchmark: string; name: string; sites: LabSite[] }[] };

const LETTERS = "ABCDEFGH";
const BUILDS_AT_ONCE = 3;

/** Runs `work` over `items`, `limit` at a time. */
async function pool<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) await work(items[next++]);
    }),
  );
}

export function LabClient(props: {
  models: string[];
  defaultModel: string;
  benchmarks: string[];
  rubric: { title: string; detail: string }[];
  runs: LabRun[];
  aiOn: boolean;
}) {
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(props.models.includes(props.defaultModel) ? [props.defaultModel] : []);
  const [extra, setExtra] = useState(props.models.length ? "" : props.defaultModel);
  const [list, setList] = useState(props.benchmarks.join("\n"));
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const say = (line: string) => setLog((l) => [...l.slice(-40), line]);

  const models = [...new Set([...picked, ...extra.split(",").map((m) => m.trim()).filter(Boolean)])];

  async function buildAll(ids: string[]) {
    let done = 0;
    await pool(ids, BUILDS_AT_ONCE, async (id) => {
      const r = await buildLabAction(id).catch(() => ({ ok: false as const, message: "the request failed or timed out" }));
      done++;
      say(r.ok ? `Build ${done}/${ids.length}: ${r.status} in ${r.seconds}s${r.reason ? ` (${r.reason})` : ""}` : `Build ${done}/${ids.length}: ${r.message}`);
    });
  }

  async function start() {
    const benches = list.split("\n").map((b) => b.trim()).filter(Boolean).slice(0, 12);
    if (!models.length || !benches.length) return say("Pick at least one model and one business.");
    setBusy(true);
    setLog([]);
    const run = `run-${Date.now().toString(36)}`;
    const ids: string[] = [];
    say(`Writing first drafts for ${benches.length} businesses...`);
    await pool(benches, 2, async (b) => {
      const r = await prepareLabAction(run, b, models).catch(() => ({ ok: false as const, message: "the request failed" }));
      if (r.ok) ids.push(...r.ids);
      say(r.ok ? `Ready: ${b}` : `Skipped ${b}: ${r.message}`);
    });
    router.refresh();
    say(`Building ${ids.length} sites, ${BUILDS_AT_ONCE} at a time. Keep this tab open.`);
    await buildAll(ids);
    say("Finished.");
    setBusy(false);
    router.refresh();
  }

  async function retry(run: LabRun) {
    const ids = run.benchmarks.flatMap((b) => b.sites.filter((s) => s.status !== "built").map((s) => s.id));
    if (!ids.length) return;
    setBusy(true);
    setLog([]);
    say(`Building ${ids.length} sites again...`);
    await buildAll(ids);
    say("Finished.");
    setBusy(false);
    router.refresh();
  }

  return (
    <main className="st-wrap st-page lab">
      <h1>Model lab</h1>
      <p className="st-lead">
        Builds the same businesses with several AI models, then shows the results without model names so you can score them blind. Each build uses
        FreeModel tokens.
      </p>

      {!props.aiOn && <p className="lab-warn">No FreeModel key is set, so builds will fail.</p>}

      <section className="st-card lab-setup">
        <h2>New comparison</h2>
        <div className="lab-cols">
          <div>
            <h3>Models (up to 4)</h3>
            {props.models.length === 0 && <p className="lab-muted">The FreeModel model list could not be read. Type model ids below.</p>}
            <div className="lab-models">
              {props.models.map((m) => (
                <label key={m}>
                  <input
                    type="checkbox"
                    checked={picked.includes(m)}
                    disabled={!picked.includes(m) && models.length >= 4}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m] : p.filter((x) => x !== m)))}
                  />{" "}
                  {m}
                </label>
              ))}
            </div>
            <label className="lab-field">
              Other model ids, comma-separated
              <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. claude-opus-4.8" />
            </label>
          </div>
          <div>
            <h3>Businesses (one Google Maps search per line)</h3>
            <textarea rows={11} value={list} onChange={(e) => setList(e.target.value)} />
          </div>
        </div>
        <button className="st-btn st-btn-primary" disabled={busy || !models.length} onClick={start}>
          {busy ? "Running..." : `Build ${list.split("\n").filter((l) => l.trim()).length} businesses × ${models.length} ${models.length === 1 ? "model" : "models"}`}
        </button>
        {log.length > 0 && (
          <pre className="lab-log" aria-live="polite">
            {log.join("\n")}
          </pre>
        )}
      </section>

      <details className="st-card lab-rubric">
        <summary>How to score (1 to 10)</summary>
        <p>Give each design one score. Check these ten points; a 7 means it could sit next to the reference sites.</p>
        <ol>
          {props.rubric.map((r) => (
            <li key={r.title}>
              <b>{r.title}.</b> {r.detail}
            </li>
          ))}
        </ol>
      </details>

      {props.runs.map((run) => (
        <RunView key={run.run} run={run} busy={busy} onRetry={() => retry(run)} />
      ))}
    </main>
  );
}

function RunView({ run, busy, onRetry }: { run: LabRun; busy: boolean; onRetry: () => void }) {
  const [reveal, setReveal] = useState(false);
  const all = run.benchmarks.flatMap((b) => b.sites);
  const unbuilt = all.filter((s) => s.status !== "built").length;
  const byModel = [...new Set(all.map((s) => s.model))].map((model) => {
    const mine = all.filter((s) => s.model === model);
    const scored = mine.filter((s) => s.score);
    const built = mine.filter((s) => s.status === "built");
    return {
      model,
      built: `${built.length}/${mine.length}`,
      avg: scored.length ? (scored.reduce((n, s) => n + (s.score ?? 0), 0) / scored.length).toFixed(1) : "–",
      sevenPlus: `${scored.filter((s) => (s.score ?? 0) >= 7).length}/${scored.length}`,
      seconds: built.length ? Math.round(built.reduce((n, s) => n + (s.seconds ?? 0), 0) / built.length) : 0,
    };
  });

  return (
    <section className="lab-run">
      <header>
        <h2>Comparison of {new Date(run.startedAt).toLocaleString()}</h2>
        <div className="lab-actions">
          <button className="st-btn" onClick={() => setReveal((r) => !r)}>
            {reveal ? "Hide models" : "Reveal models and totals"}
          </button>
          {unbuilt > 0 && (
            <button className="st-btn" disabled={busy} onClick={onRetry}>
              Build the {unbuilt} unfinished again
            </button>
          )}
          <form action={deleteLabRunAction.bind(null, run.run)}>
            <button className="st-btn" disabled={busy}>
              Delete
            </button>
          </form>
        </div>
      </header>

      {reveal && (
        <table className="lab-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>Built</th>
              <th>Average score</th>
              <th>Scored 7+</th>
              <th>Average build time</th>
            </tr>
          </thead>
          <tbody>
            {byModel.map((m) => (
              <tr key={m.model}>
                <td>{m.model}</td>
                <td>{m.built}</td>
                <td>{m.avg}</td>
                <td>{m.sevenPlus}</td>
                <td>{m.seconds ? `${m.seconds}s` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {run.benchmarks.map((bench) => (
        <div key={bench.benchmark} className="lab-bench">
          <h3>{bench.name}</h3>
          <div className="lab-grid">
            {bench.sites.map((site, i) => (
              <SiteCell key={site.id} site={site} letter={LETTERS[i]} reveal={reveal} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function SiteCell({ site, letter, reveal }: { site: LabSite; letter: string; reveal: boolean }) {
  const [score, setScore] = useState(site.score ?? 0);
  const [note, setNote] = useState(site.note ?? "");
  const [saved, setSaved] = useState<string>("");

  async function save(value: number) {
    setScore(value);
    const r = await scoreLabAction(site.id, value, note);
    setSaved(r.ok ? "Saved" : r.message);
  }

  return (
    <div className="lab-cell">
      <div className="lab-cell-head">
        <b>Design {letter}</b>
        {reveal && <span className="lab-model">{site.model}</span>}
      </div>
      {site.status === "built" ? (
        <>
          <div className="lab-frame">
            <iframe src={`/studio/sites/${site.id}/preview`} title={`Design ${letter}`} loading="lazy" tabIndex={-1} />
          </div>
          <a href={`/studio/sites/${site.id}/preview`} target="_blank" rel="noreferrer">
            Open full size
          </a>
          <div className="lab-score" role="group" aria-label={`Score for design ${letter}`}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} className={n === score ? "on" : ""} onClick={() => save(n)}>
                {n}
              </button>
            ))}
          </div>
          <input
            className="lab-note"
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => score && save(score)}
          />
          {saved && <small className="lab-muted">{saved}</small>}
        </>
      ) : (
        <p className="lab-muted">{site.status === "waiting" ? "Not built yet." : `Failed: ${site.reason ?? "unknown reason"}`}</p>
      )}
    </div>
  );
}
