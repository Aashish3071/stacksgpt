"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveSiteAction, type PublishState } from "@/app/studio/actions";
import { SiteView } from "@/components/site/SiteView";
import { Icon } from "@/components/ui/Icon";
import type { Place } from "@/lib/places/types";
import type { CategoryId, SiteContent } from "@/lib/sites/content";
import type { MessageRecord } from "@/lib/sites/store";
import { ChatPanel } from "./ChatPanel";
import { ManualPanel } from "./ManualPanel";
import { PublishPanel } from "./PublishPanel";

/**
 * The editor: chat with the AI or edit by hand on the left, the live
 * preview on the right, publishing in the top bar. Hand edits autosave;
 * AI changes are saved by the server before they reach the preview.
 */

type SaveState = { kind: "saved"; at?: string } | { kind: "dirty" } | { kind: "saving" } | { kind: "error"; message: string };

type Props = {
  siteId: string;
  initialCategory: CategoryId;
  initialContent: SiteContent;
  place: Place;
  aiEnabled: boolean;
  initialMessages: MessageRecord[];
  initialSlug: string | null;
  initialLive: PublishState | null;
};

const AUTOSAVE_MS = 900;

/** JSON with sorted keys, so key order never counts as a change. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v,
  );
}

export function Editor(props: Props) {
  const { siteId, place, aiEnabled, initialMessages, initialSlug } = props;
  const [content, setContent] = useState<SiteContent>(props.initialContent);
  const [category, setCategory] = useState<CategoryId>(props.initialCategory);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [tab, setTab] = useState<"chat" | "manual">(aiEnabled ? "chat" : "manual");
  const [save, setSave] = useState<SaveState>({ kind: "saved" });
  const [live, setLive] = useState<PublishState | null>(props.initialLive);
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [publishOpen, setPublishOpen] = useState(false);
  const [aiWorking, setAiWorking] = useState(false);
  const [flash, setFlash] = useState(0);

  const version = useRef(0);
  const savedVersion = useRef(0);
  const latest = useRef({ content, category });
  latest.current = { content, category };

  const update = useCallback((fn: (draft: SiteContent) => void) => {
    setContent((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    version.current += 1;
    setSave({ kind: "dirty" });
  }, []);

  const changeCategory = (id: CategoryId) => {
    setCategory(id);
    version.current += 1;
    setSave({ kind: "dirty" });
  };

  const saveNow = useCallback(async (): Promise<boolean> => {
    const v = version.current;
    if (v === savedVersion.current) return true;
    setSave({ kind: "saving" });
    const result = await saveSiteAction(siteId, latest.current.content, latest.current.category);
    if (!result.ok) {
      setSave({ kind: "error", message: result.message });
      return false;
    }
    savedVersion.current = Math.max(savedVersion.current, v);
    setSave(version.current === v ? { kind: "saved", at: result.savedAt } : { kind: "dirty" });
    return true;
  }, [siteId]);

  // Autosave hand edits after a short pause in typing.
  useEffect(() => {
    if (save.kind !== "dirty") return;
    const timer = setTimeout(() => void saveNow(), AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [content, category, save.kind, saveNow]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (version.current !== savedVersion.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  /** An AI change, already saved on the server. */
  const applyAiContent = useCallback((next: SiteContent) => {
    setContent(next);
    version.current += 1;
    savedVersion.current = version.current;
    setSave({ kind: "saved" });
    setFlash((n) => n + 1);
  }, []);

  const closePublish = useCallback(() => setPublishOpen(false), []);

  const hasChanges = live !== null && (stable(content) !== stable(live.content) || category !== live.category);

  const statusText =
    save.kind === "saving"
      ? "Saving…"
      : save.kind === "dirty"
        ? "Unsaved changes"
        : save.kind === "error"
          ? save.message
          : "Changes saved";

  const publishLabel = !live ? "Publish" : hasChanges ? "Update" : "Live";
  const address = live ? live.url.replace(/^https?:\/\//, "") : "Unpublished";

  return (
    <div className="ed" data-view={view}>
      <header className="ed-top">
        <div className="ed-top-left">
          <Link href="/studio" className="st-icon-btn" title="Your websites" aria-label="Back to your websites">
            <Icon name="arrowLeft" />
          </Link>
          <span className="ed-sep" aria-hidden />
          <h1 className="ed-title">{place.name}</h1>
          {place.demo && (
            <span className="st-badge" title="Demo mode is on, so this listing is not real.">
              Sample listing
            </span>
          )}
        </div>

        <div className="ed-device" role="group" aria-label="Preview size">
          <button
            type="button"
            className={device === "desktop" ? "is-on" : ""}
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            <Icon name="monitor" size={16} />
            Computer
          </button>
          <button
            type="button"
            className={device === "phone" ? "is-on" : ""}
            aria-pressed={device === "phone"}
            onClick={() => setDevice("phone")}
          >
            <Icon name="phone" size={16} />
            Phone
          </button>
        </div>

        <div className="ed-top-right">
          <p className={`ed-status is-${save.kind}`} role="status">
            {save.kind === "saved" && <Icon name="check" size={15} />}
            {save.kind === "saving" && <span className="st-spinner" aria-hidden />}
            <span>{statusText}</span>
          </p>
          <Link
            href={`/studio/sites/${siteId}/preview`}
            className="st-btn st-btn-ghost st-btn-sm ed-preview-link"
            target="_blank"
          >
            <Icon name="eye" size={16} />
            Preview
          </Link>
          <div className="ed-publish">
            <button
              type="button"
              className={`st-btn st-btn-sm ed-publish-btn ${live && !hasChanges ? "is-live" : ""}`}
              aria-expanded={publishOpen}
              onClick={() => setPublishOpen((o) => !o)}
            >
              {live ? <span className={`ed-live-dot ${hasChanges ? "is-pending" : ""}`} aria-hidden /> : <Icon name="globe" size={16} />}
              {publishLabel}
            </button>
            {publishOpen && (
              <PublishPanel
                siteId={siteId}
                businessName={place.name}
                initialSlug={live?.slug ?? initialSlug}
                live={live}
                hasChanges={hasChanges}
                beforePublish={saveNow}
                onPublished={setLive}
                onUnpublished={() => setLive(null)}
                onClose={closePublish}
              />
            )}
          </div>
        </div>
      </header>

      <div className="ed-workspace-switch" role="group" aria-label="Workspace view">
        <button aria-pressed={view === "edit"} onClick={() => setView("edit")}><Icon name="sliders" size={15} /> Edit website</button>
        <button aria-pressed={view === "preview"} onClick={() => setView("preview")}><Icon name="eye" size={15} /> Preview only</button>
      </div>
      <div className="ed-main">
        <aside className="ed-panel" aria-label="Edit your website">
          <div className="ed-tabs" role="tablist" aria-label="How to edit">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "chat"}
              className={tab === "chat" ? "is-on" : ""}
              onClick={() => setTab("chat")}
            >
              <Icon name="chat" size={16} />
              Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "manual"}
              className={tab === "manual" ? "is-on" : ""}
              onClick={() => setTab("manual")}
            >
              <Icon name="sliders" size={16} />
              Edit manually
            </button>
          </div>

          {/* Kept mounted so the conversation survives switching tabs. */}
          <div className="ed-tab-chat" hidden={tab !== "chat"}>
            <ChatPanel
              siteId={siteId}
              enabled={aiEnabled}
              initialMessages={initialMessages}
              beforeSend={saveNow}
              onContent={applyAiContent}
              onWorking={setAiWorking}
            />
          </div>
          {tab === "manual" && (
            <div className="ed-tab-manual">
              <ManualPanel
                siteId={siteId}
                place={place}
                content={content}
                category={category}
                update={update}
                changeCategory={changeCategory}
              />
            </div>
          )}
        </aside>

        <section className={`ed-preview ${aiWorking ? "is-working" : ""}`} aria-label="Website preview" aria-busy={aiWorking}>
          {aiWorking && <div className="ed-progress" aria-hidden />}
          {aiWorking && (
            <p className="ed-working" role="status">
              <span className="st-spinner" aria-hidden />
              Updating your website
            </p>
          )}
          <div
            key={flash}
            className={`ed-frame is-${device} ${flash ? "is-flash" : ""}`}
            onClickCapture={(e) => {
              // Links in the preview should not leave the editor.
              if ((e.target as HTMLElement).closest("a")) e.preventDefault();
            }}
          >
            <div className="ed-chrome"><span className="ed-draft-label">Website preview</span>
              <span className="ed-url">
                <Icon name={live ? "globe" : "info"} size={12} />
                {address}
              </span>
            </div>
            <SiteView place={place} content={content} category={category} />
          </div>
        </section>
      </div>
    </div>
  );
}
