"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "./I18n";

/**
 * Click-to-comment on the live preview. Every part of the site is marked
 * with data-edit (see SiteView's editable prop). Hovering outlines the part
 * under the pointer; clicking it opens a comment box, and the comment goes
 * to the AI together with the part it is about.
 */

type Box = { top: number; left: number; width: number; height: number };
type Picked = { target: string; box: Box };

type Props = {
  disabled: boolean;
  onSend: (target: string, label: string, text: string) => void;
};

const MAX = 1000;

function boxOf(el: Element, frame: Element): Box {
  const r = el.getBoundingClientRect();
  const f = frame.getBoundingClientRect();
  return { top: r.top - f.top, left: r.left - f.left, width: r.width, height: r.height };
}

export function CommentLayer({ disabled, onSend }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastHover = useRef<Element | null>(null);
  const [hover, setHover] = useState<Picked | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [text, setText] = useState("");
  const [frameWidth, setFrameWidth] = useState(0);
  const { t: all } = useI18n();
  const t = all.comment;

  function label(target: string): string {
    const [area, sub, index] = target.split(".");
    const a = t.areas;
    if (area === "hero" && sub === "headline") return a.headline;
    if (area === "hero" && sub === "subheadline") return a.subheadline;
    if (area === "hero" && sub === "buttons") return a.buttons;
    if (area === "about" && sub === "heading") return a.aboutHeading;
    if (area === "about" && sub === "body") return a.aboutBody;
    if (area === "services" && sub === "heading") return a.servicesHeading;
    if (area === "services" && sub === "items") return a.service.replace("{n}", String(Number(index) + 1));
    if (area === "faq" && sub) return a.question.replace("{n}", String(Number(sub) + 1));
    return (a as Record<string, string>)[area] ?? area;
  }

  useEffect(() => {
    const frame = ref.current?.parentElement;
    if (!frame) return;
    const inLayer = (el: EventTarget | null) => el instanceof Node && Boolean(ref.current?.contains(el));
    const partAt = (el: EventTarget | null) => (el instanceof Element ? el.closest("[data-edit]") : null);

    const onMove = (e: MouseEvent) => {
      if (inLayer(e.target)) return;
      const part = partAt(e.target);
      if (part === lastHover.current) return;
      lastHover.current = part;
      setHover(part ? { target: part.getAttribute("data-edit") ?? "", box: boxOf(part, frame) } : null);
    };
    const onLeave = () => {
      lastHover.current = null;
      setHover(null);
    };
    const onClick = (e: MouseEvent) => {
      if (inLayer(e.target)) return;
      const part = partAt(e.target);
      if (!part) return;
      e.preventDefault();
      e.stopPropagation();
      setFrameWidth(frame.clientWidth);
      setPicked({ target: part.getAttribute("data-edit") ?? "", box: boxOf(part, frame) });
      setText("");
    };
    frame.addEventListener("mousemove", onMove);
    frame.addEventListener("mouseleave", onLeave);
    frame.addEventListener("click", onClick, true);
    return () => {
      frame.removeEventListener("mousemove", onMove);
      frame.removeEventListener("mouseleave", onLeave);
      frame.removeEventListener("click", onClick, true);
    };
  }, []);

  useEffect(() => {
    if (picked) inputRef.current?.focus({ preventScroll: true });
  }, [picked]);

  function send() {
    const message = text.trim();
    if (!picked || !message || disabled) return;
    onSend(picked.target, label(picked.target), message);
    setPicked(null);
    setText("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
    if (e.key === "Escape") setPicked(null);
  }

  const POP_W = 320;
  const popLeft = picked ? Math.max(8, Math.min(picked.box.left, frameWidth - POP_W - 8)) : 0;
  const popTop = picked ? picked.box.top + Math.min(picked.box.height, 420) + 8 : 0;

  return (
    <div ref={ref} className="cmt" aria-live="polite">
      <p className="cmt-hint">
        <Icon name="chat" size={14} />
        {t.hint}
      </p>
      {hover && hover.target !== picked?.target && (
        <div className="cmt-box is-hover" style={hover.box} aria-hidden>
          <span className="cmt-tag">{label(hover.target)}</span>
        </div>
      )}
      {picked && (
        <>
          <div className="cmt-box is-picked" style={picked.box} aria-hidden>
            <span className="cmt-tag">{label(picked.target)}</span>
          </div>
          <div className="cmt-pop" style={{ top: popTop, left: popLeft, width: POP_W }} role="dialog" aria-label={label(picked.target)}>
            <p className="cmt-pop-title">{label(picked.target)}</p>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX))}
              onKeyDown={onKeyDown}
              rows={3}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
            />
            <div className="cmt-pop-foot">
              <button type="button" className="st-btn st-btn-ghost st-btn-sm" onClick={() => setPicked(null)}>
                {t.cancel}
              </button>
              <button type="button" className="st-btn st-btn-sm" onClick={send} disabled={disabled || !text.trim()}>
                <Icon name="arrowUp" size={15} />
                {t.send}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
