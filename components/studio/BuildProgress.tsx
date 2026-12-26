"use client";

import { useEffect, useState } from "react";
import { useI18n } from "./I18n";

/** The steps of a build, as the server reports them (see BuildState in app/studio/actions.ts). */
type State = { steps: string[]; next: number };

/** A full build (first build or redesign), as opposed to one page or a translation. */
export function isFullBuild(state: State | null): state is State {
  return Boolean(state && (state.steps.includes("start") || state.steps.includes("images") || state.steps.includes("home")));
}

/** Which of the four stages is under way (0 to 3), from the step the server is on. */
export function stageOf(state: State): number {
  const step = state.steps[state.next];
  if (!step || step === "check" || step === "pictures") return 3;
  if (step === "pages") return 2;
  return 1;
}

function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Shown in the chat while a whole website is built: says up front that it
 * takes several minutes, shows which stage the build is in, how long it has
 * run, and that the owner can leave and come back.
 */
export function BuildProgress({ state, startedAt }: { state: State; startedAt: number }) {
  const { t } = useI18n();
  const b = t.chat.build;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const stage = stageOf(state);
  // A tip every 10 seconds, starting with the first.
  const tip = b.tips[Math.floor(seconds / 10) % b.tips.length];
  return (
    <div className="build-card" role="status" aria-live="polite">
      <p className="build-title">{b.title}</p>
      <p className="build-lead">{b.lead}</p>
      <ol className="build-stages">
        {b.stages.map((label, i) => (
          <li key={label} className={i < stage ? "is-done" : i === stage ? "is-now" : undefined}>
            <span className="build-dot" aria-hidden>
              {i < stage ? "✓" : ""}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <p className="build-time">{b.elapsed.replace("{time}", clock(seconds))}</p>
      <p className="build-tip" key={tip}>{tip}</p>
    </div>
  );
}
