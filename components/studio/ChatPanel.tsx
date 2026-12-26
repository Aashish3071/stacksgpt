"use client";

import { upload, uploadPresigned } from "@vercel/blob/client";
import { useEffect, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent, type KeyboardEvent } from "react";
import { buildStatusAction, chatAction, creditsAction, previewVersionAction, recoverAction, restoreVersionAction, startBuildAction, undoChatAction, type BuildState, type ChatActionResult } from "@/app/studio/actions";
import { LogoMark } from "@/components/marketing/Illustrations";
import { Icon } from "@/components/ui/Icon";
import { type PageId, type SiteContent } from "@/lib/sites/content";
import type { PageKey } from "@/lib/sites/pages";
import type { MessageRecord } from "@/lib/sites/store";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { GUEST_MAX_UPLOAD_BYTES, IMAGE_TYPES, MAX_FILES_PER_MESSAGE, MAX_UPLOAD_BYTES, uploadType, type Attachment } from "@/lib/upload-types";
import { BuildProgress, isFullBuild } from "./BuildProgress";
import { CreditPacks } from "./CreditPacks";
import { capture } from "@/lib/track";
import { choosePath } from "@/lib/billing/intent";
import { useI18n } from "./I18n";

/**
 * The chat tab: the owner says what to change in their own words and the
 * AI edits the site. The newest change can be undone from its message, and
 * any earlier version can be previewed and restored (free, and undoable).
 */

type Props = {
  siteId: string;
  enabled: boolean;
  initialMessages: MessageRecord[];
  /** Saves any hand edits first, so the AI works on the latest version. */
  beforeSend: () => Promise<boolean>;
  onContent: (content: SiteContent) => void;
  /** Shows an earlier version in the preview without saving it; null shows the saved site again. */
  onPreview?: (content: SiteContent | null) => void;
  onWorking: (working: boolean) => void;
  /** A comment left on a part of the preview, sent as soon as it arrives. */
  queued?: QueuedComment | null;
  build?: BuildRequest | null;
  /** True when file storage is set up, so owners can attach photos and documents. */
  uploads?: boolean;
  /** A visitor without an account: smaller files, and photos are shrunk to fit. */
  guest?: boolean;
  /** The Blob store signs in with OIDC, so uploads use presigned URLs. */
  presigned?: boolean;
  /** The page shown in the preview: chat changes and comments apply to it. */
  page?: PageKey;
  /** Goes up when a credit is used outside the chat (a picture swap), to count again. */
  creditUses?: number;
};

type Pending = { key: number; name: string; contentType: string; preview: string | null; url: string | null };

export type QueuedComment = { id: number; text: string; target: string; label: string };
/**
 * A request for the AI to design and code the site: the home page, then
 * each other page in turn. With page, only that one page is built.
 */
export type BuildRequest = { id: number; request: string; page?: PageId };

const MAX = 1000;

function Avatar() {
  return (
    <span className="chat-avatar" aria-hidden>
      <LogoMark size={16} />
    </span>
  );
}

