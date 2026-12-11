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
/** A picture or the logo the owner clicked: they can swap it without the AI rewriting the page. */
type PickedImage = { kind: "photo"; src: string; context: string } | { kind: "logo" };
type Picked = { target: string; box: Box; image?: PickedImage };

type Props = {
  disabled: boolean;
  onSend: (target: string, label: string, text: string) => void;
  /**
   * The sandboxed frame of an AI-coded page. Its parts are marked with
   * data-part; any element in it can be picked, and the comment goes to the
   * AI with a short description of that element.
   */
  frame?: HTMLIFrameElement | null;
  /** Swaps a picture (by its address) or the logo; resolves to an error message, or null when done. */
  onImage?: (target: string, change: { file?: File; describe?: string; context?: string }) => Promise<string | null>;
  /** A touch screen: the hint says tap instead of click. */
  touch?: boolean;
  /** False when the editor shows the hint itself, above the site (phones), so it covers nothing. */
  hint?: boolean;
};

/** A picture or the brand (logo) in an AI-coded page, if that is what was clicked. */
function imageOf(el: Element): PickedImage | undefined {
  if (el.tagName === "IMG" && el.classList.contains("k-logo")) return { kind: "logo" };
  if (el.closest(".k-brand")) return { kind: "logo" };
  const src = el.tagName === "IMG" && el.classList.contains("sg-photo") ? el.getAttribute("src") : null;
  return src ? { kind: "photo", src, context: pictureContext(el) } : undefined;
}

/**
 * The words around a picture (its card, then its section), so a new AI
 * picture is about what that part of the page says.
 */
