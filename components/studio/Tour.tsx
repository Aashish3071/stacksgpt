"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";

/**
 * A short step-by-step tour for first-time owners: each step points at one
 * part of the screen (found by its data-tour name) with a small card that
 * says what it is for. On a phone the card sits at the top or bottom of the
 * screen, away from the part it points at. Shown once per browser; a
 * "Show me around" button (TourReplay) starts it again.
 */

export type TourStep = {
  /** The data-tour name of the part to point at; none shows the card in the middle. */
  target?: string;
  title: string;
  text: string;
  /** What the last button does instead of only closing, e.g. opening the part it points at. */
  action?: { label: string; run: () => void };
  /** Runs when the step opens, e.g. to switch the editor to the view the step is about. */
  before?: () => void;
};

export type TourLabels = { next: string; back: string; skip: string; done: string; stepOf: string; replay: string };

const storeKey = (id: string) => `sg_tour_${id}`;
const REPLAY_EVENT = "sg-tour-replay";

/** Whether a tour has been finished or closed in this browser. */
export function tourSeen(id: string): boolean {
  try {
    return localStorage.getItem(storeKey(id)) === "done";
  } catch {
    return true; // No storage (private mode): don't show it on every visit.
  }
}

function markSeen(id: string) {
  try {
    localStorage.setItem(storeKey(id), "done");
  } catch {
    // Not saved; it may show again next time.
  }
}

/** The first visible element for a data-tour name (phones and computers can show different buttons). */
function findTarget(name: string): HTMLElement | null {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`))) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
  }
  return null;
}

type Box = { top: number; left: number; width: number; height: number };
const PAD = 6;
const GAP = 12;
const CARD_W = 340;

export function Tour({ id, steps, ready, labels }: { id: string; steps: TourStep[]; ready: boolean; labels: TourLabels }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [cardH, setCardH] = useState(0);
  const [vw, setVw] = useState(0);
  const [vh, setVh] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const step = steps[Math.min(i, steps.length - 1)];

  // First visit: open once the screen is ready (site built, no other pop-up showing).
  useEffect(() => {
    if (ready && !open && !tourSeen(id)) {
      setI(0);
      setOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it becomes ready
  }, [ready, id]);

  // "Show me around" starts it again.
  useEffect(() => {
    const onReplay = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) return;
      setI(0);
      setOpen(true);
    };
    window.addEventListener(REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(REPLAY_EVENT, onReplay);
  }, [id]);

  const close = useCallback(() => {
    markSeen(id);
    setOpen(false);
  }, [id]);

  // Each step: switch the view if needed, bring the part into view, then follow it as the page moves.
  useEffect(() => {
    if (!open || !step) return;
    step.before?.();
    let scrolled = false;
    const measure = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
      const el = step.target ? findTarget(step.target) : null;
      if (!el) return setBox(null);
      let r = el.getBoundingClientRect();
      if (!scrolled && (r.top < 0 || r.bottom > window.innerHeight)) {
        scrolled = true;
        el.scrollIntoView({ block: "center", behavior: "auto" });
        r = el.getBoundingClientRect();
      }
      setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
    };
    // The view change in `before` lands on the next render, so measure again shortly after.
    measure();
    const timers = [60, 250, 600].map((ms) => window.setTimeout(measure, ms));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per step
  }, [open, i]);

  useLayoutEffect(() => {
    if (open) setCardH(cardRef.current?.offsetHeight ?? 0);
  }, [open, i, box, vw]);

  useEffect(() => {
    if (open) cardRef.current?.focus();
  }, [open, i]);

  const last = i >= steps.length - 1;
  const next = useCallback(() => (last ? close() : setI((n) => n + 1)), [last, close]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close, next, back]);

  if (!open || !step || typeof document === "undefined") return null;

  // Where the card goes: phones get a full-width card at the top or bottom, away from the part;
  // computers get it next to the part, below if it fits, else above.
  const phone = vw > 0 && vw <= 600;
  let style: React.CSSProperties;
  if (!box) style = { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
  else if (phone) {
    const partInTop = box.top + box.height / 2 < vh / 2;
    style = partInTop ? { bottom: 12, left: 12, right: 12 } : { top: 12, left: 12, right: 12 };
  } else {
    const width = Math.min(CARD_W, vw - 24);
    const left = Math.max(12, Math.min(box.left + box.width / 2 - width / 2, vw - width - 12));
    const below = box.top + box.height + GAP;
    const above = box.top - GAP - cardH;
    const right = box.left + box.width + GAP;
    if (below + cardH <= vh - 12) style = { top: below, left, width };
    else if (above >= 12) style = { top: above, left, width };
    // A tall part, like the side menu: beside it, on the right.
    else if (right + width <= vw - 12) style = { top: Math.max(12, Math.min(box.top, vh - cardH - 12)), left: right, width };
    else style = { top: Math.max(12, vh - cardH - 12), left, width };
  }

  return createPortal(
    <div className="tour" data-phone={phone || undefined}>
      {/* Dims the screen and catches taps, so the tour is not closed by accident. */}
      <div className="tour-shade" style={box ? { background: "transparent" } : undefined} aria-hidden />
      {box && <div className="tour-spot" style={{ top: box.top, left: box.left, width: box.width, height: box.height }} aria-hidden />}
      <div
        ref={cardRef}
        className={`tour-card ${box ? "" : "is-center"}`}
        style={style}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        tabIndex={-1}
      >
        <div className="tour-head">
          <span className="tour-count">{steps.length > 1 && labels.stepOf.replace("{n}", String(i + 1)).replace("{total}", String(steps.length))}</span>
          <button type="button" className="tour-skip" onClick={close}>
            {labels.skip}
          </button>
        </div>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-text">{step.text}</p>
        <div className="tour-foot">
          <span className="tour-dots" aria-hidden>
            {steps.length > 1 && steps.map((s, n) => (
              <span key={s.title} className={n === i ? "is-on" : n < i ? "is-done" : ""} />
            ))}
          </span>
          {i > 0 && (
            <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={back}>
              {labels.back}
            </button>
          )}
          <button type="button" className="st-btn st-btn-sm" onClick={() => { next(); if (last) step.action?.run(); }}>
            {last ? (step.action?.label ?? labels.done) : labels.next}
            {!last && <Icon name="arrowRight" size={15} />}
          </button>
        </div>
      </div>
    </div>,
    document.querySelector(".st") ?? document.body,
  );
}

/** Starts a tour again, e.g. from "Show me around". */
export function replayTour(id: string) {
  window.dispatchEvent(new CustomEvent(REPLAY_EVENT, { detail: id }));
}

export function TourReplay({ id, label, className = "st-link-btn" }: { id: string; label: string; className?: string }) {
  return (
    <button type="button" className={`tour-replay ${className}`} onClick={() => replayTour(id)}>
      <Icon name="sparkle" size={14} />
      {label}
    </button>
  );
}