export function ChatPanel({ siteId, enabled, initialMessages, beforeSend, onContent, onPreview, onWorking, queued, build, uploads = false, guest = false, presigned = false, page = "home", creditUses = 0 }: Props) {
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [credits, setCredits] = useState<Awaited<ReturnType<typeof creditsAction>>>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  // Where a build is, and when this page started following it: for the progress card.
  const [buildState, setBuildState] = useState<BuildState | null>(null);
  const buildStartedAt = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [files, setFiles] = useState<Pending[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const nextKey = useRef(0);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState<string | null>(null);
  const working = pending !== null || previewing !== null || loadingPreview !== null;
  const maxBytes = guest ? GUEST_MAX_UPLOAD_BYTES : MAX_UPLOAD_BYTES;
  const maxMb = String(maxBytes / 1024 / 1024);
  const uploading = files.some((f) => !f.url);
  const { t: all, msg, locale } = useI18n();
  const t = all.chat;

  // Free the photo previews when files are removed or sent.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const set = previews.current;
    return () => set.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function dropFile(key: number) {
    setFiles((prev) => {
      const gone = prev.find((f) => f.key === key);
      if (gone?.preview) {
        URL.revokeObjectURL(gone.preview);
        previews.current.delete(gone.preview);
      }
      return prev.filter((f) => f.key !== key);
    });
  }

  function addFiles(list: FileList | File[]) {
    if (!uploads || working) return;
    setError(null);
    const incoming = Array.from(list);
    const room = MAX_FILES_PER_MESSAGE - files.length;
    if (incoming.length > room) setError(t.tooMany);
    for (const file of incoming.slice(0, Math.max(room, 0))) {
      const contentType = uploadType(file.name, file.type);
      if (!contentType) {
        setError(t.wrongType.replace("{name}", file.name));
        continue;
      }
      const photo = IMAGE_TYPES.includes(contentType);
      const tooLarge = t.tooLarge.replace("{name}", file.name).replace("{mb}", maxMb);
      // A guest's photo is shrunk first, so only its final size counts.
      const shrink = guest && photo;
      if (!shrink && file.size > maxBytes) {
        setError(tooLarge);
        continue;
      }
      const key = nextKey.current++;
      const preview = photo ? URL.createObjectURL(file) : null;
      if (preview) previews.current.add(preview);
      const name = file.name || (preview ? "photo.png" : "file");
      setFiles((prev) => [...prev, { key, name, contentType, preview, url: null }]);
      void (async () => {
        const ready = shrink ? await shrinkPhoto(file, contentType) : file;
        if (ready.size > maxBytes) {
          setError(tooLarge);
          dropFile(key);
          return;
        }
        // Shrinking can turn a PNG into a JPEG, so the stored name and type follow the final file.
        const type = ready === file ? contentType : ready.type;
        const extension = (ready === file ? name : ready.name).match(/\.[a-z0-9]{1,10}$/i)?.[0] ?? "";
        try {
          const blob = await (presigned ? uploadPresigned : upload)(`sites/${siteId}/${crypto.randomUUID()}-attachment${extension}`, ready, {
            access: "public",
            handleUploadUrl: "/api/upload",
            clientPayload: JSON.stringify({ siteId }),
            contentType: type,
          });
          setFiles((prev) => prev.map((f) => (f.key === key ? { ...f, url: blob.url, contentType: type } : f)));
        } catch {
          setError((guest ? t.uploadFailedGuest : t.uploadFailed).replace("{name}", name));
          dropFile(key);
        }
      })();
    }
  }

  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    if (!uploads || e.clipboardData.files.length === 0) return;
    e.preventDefault();
    addFiles(e.clipboardData.files);
  }

  function onDragOver(e: DragEvent) {
    if (!uploads || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setDragging(true);
  }

  function onDrop(e: DragEvent) {
    if (!uploads) return;
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending]);

  // AI credits used, refreshed whenever the conversation changes, and when credits
  // change without a message: a redesign starts or ends, a picture is swapped, a pack is bought.
  const [creditsVersion, setCreditsVersion] = useState(0);
  useEffect(() => {
    let live = true;
    void creditsAction(siteId).then((c) => live && setCredits(c)).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [siteId, messages.length, creditsVersion, creditUses]);

  // The newest AI change is the one that can be undone; earlier ones can be restored.
  const undoId = [...messages].reverse().find((m) => m.role === "assistant" && m.canUndo)?.id;

  async function preview(id: string) {
    setError(null);
    setLoadingPreview(id);
    try {
      const result = await previewVersionAction(siteId, id);
      if (!result.ok) {
        setError(msg(result.message));
        return;
      }
      setPreviewing(id);
      onPreview?.(result.content);
    } catch {
      setError(t.failed);
    } finally {
      setLoadingPreview(null);
    }
  }

  function closePreview() {
    setPreviewing(null);
    onPreview?.(null);
  }

  async function restore(id: string) {
    setPreviewing(null);
    onPreview?.(null);
    await run(null, () => restoreVersionAction(siteId, id), t.restoring);
  }

  // Message ids the editor already shows, to spot a reply that arrived while the connection was down.
  const knownIds = useRef<string[]>([]);
  knownIds.current = messages.map((m) => m.id);

  /**
   * After the connection drops mid-request (a phone locks, Safari switches
   * apps), the server usually finishes anyway. Look for its reply for a few
   * minutes instead of reporting a failure.
   */
  async function recover(): Promise<ChatActionResult | null> {
    const known = knownIds.current;
    const until = Date.now() + 5 * 60_000;
    setStatus(t.reconnecting);
    while (Date.now() < until) {
      await new Promise((resolve) => setTimeout(resolve, 8_000));
      try {
        const found = await recoverAction(siteId, known);
        if (found) return found;
      } catch {
        // Still offline: try again.
      }
    }
    return null;
  }

  async function run(
    label: string | null,
    call: () => Promise<ChatActionResult>,
    statusText?: string,
    after?: (result: Extract<ChatActionResult, { ok: true }>) => void,
  ) {
    setError(null);
    setStatus(statusText ?? null);
    setPending(label ?? "");
    onWorking(true);
    let followAfter = false;
    const done = (result: Extract<ChatActionResult, { ok: true }>) => {
      // Parts of the request for other pages run on the server next: follow them.
      if (result.followBuild) followAfter = true;
      setMessages((prev) => [...prev, ...result.messages.filter((m) => !prev.some((p) => p.id === m.id))]);
      if (result.content) onContent(result.content);
      after?.(result);
      return true;
    };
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
      return done(result);
    } catch (error) {
      // Usually the connection dropped, or the request was cut off at the time limit.
      console.error("Chat request failed:", error);
      // A deploy while the page was open: its server actions no longer exist, and only a reload fixes that.
      if (error instanceof Error && /was not found on the server|Failed to find Server Action/i.test(error.message)) {
        setError(t.updatedReload);
        return false;
      }
      const found = await recover();
      if (found && found.ok) return done(found);
      const detail = error instanceof Error && error.message ? ` (${error.message.slice(0, 120)})` : "";
      setError(`${t.failed}${detail}`);
      return false;
    } finally {
      setPending(null);
      setStatus(null);
      onWorking(false);
      if (followAfter) void follow();
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if ((!message && files.length === 0) || working || uploading) return;
    const sent = files;
    const attached: Attachment[] = sent.map((f) => ({ url: f.url!, name: f.name, contentType: f.contentType }));
    const shown = [message, attached.length ? `📎 ${attached.map((a) => a.name).join(", ")}` : ""].filter(Boolean).join("\n\n");
    setDraft("");
    setFiles([]);
    const ok = await run(shown, () => chatAction(siteId, message, undefined, attached, page));
    if (ok) {
      sent.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
    } else {
      setDraft(message);
      setFiles(sent);
    }
    inputRef.current?.focus();
  }

  // A comment from the preview: shown in the conversation with the part it is about.
  const lastQueued = useRef<number | null>(null);
  useEffect(() => {
    if (!queued || queued.id === lastQueued.current) return;
    lastQueued.current = queued.id;
    const shown = `${queued.label}: ${queued.text}`.slice(0, MAX);
    void run(shown, () => chatAction(siteId, shown, queued.target, undefined, page));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when a new comment arrives
  }, [queued]);

  /** What the editor shows while the server builds: which step, out of how many. */
  function buildText(state: BuildState): string {
    const raw = state.steps[state.next];
    // "edit:about": the owner's request being carried out on that page.
    const step = raw?.startsWith("edit:") ? raw.slice(5) : raw;
    const pages = state.steps.filter((s) => s !== "images" && s !== "pictures" && s !== "check").map((s) => (s.startsWith("edit:") ? s.slice(5) : s));
    if (step?.startsWith("tr:")) {
      const tr = state.steps.filter((s) => s.startsWith("tr:"));
      const name = (all.editor.pages as Record<string, string>)[step.slice(3)] ?? step.slice(3);
      return t.translatingPage.replace("{page}", name).replace("{n}", String(tr.indexOf(step) + 1)).replace("{total}", String(tr.length));
    }
    if (!step || step === "images" || step === "start" || step === "pictures" || step === "check" || (step === "home" && raw === "home")) return t.designing;
    if (step === "pages") {
      const names = ["services", "about", "contact"].map((p) => (all.editor.pages as Record<string, string>)[p] ?? p).join(", ");
      return t.designingPage.replace("{page}", names).replace("{n}", String(pages.indexOf(step) + 1)).replace("{total}", String(pages.length));
    }
    const name = (all.editor.pages as Record<string, string>)[step] ?? step;
    return t.designingPage
      .replace("{page}", name)
      .replace("{n}", String(pages.indexOf(step) + 1))
      .replace("{total}", String(pages.length));
  }

  /**
   * Follows a build running on the server until it ends, showing each page
   * as it arrives. Only short requests: a phone that locks, or a dropped
   * connection, just means a few missed checks; the build carries on.
   */
  const following = useRef(false);
  async function follow() {
    if (following.current) return;
    following.current = true;
    setError(null);
    setPending("");
    onWorking(true);
    setStatus(t.designing);
    buildStartedAt.current ||= Date.now();
    let misses = 0;
    try {
      for (;;) {
        await new Promise((resolve) => setTimeout(resolve, 5_000));
        let result;
        try {
          result = await buildStatusAction(siteId, knownIds.current);
          misses = 0;
        } catch {
          // Offline for a moment: keep checking, for up to about ten minutes.
          if (++misses > 120) break;
          setStatus(t.reconnecting);
          continue;
        }
        if (!result.ok) {
          setError(msg(result.message));
          break;
        }
        if (result.messages.length) {
          setMessages((prev) => [...prev, ...result.messages.filter((m) => !prev.some((p) => p.id === m.id))]);
          onContent(result.content);
        }
        if (!result.build?.running) {
          onContent(result.content);
          capture("build_finished", { site_id: siteId, steps: result.build?.steps.length ?? 0, has_site: Boolean(result.content.code) });
          break;
        }
        setBuildState(result.build);
        setStatus(buildText(result.build));
      }
    } finally {
      following.current = false;
      setCreditsVersion((v) => v + 1);
      setPending(null);
      setStatus(null);
      setBuildState(null);
      buildStartedAt.current = 0;
      onWorking(false);
    }
  }

  // A build may already be running (the page was reloaded, or opened on another device).
  useEffect(() => {
    if (!enabled) return;
    void (async () => {
      const result = await buildStatusAction(siteId, knownIds.current).catch(() => null);
      if (result?.ok && result.build?.running) void follow();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);

  // The AI designs and codes the site on the server: the first build, a redesign, or one missing page.
  const lastBuild = useRef<number | null>(null);
  useEffect(() => {
    if (!build || build.id === lastBuild.current || !enabled) return;
    lastBuild.current = build.id;
    void (async () => {
      if (!(await beforeSend())) return setError(t.saveFirstFailed);
      if (build.request) {
        // Shown at once; the server adds the request to the conversation with its reply.
        setStatus(t.designing);
      }
      if (!build.page) {
        buildStartedAt.current = Date.now();
        setBuildState({ steps: ["start", "pages", "pictures"], next: 0, running: true });
      }
      const started = await startBuildAction(siteId, build.request, build.page).catch(() => null);
      if (!started) return setError(t.failed);
      if (!started.ok) return setError(msg(started.message));
      // A redesign uses its credit as it starts; its first reply is minutes away.
      setCreditsVersion((v) => v + 1);
      await follow();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only when a new request arrives
  }, [build]);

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
                    {m.id === undoId ? (
                      <button
                        type="button"
                        className="chat-undo"
                        disabled={working}
                        onClick={() => void run(null, () => undoChatAction(siteId, m.id))}
                      >
                        <Icon name="undo" size={14} />
                        {t.undo}
                      </button>
                    ) : m.canUndo && onPreview ? (
                      <button
                        type="button"
                        className="chat-undo"
                        disabled={working}
                        aria-busy={loadingPreview === m.id}
                        onClick={() => void preview(m.id)}
                      >
                        <Icon name="undo" size={14} />
                        {t.restore}
                      </button>
                    ) : null}
                  </div>
                )}
                {previewing === m.id && (
                  <div className="chat-version" role="status">
                    <p>{t.previewing}</p>
                    <div>
                      <button type="button" className="st-btn st-btn-sm" onClick={() => void restore(m.id)}>
                        {t.restoreThis}
                      </button>
                      <button type="button" className="st-btn st-btn-sm st-btn-ghost" onClick={closePreview}>
                        {t.backToCurrent}
                      </button>
                    </div>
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
                {isFullBuild(buildState) ? (
                  <BuildProgress state={buildState} startedAt={buildStartedAt.current || Date.now()} />
                ) : (
                  <span className="chat-thinking">
                    <span className="chat-shimmer">{status ?? (pending ? t.working : t.undoing)}</span>
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <form className="chat-compose" onSubmit={onSubmit}>
        {credits && credits.used >= credits.limit && credits.extra <= 0 && (
          // Out of credits: one card with the way forward, instead of a red count.
          <div className="chat-out" role="status">
            <p className="chat-out-title">{t.outTitle}</p>
            {credits.guest ? (
              <p>{t.outGuest}</p>
            ) : (
            <p>
              {credits.next ? t.outUpgrade.replace("{plan}", credits.next.name).replace("{limit}", String(credits.next.limit)) : null}{" "}
              {(credits.next ? t.outWait : t.outWaitPaid).replace(
                "{date}",
                new Date(credits.resets).toLocaleDateString(locale, { day: "numeric", month: "short" }),
              )}
            </p>
            )}
            <div className="chat-out-actions">
              {credits.next && (
                <a className="st-btn st-btn-sm" href={choosePath(siteId, { plan: credits.next.plan, interval: "monthly" })}>
                  {t.outAction.replace("{plan}", credits.next.name)}
                </a>
              )}
              {credits.guest ? (
                <a className="st-btn st-btn-sm" href={`/studio/sign-in?mode=signup&next=${encodeURIComponent(`/studio/sites/${siteId}?publish=1`)}`}>
                  {all.guest.save}
                </a>
              ) : (
                <CreditPacks siteId={siteId} packs={credits.packs} on={credits.packsOn} onPaid={() => setCreditsVersion((v) => v + 1)} />
              )}
            </div>
          </div>
        )}
        {credits && (
          <p data-tour="credits" className={`chat-credits${credits.used >= credits.limit + credits.extra ? " is-out" : credits.limit + credits.extra - credits.used <= 2 ? " is-low" : ""}`}>
            {credits.guest
              ? (credits.used === 0 && messages.length > 0 ? t.creditsGuestBuilt : t.creditsGuest).replace("{used}", String(credits.used)).replace("{limit}", String(credits.limit))
              : t.creditsUsed
                  .replace("{used}", String(credits.used))
                  .replace("{limit}", String(credits.limit))
                  .replace("{date}", new Date(credits.resets).toLocaleDateString(locale, { day: "numeric", month: "short" }))}
            {credits.extra > 0 && <> · {t.creditsExtra.replace("{n}", String(credits.extra))}</>}
          </p>
        )}
        {error && (
          <p className="chat-error" role="alert">
            {error}
          </p>
        )}
        {enabled ? (
          <div
            data-tour="chat"
            className={`chat-box${dragging ? " is-drop" : ""}`}
            onDragOver={onDragOver}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
          >
            {dragging && <p className="chat-drop">{t.dropHere}</p>}
            {files.length > 0 && (
              <ul className="chat-files">
                {files.map((f) => (
                  <li key={f.key} className={f.url ? "" : "is-loading"}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file */}
                    {f.preview ? <img src={f.preview} alt="" /> : <Icon name="file" size={16} />}
                    <span className="chat-file-name">{f.url ? f.name : t.uploading}</span>
                    <button type="button" onClick={() => dropFile(f.key)} aria-label={t.remove.replace("{name}", f.name)} disabled={working}>
                      <Icon name="close" size={12} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, MAX))}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              rows={2}
              placeholder={t.placeholder}
              aria-label={t.inputLabel}
              disabled={working}
            />
            <div className="chat-box-foot">
              {uploads && (
                <>
                  <button
                    type="button"
                    className="chat-attach"
                    onClick={() => fileRef.current?.click()}
                    disabled={working || files.length >= MAX_FILES_PER_MESSAGE}
                    aria-label={t.attach}
                    title={`${t.attach}. ${t.attachHint.replace("{mb}", maxMb)}`}
                  >
                    <Icon name="paperclip" size={16} />
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    hidden
                    accept="image/jpeg,image/png,image/webp,image/gif,.pdf,.docx,.txt,.md,.csv"
                    onChange={(e) => {
                      if (e.target.files) addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </>
              )}
              <span>{t.newLine}</span>
              <button type="submit" className="chat-send" disabled={working || uploading || (!draft.trim() && files.length === 0)} aria-label={t.send}>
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