function pictureContext(el: Element): string {
  const text = (node: Element | null) => (node?.textContent ?? "").replace(/\s+/g, " ").trim();
  const card = el.closest("article,li,figure,[class*=card],[class*=item]");
  const section = el.closest("section,[data-part],header,main");
  const part = el.closest("[data-part]")?.getAttribute("data-part");
  const heading = text(section?.querySelector("h1,h2,h3") ?? null);
  return [
    part ? `the ${part} section` : "",
    heading ? `headed "${heading.slice(0, 120)}"` : "",
    card && card !== section ? `in a card that says "${text(card).slice(0, 200)}"` : "",
    !card || card === section ? `section text: "${text(section).slice(0, 240)}"` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** What the AI is told about an element picked in an AI-coded page. */
function describe(el: Element): string {
  const part = el.closest("[data-part]")?.getAttribute("data-part") ?? "page";
  const cls = (el.getAttribute("class") ?? "").trim().split(/\s+/).slice(0, 3).join(".");
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 140);
  return `the ${part} section, the <${el.tagName.toLowerCase()}${cls ? ` class="${cls.replace(/\./g, " ")}"` : ""}> element${text ? ` whose text begins "${text}"` : ""}`;
}

const MAX = 1000;

function boxOf(el: Element, frame: Element): Box {
  const r = el.getBoundingClientRect();
  const f = frame.getBoundingClientRect();
  return { top: r.top - f.top, left: r.left - f.left, width: r.width, height: r.height };
}

export function CommentLayer({ disabled, onSend, frame: codeFrame, onImage, touch, hint = true }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [swapping, setSwapping] = useState(false);
  const [swapError, setSwapError] = useState<string | null>(null);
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
    const coded = target.match(/^the (\w+) section/);
    if (coded) {
      const section = (t.areas as Record<string, string>)[coded[1]] ?? t.areas.page;
      // A picture is named as one, so it does not read like the whole section.
      return /, the <img\b/.test(target) ? t.areas.pictureIn.replace("{section}", section) : section;
    }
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

  // An AI-coded page: listen inside its frame, which shares our origin but runs no scripts.
  useEffect(() => {
    const frame = ref.current?.parentElement;
    if (!frame || !codeFrame) return;
    let picked: Element | null = null;
    let cleanup = () => {};
    const attach = () => {
      cleanup();
      const doc = codeFrame.contentDocument;
      const win = codeFrame.contentWindow;
      if (!doc || !win) return;
      const box = (el: Element): Box => {
        const r = el.getBoundingClientRect();
        const f = frame.getBoundingClientRect();
        const i = codeFrame.getBoundingClientRect();
        const top = Math.max(r.top, 0);
        return { top: i.top - f.top + top, left: i.left - f.left + r.left, width: r.width, height: Math.min(r.bottom, i.height) - top };
      };
      // Elements from the frame are not instances of this window's Element.
      const pickable = (target: EventTarget | null): Element | null => {
        const el = target as Element | null;
        if (!el || typeof el.closest !== "function" || el === doc.body || el === doc.documentElement) return null;
        return el.closest("a,button,h1,h2,h3,h4,p,li,figure,img,blockquote,dl,span,[data-part]") ?? el;
      };
      const onMove = (e: MouseEvent) => {
        const el = pickable(e.target);
        if (el === lastHover.current) return;
        lastHover.current = el;
        setHover(el ? { target: describe(el), box: box(el) } : null);
      };
      const onLeave = () => {
        lastHover.current = null;
        setHover(null);
      };
      const onClick = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const el = pickable(e.target);
        if (!el) return;
        picked = el;
        setFrameWidth(frame.clientWidth);
        setPicked({ target: describe(el), box: box(el), image: onImage ? imageOf(el) : undefined });
        setText("");
        setSwapError(null);
      };
      const onScroll = () => {
        lastHover.current = null;
        setHover(null);
        if (picked) setPicked((p) => (p && picked ? { ...p, box: box(picked) } : p));
      };
      // Safari on iPhone only sends a tap's click to a listener higher up the
      // page when the tapped element looks clickable, so make every part so.
      const style = doc.createElement("style");
      style.textContent = "*{cursor:pointer!important;-webkit-tap-highlight-color:transparent}";
      doc.head.appendChild(style);
      doc.addEventListener("mousemove", onMove);
      doc.addEventListener("mouseleave", onLeave);
      doc.addEventListener("click", onClick, true);
      win.addEventListener("scroll", onScroll, { passive: true });
      cleanup = () => {
        style.remove();
        doc.removeEventListener("mousemove", onMove);
        doc.removeEventListener("mouseleave", onLeave);
        doc.removeEventListener("click", onClick, true);
        win.removeEventListener("scroll", onScroll);
      };
    };
    attach();
    codeFrame.addEventListener("load", attach);
    return () => {
      codeFrame.removeEventListener("load", attach);
      cleanup();
    };
  }, [codeFrame, onImage]);

  useEffect(() => {
    const frame = ref.current?.parentElement;
    if (!frame || codeFrame) return;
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
  }, [codeFrame]);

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

  async function swap(change: { file?: File; describe?: string }) {
    const image = picked?.image;
    if (!image || !onImage || swapping) return;
    setSwapping(true);
    setSwapError(null);
    const error = await onImage(image.kind === "logo" ? "logo" : image.src, image.kind === "photo" ? { ...change, context: image.context } : change).catch(() => all.chat.failed);
    setSwapping(false);
    if (error) return setSwapError(error);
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
      {hint && (
        <p className="cmt-hint">
          <Icon name="chat" size={14} />
          {touch ? t.hintTap : t.hint}
        </p>
      )}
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
              placeholder={picked.image?.kind === "photo" ? t.pictureDescribe : t.placeholder}
              aria-label={t.placeholder}
            />
            {picked.image && (
              <div className="cmt-pop-image">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void swap({ file });
                  }}
                />
                <button type="button" className="st-btn st-btn-ghost st-btn-sm" disabled={disabled || swapping} onClick={() => fileRef.current?.click()}>
                  <Icon name="paperclip" size={15} />
                  {picked.image.kind === "logo" ? t.uploadLogo : t.uploadPhoto}
                </button>
                {picked.image.kind === "photo" && (
                  <button type="button" className="st-btn st-btn-ghost st-btn-sm" disabled={disabled || swapping} onClick={() => void swap({ describe: text.trim() })}>
                    {t.newPicture}
                  </button>
                )}
              </div>
            )}
            {swapping && <p className="cmt-pop-note" role="status">{t.picturePending}</p>}
            {swapError && <p className="cmt-pop-note is-error" role="alert">{swapError}</p>}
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
