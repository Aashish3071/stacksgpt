"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { chatAction, undoChatAction, type ChatActionResult } from "@/app/studio/actions";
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

function Mark() {
  return (
    <span className="chat-mark" aria-hidden>
      <svg viewBox="0 0 24 24" width="16" height="16">
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" fill="currentColor" />
      </svg>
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
        <div className="chat-msg is-assistant">
          <Mark />
          <div className="chat-bubble">
            <p>
              Your first draft is ready, made from your Google listing. Tell me what you would like to change, in your
              own words, and I will update the website for you.
            </p>
          </div>
        </div>

        {messages.length === 0 && enabled && (
          <div className="chat-suggest">
            <p>You could try:</p>
            <div>
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => void send(s)} disabled={working}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`chat-msg is-${m.role}`}>
            {m.role === "assistant" && <Mark />}
            <div className="chat-bubble">
              <p>{m.text}</p>
              {m.changed.length > 0 && (
                <p className="chat-changed">
                  <span>Updated:</span> {m.changed.join(", ")}
                </p>
              )}
              {m.id === undoId && (
                <button
                  type="button"
                  className="chat-undo"
                  disabled={working}
                  onClick={() => void run(null, () => undoChatAction(siteId, m.id))}
                >
                  Undo this change
                </button>
              )}
            </div>
          </div>
        ))}

        {pending !== null && (
          <>
            {pending && (
              <div className="chat-msg is-user">
                <div className="chat-bubble">
                  <p>{pending}</p>
                </div>
              </div>
            )}
            <div className="chat-msg is-assistant">
              <Mark />
              <div className="chat-bubble chat-typing" role="status">
                <span className="chat-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                {pending ? "Updating your website…" : "Undoing…"}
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
              rows={3}
              placeholder="For example: make the colours warmer, or add that we are closed on public holidays"
              aria-label="What would you like to change?"
              disabled={working}
            />
            <div className="chat-box-foot">
              <span>Press Enter to send</span>
              <button type="submit" className="st-btn st-btn-sm" disabled={working || !draft.trim()}>
                Send
              </button>
            </div>
          </div>
        ) : (
          <p className="chat-off">
            AI editing is not switched on for this account yet. You can change everything in <b>Edit by hand</b>.
          </p>
        )}
      </form>
    </div>
  );
}
