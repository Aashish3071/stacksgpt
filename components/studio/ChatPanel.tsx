"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { chatAction, undoChatAction, type ChatActionResult } from "@/app/studio/actions";
import { LogoMark } from "@/components/marketing/Illustrations";
import { Icon } from "@/components/ui/Icon";
import type { SiteContent } from "@/lib/sites/content";
import type { MessageRecord } from "@/lib/sites/store";
import { useI18n } from "./I18n";

/**
 * The chat tab: the owner says what to change in their own words and the
 * AI edits the site. Each change can be undone from the message that made it.
 */

type Props = {
  siteId: string;
  enabled: boolean;
  initialMessages: MessageRecord[];
  /** Saves any hand edits first, so the AI works on the latest version. */
  beforeSend: () => Promise<boolean>;
  onContent: (content: SiteContent) => void;
  onWorking: (working: boolean) => void;
  /** A comment left on a part of the preview, sent as soon as it arrives. */
  queued?: QueuedComment | null;
};

export type QueuedComment = { id: number; text: string; target: string; label: string };

const MAX = 1000;

function Avatar() {
  return (
    <span className="chat-avatar" aria-hidden>
      <LogoMark size={16} />
    </span>
  );
}

export function ChatPanel({ siteId, enabled, initialMessages, beforeSend, onContent, onWorking, queued }: Props) {
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const working = pending !== null;
  const { t: all, msg } = useI18n();
  const t = all.chat;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending]);

  // The newest AI change is the one that can be undone.
  const undoId = [...messages].reverse().find((m) => m.role === "assistant" && m.canUndo)?.id;

  async function run(label: string | null, call: () => Promise<ChatActionResult>) {
    setError(null);
    setPending(label ?? "");
    onWorking(true);
    try {
      if (!(await beforeSend())) {
        setError(t.saveFirstFailed);
        return false;
      }
      const result = await call();
      if (!result.ok) {
        setError(msg(result.message));
        return false;
      }
      setMessages((prev) => [...prev, ...result.messages]);
      if (result.content) onContent(result.content);
      return true;
    } catch {
      setError(t.failed);
      return false;
    } finally {
      setPending(null);
      onWorking(false);
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || working) return;
    setDraft("");
    const ok = await run(message, () => chatAction(siteId, message));
    if (!ok) setDraft(message);
    inputRef.current?.focus();
  }

  // A comment from the preview: shown in the conversation with the part it is about.
  const lastQueued = useRef<number | null>(null);
  useEffect(() => {
    if (!queued || queued.id === lastQueued.current) return;
    lastQueued.current = queued.id;
    const shown = `${queued.label}: ${queued.text}`.slice(0, MAX);
    void run(shown, () => chatAction(siteId, shown, queued.target));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when a new comment arrives
  }, [queued]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(draft);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(draft);
    }
  }

  return (
    <div className="chat">
      <div className="chat-list" ref={listRef} aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-intro">
            <LogoMark size={35} />
            <h2>{t.introTitle}</h2>
            <p>{t.introText}</p>
          </div>
        )}
        {messages.length === 0 && enabled && (
          <div className="chat-suggest">
            <p className="chat-suggest-label">{t.tryRequest}</p>
            {t.suggestions.map((s) => (
              <button key={s} type="button" onClick={() => { setDraft(s); inputRef.current?.focus(); }} disabled={working}>
                {s}
                <Icon name="arrowRight" size={16} />
              </button>
            ))}
          </div>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="chat-msg is-user">
              <p className="chat-user">{m.text}</p>
            </div>
          ) : (
            <div key={m.id} className="chat-msg">
              <Avatar />
              <div className="chat-body">
                <p>{m.text}</p>
                {m.changed.length > 0 && (
                  <div className="chat-change">
                    <span className="chat-change-icon" aria-hidden>
                      <Icon name="check" size={12} strokeWidth={3} />
                    </span>
                    <span className="chat-change-text">
                      <b>{t.updated}</b> {m.changed.map((part) => all.parts[part] ?? part.toLowerCase()).join(", ")}
                    </span>
                    {m.id === undoId && (
                      <button
                        type="button"
                        className="chat-undo"
                        disabled={working}
                        onClick={() => void run(null, () => undoChatAction(siteId, m.id))}
                      >
                        <Icon name="undo" size={14} />
                        {t.undo}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {pending !== null && (
          <>
            {pending && (
              <div className="chat-msg is-user">
                <p className="chat-user">{pending}</p>
              </div>
            )}
            <div className="chat-msg">
              <Avatar />
              <div className="chat-body" role="status">
                <span className="chat-thinking">
                  <span className="chat-shimmer">{pending ? t.working : t.undoing}</span>
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      <form className="chat-compose" onSubmit={onSubmit}>
        {error && (
          <p className="chat-error" role="alert">
            {error}
          </p>
        )}
        {enabled ? (
          <div className="chat-box">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
              onKeyDown={onKeyDown}
              rows={2}
              placeholder={t.placeholder}
              aria-label={t.inputLabel}
              disabled={working}
            />
            <div className="chat-box-foot">
              <span>{t.newLine}</span>
              <button type="submit" className="chat-send" disabled={working || !draft.trim()} aria-label={t.send}>
                <Icon name="arrowUp" size={16} strokeWidth={2.25} />
              </button>
            </div>
          </div>
        ) : (
          <p className="chat-off">
            {t.off}
          </p>
        )}
      </form>
    </div>
  );
}
