"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { chatAction, undoChatAction, type ChatActionResult } from "@/app/studio/actions";
import { LogoMark } from "@/components/marketing/Illustrations";
import { Icon } from "@/components/ui/Icon";
import type { SiteContent } from "@/lib/sites/content";
import type { MessageRecord } from "@/lib/sites/store";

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
};

const SUGGESTIONS = [
  "Make the headline shorter and warmer",
  "Use calmer colours",
  "Add a question about parking",
  "Put a WhatsApp button at the top",
  "Hide the photos section",
];

const MAX = 1000;

function Avatar() {
  return (
    <span className="chat-avatar" aria-hidden>
      <LogoMark size={16} />
    </span>
  );
}

export function ChatPanel({ siteId, enabled, initialMessages, beforeSend, onContent, onWorking }: Props) {
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const working = pending !== null;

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
        setError("Your last edits could not be saved. Please check them and try again.");
        return false;
      }
      const result = await call();
      if (!result.ok) {
        setError(result.message);
        return false;
      }
      setMessages((prev) => [...prev, ...result.messages]);
      if (result.content) onContent(result.content);
      return true;
    } catch {
      setError("Something went wrong. Please try again.");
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
        <div className="chat-msg">
          <Avatar />
          <div className="chat-body">
            <p>
              Your first draft is ready, made from your Google listing. Tell me what you would like to change, in your
              own words, and I will update the website.
            </p>
          </div>
        </div>

        {messages.length === 0 && enabled && (
          <div className="chat-suggest">
            <p className="chat-suggest-label">Try asking</p>
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => void send(s)} disabled={working}>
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
                      <b>Updated</b> {m.changed.join(", ").toLowerCase()}
                    </span>
                    {m.id === undoId && (
                      <button
                        type="button"
                        className="chat-undo"
                        disabled={working}
                        onClick={() => void run(null, () => undoChatAction(siteId, m.id))}
                      >
                        <Icon name="undo" size={14} />
                        Undo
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
                  <span className="chat-shimmer">{pending ? "Updating your website…" : "Undoing that change…"}</span>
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
              placeholder="Describe a change, for example: add that we are closed on public holidays"
              aria-label="What would you like to change?"
              disabled={working}
            />
            <div className="chat-box-foot">
              <span>Enter to send, Shift + Enter for a new line</span>
              <button type="submit" className="chat-send" disabled={working || !draft.trim()} aria-label="Send">
                <Icon name="arrowUp" size={16} strokeWidth={2.25} />
              </button>
            </div>
          </div>
        ) : (
          <p className="chat-off">
            AI editing is not switched on for this account yet. You can change everything in Edit by hand.
          </p>
        )}
      </form>
    </div>
  );
}
