"use client";

import { trackOnce } from "@/lib/track";
import Link from "@/components/studio/StudioLink";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveSiteAction, swapImageAction, type PublishState } from "@/app/studio/actions";
import { upload as uploadClient, uploadPresigned } from "@vercel/blob/client";
import { CodeFrame } from "@/components/site/CodeFrame";
import { SiteView } from "@/components/site/SiteView";
import { Icon, WhatsAppIcon } from "@/components/ui/Icon";
import type { Place } from "@/lib/places/types";
import type { CategoryId, SiteContent } from "@/lib/sites/content";
import { isPageKey, PAGE_KEYS, pageHtml, type PageKey } from "@/lib/sites/pages";
import type { MessageRecord } from "@/lib/sites/store";
import { BriefPanel } from "./BriefPanel";
import { ChatPanel, type BuildRequest, type QueuedComment } from "./ChatPanel";
import { CommentLayer } from "./CommentLayer";
import { DirectoryPreview } from "./DirectoryPreview";
import { useI18n } from "./I18n";
import { GettingStarted, GuestSavePrompt, LiveCelebration, useGuideProgress } from "./Onboarding";
import { PlanIntentNudge } from "./PlanIntent";
import { PublishPanel } from "./PublishPanel";
import { SettingsPanel } from "./SettingsPanel";
import { WhatsAppCard } from "./WhatsAppCard";
import { suggestedWhatsapp } from "@/lib/sites/whatsapp";
import { Tour, TourReplay, tourSeen, type TourStep } from "./Tour";

/**
 * The editor: the AI builds and changes the site. The owner chats on the
 * left, or clicks any part of the live preview on the right and leaves a
 * comment on it. Publishing is in the top bar. The few settings (type of
 * business, language, delete) autosave; AI changes are saved by the server
 * before they reach the preview.
 */

type SaveState = { kind: "saved"; at?: string } | { kind: "dirty" } | { kind: "saving" } | { kind: "error"; message: string };

type Props = {
  siteId: string;
  initialCategory: CategoryId;
  initialContent: SiteContent;
  place: Place;
  aiEnabled: boolean;
  /** File storage is set up, so chat can take photos and documents. */
  uploadsEnabled?: boolean;
  uploadsPresigned?: boolean;
  initialMessages: MessageRecord[];
  initialSlug: string | null;
  initialLive: PublishState | null;
  /** Set for a guest (no account yet): their site is kept this many days unless they save it. */
  guestDays?: number;
  /** The plan shows a WhatsApp button on the site. */
  whatsappButton: boolean;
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
  const guest = props.guestDays !== undefined;
  // Signing up keeps this site and opens publishing when they come back.
  const saveHref = `/studio/sign-in?mode=signup&next=${encodeURIComponent(`/studio/sites/${siteId}?publish=1`)}`;
  const [content, setContent] = useState<SiteContent>(props.initialContent);
  /** An earlier version shown in the preview while the owner decides whether to restore it. */
  const [previewContent, setPreviewContent] = useState<SiteContent | null>(null);
  const shown = previewContent ?? content;
  // Ad tracking: the first time this site gets its AI-built page.
  useEffect(() => {
    if (content.code) trackOnce("site_built", siteId);
  }, [content.code, siteId]);
  const [category, setCategory] = useState<CategoryId>(props.initialCategory);
  const [device, setDevice] = useState<"desktop" | "phone" | "directory">("desktop");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [queued, setQueued] = useState<QueuedComment | null>(null);
  const [codeFrame, setCodeFrame] = useState<HTMLIFrameElement | null>(null);
  // The page shown in the preview, and the one chat changes and comments apply to.
  const [page, setPage] = useState<PageKey>("home");
  // Asks the AI to design and code the page; sent through the chat so its reply shows there.
  const [build, setBuild] = useState<BuildRequest | null>(null);
  // The business questions: "first" before the first build, "edit" when reopened.
  const [brief, setBrief] = useState<"first" | "edit" | null>(null);
  const startBuild = useCallback(() => setBuild((b) => ({ id: (b?.id ?? 0) + 1, request: "" })), []);
  const buildOnePage = (p: PageKey) => p !== "home" && setBuild((b) => ({ id: (b?.id ?? 0) + 1, request: "", page: p }));
  useEffect(() => {
    // The first time a site without an AI-coded page is opened, the owner is
    // asked a few questions (unless already answered), then the AI builds it.
    if (!aiEnabled || props.initialContent.code) return;
    const key = `sg_build_${siteId}`;
    if (sessionStorage.getItem(key)) return;
    if (!props.initialContent.brief) return setBrief("first");
    sessionStorage.setItem(key, "1");
    startBuild();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);
  const [save, setSave] = useState<SaveState>({ kind: "saved" });
  const [live, setLive] = useState<PublishState | null>(props.initialLive);
  const [view, setView] = useState<"edit" | "preview">("edit");
  // Phones and narrow tablets show the chat or the preview, not both, so
  // comments are made on the preview itself (see CommentLayer below).
  const narrow = useNarrow();
  const commenting = view === "edit" || narrow;
  const [publishOpen, setPublishOpen] = useState(false);
  // Back from confirming ownership (?publish=1): reopen publishing.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("publish") !== "1") return;
    setPublishOpen(true);
    url.searchParams.delete("publish");
    window.history.replaceState(null, "", url);
  }, []);
  const [aiWorking, setAiWorking] = useState(false);
  const [whatsappLater, setWhatsappLater] = useState(true);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  // From the dashboard, the plan page or the "you now have" dialog (?whatsapp=1).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("whatsapp") !== "1") return;
    setWhatsappOpen(true);
    url.searchParams.delete("whatsapp");
    window.history.replaceState(null, "", url);
  }, []);
  useEffect(() => setWhatsappLater(localStorage.getItem(`sg_wa_later_${siteId}`) === "1"), [siteId]);
  const [flash, setFlash] = useState(0);
  const { t: all, msg } = useI18n();
  const t = all.editor;
  // First-run help: a checklist until the first publish, then a "you're live" screen.
  const [guide, markGuide] = useGuideProgress(siteId);
  const [firstRun] = useState(props.initialLive === null);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (device === "phone" || view === "preview") markGuide({ checked: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- markGuide is stable in effect
  }, [device, view]);
  useEffect(() => {
    if (save.kind === "dirty" || flash > 0) markGuide({ edited: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- markGuide is stable in effect
  }, [save.kind, flash]);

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

  // Leaving for another Studio page is instant, so an edit made just before
  // (still waiting for the autosave above) is saved on the way out.
  useEffect(
    () => () => {
      if (version.current === savedVersion.current) return;
      savedVersion.current = version.current;
      void saveSiteAction(siteId, latest.current.content, latest.current.category).catch(() => {});
    },
    [siteId],
  );

  /** An AI change, already saved on the server. */
  const applyAiContent = useCallback((next: SiteContent) => {
    setContent(next);
    version.current += 1;
    savedVersion.current = version.current;
    setSave({ kind: "saved" });
    setFlash((n) => n + 1);
  }, []);

  // Goes up when a picture is swapped, so the chat panel counts the credit it used.
  const [creditUses, setCreditUses] = useState(0);

  /** Swaps one picture or sets the logo, from a file the owner picks or a new AI picture. */
  const swapImage = useCallback(
    async (target: string, change: { file?: File; describe?: string; context?: string }): Promise<string | null> => {
      if (!(await saveNow())) return all.chat.saveFirstFailed;
      let uploaded: string | undefined;
      if (change.file) {
        const ext = change.file.name.match(/\.(png|jpe?g|webp)$/i)?.[0] ?? "";
        try {
          const blob = await (props.uploadsPresigned ? uploadPresigned : uploadClient)(`sites/${siteId}/${crypto.randomUUID()}-${target === "logo" ? "logo" : "photo"}${ext}`, change.file, {
            access: "public",
            handleUploadUrl: "/api/upload",
            clientPayload: JSON.stringify({ siteId }),
            contentType: change.file.type,
          });
          uploaded = blob.url;
        } catch {
          return all.chat.uploadFailed.replace("{name}", change.file.name);
        }
      }
      setAiWorking(true);
      try {
        const result = await swapImageAction(siteId, target, { upload: uploaded, describe: change.describe, context: change.context });
        if (!result.ok) return result.message;
        applyAiContent(result.content);
        setCreditUses((n) => n + 1);
        return null;
      } finally {
        setAiWorking(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- t and all follow the locale
    [siteId, saveNow, applyAiContent, props.uploadsPresigned],
  );

  // Preview only: the site's own menu links switch pages here, like on the
  // live site, and no other link goes anywhere (never a new tab). While
  // comments are on, CommentLayer takes every tap instead.
  useEffect(() => {
    if (!codeFrame || commenting) return;
    let cleanup = () => {};
    const attach = () => {
      cleanup();
      const doc = codeFrame.contentDocument;
      if (!doc) return;
      const onClick = (e: MouseEvent) => {
        const a = (e.target as Element | null)?.closest?.("a");
        if (!a) return;
        e.preventDefault();
        const href = a.getAttribute("href") ?? "";
        const p = href.match(/^#sg-page-(\w+)$/)?.[1];
        if (p && isPageKey(p)) setPage(p);
      };
      doc.addEventListener("click", onClick);
      cleanup = () => doc.removeEventListener("click", onClick);
    };
    attach();
    codeFrame.addEventListener("load", attach);
    return () => {
      codeFrame.removeEventListener("load", attach);
      cleanup();
    };
  }, [codeFrame, commenting]);

  const closePublish = useCallback(() => setPublishOpen(false), []);
  const closeCelebration = useCallback(() => setCelebrate(false), []);

  // A guest's preview is ready: ask once to save it (sign up) for 10 more credits.
  const [guestPrompt, setGuestPrompt] = useState(false);
  const builtForGuest = guest && Boolean(content.code) && !aiWorking && (!content.job || content.job.done);
  useEffect(() => {
    if (!builtForGuest || sessionStorage.getItem(`sg_guest_prompt_${siteId}`)) return;
    sessionStorage.setItem(`sg_guest_prompt_${siteId}`, "1");
    setGuestPrompt(true);
  }, [builtForGuest, siteId]);
  const closeGuestPrompt = useCallback(() => setGuestPrompt(false), []);

  const onPublished = useCallback(
    (state: PublishState) => {
      if (firstRun && !live) {
        setPublishOpen(false);
        setCelebrate(true);
      }
      setLive(state);
    },
    [firstRun, live],
  );

  const hasChanges = live !== null && (stable(content) !== stable(live.content) || category !== live.category);

  const statusText =
    save.kind === "saving"
      ? t.saving
      : save.kind === "dirty"
        ? t.unsaved
        : save.kind === "error"
          ? msg(save.message)
          : t.saved;

  // The WhatsApp button. Until it is on, the plan's owner is asked above the
  // chat (until closed), and the preview keeps a one-tap "Add" where the button
  // will be. The same card then holds its number and the call button choice.
  const canWhatsapp = props.whatsappButton && !guest && Boolean(content.code);
  const hasWhatsapp = Boolean(content.contact.whatsapp.trim());
  const suggested = canWhatsapp ? suggestedWhatsapp(content, place) : undefined;
  const showWhatsapp = canWhatsapp && !settingsOpen && !aiWorking && (whatsappOpen || (!hasWhatsapp && !whatsappLater));
  const setContact = (contact: Partial<SiteContent["contact"]>) => {
    update((d) => void Object.assign(d.contact, contact));
    setWhatsappOpen(true);
  };
  const whatsappCard = showWhatsapp && (
    <WhatsAppCard
      key={hasWhatsapp ? "on" : "off"}
      place={place}
      contact={content.contact}
      suggested={suggested}
      onChange={setContact}
      onClose={() => {
        localStorage.setItem(`sg_wa_later_${siteId}`, "1");
        setWhatsappLater(true);
        setWhatsappOpen(false);
      }}
    />
  );

  const pageMissing = Boolean(shown.code) && pageHtml(shown.code!, page) === null;
  const pagePart = page === "home" ? "" : `/${page}`;
  const publishLabel = !live ? t.publish : hasChanges ? t.update : t.live;
  const address = live ? live.url.replace(/^https?:\/\//, "") : t.unpublished;

  // First-time tour: once the site is built and nothing else is on screen.
  const tt = all.tour;
  const showEdit = () => narrow && setView("edit");
  const showSite = () => {
    if (!narrow) return;
    setDevice((d) => (d === "directory" ? "desktop" : d));
    setView("preview");
  };
  const tourSteps: TourStep[] = [
    { title: tt.edWelcomeTitle, text: tt.edWelcomeText },
    { target: "chat", title: tt.edChatTitle, text: tt.edChatText, before: showEdit },
    { target: "comment", title: tt.edCommentTitle, text: narrow ? tt.edCommentTextTouch : tt.edCommentText, before: showSite },
    { target: "credits", title: tt.edCreditsTitle, text: guest ? tt.edCreditsGuest : tt.edCreditsText, before: showEdit },
    { target: "preview", title: tt.edPreviewTitle, text: tt.edPreviewText, before: showEdit },
    { target: "directory", title: tt.edDirTitle, text: tt.edDirText },
    guest
      ? { target: "publish", title: tt.edSaveTitle, text: tt.edSaveText }
      : { target: "publish", title: tt.edPublishTitle, text: tt.edPublishText },
  ];
  // The site alone, in a new tab: no comment layer, so taps work like on the live site.
  const previewHref = `/studio/sites/${siteId}/preview${page === "home" ? "" : `?page=${page}`}`;
  const commentsOn = aiEnabled && !pageMissing && commenting && !previewContent;
  const tourReady =
    aiEnabled && Boolean(content.code) && !aiWorking && !brief && !publishOpen && !celebrate && !guestPrompt && !previewContent && (!content.job || Boolean(content.job.done));

  return (
    <div className="ed" data-view={view}>
      <header className="ed-top">
        <div className="ed-top-left">
          {!guest && (
            <>
              <Link href={`/studio/sites/${siteId}/home`} className="st-icon-btn" title={t.yourWebsites} aria-label={t.back}>
                <Icon name="arrowLeft" />
              </Link>
              <span className="ed-sep" aria-hidden />
            </>
          )}
          <h1 className="ed-title">{place.name}</h1>
          {place.demo && (
            <span className="st-badge" title={t.sampleTitle}>
              {t.sample}
            </span>
          )}
        </div>

        <div className="ed-device" role="group" aria-label={t.previewSize}>
          <button
            type="button"
            className={device === "desktop" ? "is-on" : ""}
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            <Icon name="monitor" size={16} />
            {t.computer}
          </button>
          <button
            type="button"
            className={device === "phone" ? "is-on" : ""}
            aria-pressed={device === "phone"}
            onClick={() => setDevice("phone")}
          >
            <Icon name="phone" size={16} />
            {t.phone}
          </button>
          <button
            type="button"
            data-tour="directory"
            className={device === "directory" ? "is-on" : ""}
            aria-pressed={device === "directory"}
            onClick={() => setDevice("directory")}
          >
            <Icon name="globe" size={16} />
            {t.dirTab}
          </button>
        </div>

        <div className="ed-top-right">
          <p className={`ed-status is-${save.kind}`} role="status">
            {save.kind === "saved" && <Icon name="check" size={15} />}
            {save.kind === "saving" && <span className="st-spinner" aria-hidden />}
            <span>{statusText}</span>
          </p>
          <Link
            href={previewHref}
            className="st-btn st-btn-ghost st-btn-sm ed-preview-link"
            data-tour="preview"
            target="_blank"
            onClick={() => markGuide({ checked: true })}
          >
            <Icon name="eye" size={16} />
            {t.preview}
          </Link>
          {guest ? (
            // Guests save the site by signing up; publishing opens straight after.
            <Link href={saveHref} className="st-btn st-btn-sm ed-publish-btn ed-save-btn" data-tour="publish">
              <Icon name="check" size={16} />
              {all.guest.save}
            </Link>
          ) : (
          <div className="ed-publish">
            <button
              type="button"
              data-tour="publish"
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
                onPublished={onPublished}
                onUnpublished={() => setLive(null)}
                onClose={closePublish}
              />
            )}
          </div>
          )}
        </div>
      </header>

      <div className="ed-workspace-switch" role="group" aria-label={t.workspaceView}>
        <button aria-pressed={view === "edit"} onClick={() => setView("edit")}><Icon name="sliders" size={15} /> {t.editWebsite}</button>
        <button
          data-tour="preview"
          aria-pressed={view === "preview" && !(narrow && device === "directory")}
          onClick={() => {
            if (narrow && device === "directory") setDevice("desktop");
            setView("preview");
          }}
        >
          <Icon name="eye" size={15} /> {narrow ? t.preview : t.previewOnly}
        </button>
        {/* Phones have no preview-size buttons, so the directory preview gets its own tab here. */}
        {narrow && (
          <button
            data-tour="directory"
            aria-pressed={view === "preview" && device === "directory"}
            onClick={() => {
              setDevice("directory");
              setView("preview");
            }}
          >
            <Icon name="globe" size={15} /> {t.dirTab}
          </button>
        )}
      </div>
      <div className="ed-main">
        <aside className="ed-panel" aria-label={t.editPanel}>
          {guest && (
            <div className="ed-guest" role="note">
              <p className="ed-guest-title">{all.guest.title}</p>
              <p>{all.guest.text.replace("{days}", String(props.guestDays))}</p>
              <Link href={saveHref} className="st-btn st-btn-sm">
                {all.guest.save}
              </Link>
            </div>
          )}
          {!guest && firstRun && !live && !guide.hidden && (
            <GettingStarted
              progress={guide}
              onHide={() => markGuide({ hidden: true })}
              onPublish={() => setPublishOpen(true)}
              tour={<TourReplay id="editor" label={all.tour.replay} />}
            />
          )}
          <div className="ed-panel-bar">
            <p className="ed-panel-title">
              <Icon name="chat" size={16} />
              {t.chat}
            </p>
            {aiEnabled && (
              <button
                type="button"
                className="st-icon-btn"
                disabled={aiWorking}
                onClick={() => setBrief("edit")}
                aria-label={all.brief.open}
                title={`${all.brief.open}: ${all.brief.openHint}`}
              >
                <Icon name="info" size={16} />
              </button>
            )}
            {aiEnabled && (
              <button
                type="button"
                className="ed-redesign"
                disabled={aiWorking}
                onClick={startBuild}
                title={all.chat.redesignHint}
              >
                <Icon name="sparkle" size={15} />
                {content.code ? all.chat.redesign : all.chat.design}
              </button>
            )}
            {canWhatsapp && (
              <button
                type="button"
                className={`st-icon-btn ed-wa-btn ${showWhatsapp ? "is-on" : ""}`}
                disabled={aiWorking}
                onClick={() => {
                  setWhatsappOpen(!whatsappOpen || settingsOpen);
                  setSettingsOpen(false);
                }}
                aria-expanded={showWhatsapp}
                aria-label={all.plan.features.whatsapp}
                title={all.plan.features.whatsapp}
              >
                <WhatsAppIcon size={17} />
              </button>
            )}
            <button
              type="button"
              className={`st-icon-btn ${settingsOpen ? "is-on" : ""}`}
              onClick={() => setSettingsOpen((o) => !o)}
              aria-expanded={settingsOpen}
              aria-label={all.comment.settings}
              title={all.comment.settings}
            >
              <Icon name="sliders" size={16} />
            </button>
          </div>
          {settingsOpen && (
            <SettingsPanel
              siteId={siteId}
              siteName={content.label || place.name}
              addressLabel={live ? address : null}
              content={content}
              category={category}
              update={update}
              changeCategory={changeCategory}
              onClose={() => setSettingsOpen(false)}
              ownDetails={place.id.startsWith("own_")}
              place={place}
              whatsappButton={props.whatsappButton}
            />
          )}
          {!(narrow && view === "preview") && whatsappCard}
          <div className="ed-tab-chat">
            <ChatPanel
              siteId={siteId}
              enabled={aiEnabled}
              initialMessages={initialMessages}
              beforeSend={saveNow}
              onContent={applyAiContent}
              onPreview={setPreviewContent}
              onWorking={setAiWorking}
              queued={queued}
              build={build}
              page={page}
              creditUses={creditUses}
              uploads={props.uploadsEnabled}
              guest={guest}
              presigned={props.uploadsPresigned}
            />
          </div>
        </aside>

        <section className={`ed-preview ${aiWorking ? "is-working" : ""}`} aria-label={t.websitePreview} aria-busy={aiWorking}>
          {aiWorking && <div className="ed-progress" aria-hidden />}
          {aiWorking && (
            <p className="ed-working" role="status">
              <span className="st-spinner" aria-hidden />
              {t.updating}
            </p>
          )}
          {device === "directory" ? (
            <DirectoryPreview place={place} content={shown} category={category} />
          ) : (
          <>
          {/* Phones: the hint sits above the site instead of over it (it hid the site's call button),
              and the site can be opened alone, where a tap never opens the comment box. It is
              outside the frame, whose click handler stops links. */}
          {/* Phones show the chat or the preview: the card is on the one in front. */}
          {narrow && view === "preview" && whatsappCard}
          {narrow && (
            <div className="ed-phone-bar">
              {commentsOn && (
                <p className="ed-phone-hint">
                  <Icon name="chat" size={14} />
                  {all.comment.hintTap}
                </p>
              )}
              <Link href={previewHref} className="st-btn st-btn-ghost st-btn-sm ed-phone-preview" target="_blank" onClick={() => markGuide({ checked: true })}>
                <Icon name="external" size={15} />
                {t.openPreview}
              </Link>
            </div>
          )}
          <div
            key={flash}
            data-tour="comment"
            className={`ed-frame is-${device} ${flash ? "is-flash" : ""}`}
            onClickCapture={(e) => {
              // Links in the preview should not leave the editor.
              if ((e.target as HTMLElement).closest("a")) e.preventDefault();
            }}
          >
            <div className="ed-chrome"><span className="ed-draft-label">{t.websitePreview}</span>
              <span className="ed-url">
                <Icon name={live ? "globe" : "info"} size={12} />
                {address}
                {live && pagePart}
              </span>
            </div>
            {shown.code && (
              <nav className="ed-pages" aria-label={t.pages.label}>
                {PAGE_KEYS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-current={p === page ? "page" : undefined}
                    className={pageHtml(shown.code!, p) === null ? "is-missing" : ""}
                    onClick={() => setPage(p)}
                  >
                    {t.pages[p]}
                  </button>
                ))}
              </nav>
            )}
            {shown.code && pageMissing ? (
              <div className="ed-page-missing">
                <p>{t.pages.missing}</p>
                {aiEnabled && (
                  <button type="button" className="st-btn st-btn-sm" disabled={aiWorking} onClick={() => buildOnePage(page)}>
                    {t.pages.build}
                  </button>
                )}
              </div>
            ) : shown.code ? (
              <CodeFrame ref={setCodeFrame} className="ed-code" place={place} content={shown} title={t.websitePreview} page={page} whatsappButton={props.whatsappButton} />
            ) : (
              <SiteView place={place} content={shown} category={category} editable={aiEnabled} />
            )}
            {canWhatsapp && !hasWhatsapp && !aiWorking && !pageMissing && (
              <button type="button" className="ed-wa-ghost" onClick={() => (suggested ? setContact({ whatsapp: suggested }) : setWhatsappOpen(true))}>
                <WhatsAppIcon size={20} />
                {all.manual.whatsappAddButton}
              </button>
            )}
            {commentsOn && (
              <CommentLayer
                key={shown.code ? "code" : "blocks"}
                touch={narrow}
                hint={!narrow}
                frame={shown.code ? codeFrame : undefined}
                // Guests attach files in chat; swapping pictures in place comes with an account.
                onImage={shown.code && props.uploadsEnabled && !guest ? swapImage : undefined}
                disabled={aiWorking}
                onSend={(target, label, text) => {
                  setQueued((q) => ({ id: (q?.id ?? 0) + 1, target, label, text }));
                  // On a phone the chat is a separate view: go there to see the AI's reply.
                  if (narrow) setView("edit");
                }}
              />
            )}
          </div>
          </>
          )}
        </section>
      </div>
      {brief && (
        <BriefPanel
          siteId={siteId}
          brief={content.brief}
          googleWebsite={place.website}
          firstRun={brief === "first"}
          onCancel={brief === "edit" ? () => setBrief(null) : undefined}
          onDone={(next) => {
            if (next) applyAiContent(next);
            setBrief(null);
            sessionStorage.setItem(`sg_build_${siteId}`, "1");
            startBuild();
          }}
        />
      )}
      {!guest && <PlanIntentNudge siteId={siteId} ready={Boolean(content.code) && !aiWorking && !brief} />}
      {guest && guestPrompt && <GuestSavePrompt saveHref={saveHref} onClose={closeGuestPrompt} />}
      <Tour id="editor" steps={tourSteps} ready={tourReady} labels={tt} />
      {/* A change is not live until Update is pressed: point at it, once after each time the site was published. */}
      {live && (
        <Tour
          key={live.publishedAt}
          id={`update_${siteId}_${live.publishedAt}`}
          steps={[{ target: "publish", title: tt.updateTitle, text: tt.updateText, action: { label: t.update, run: () => setPublishOpen(true) } }]}
          ready={tourReady && tourSeen("editor") && hasChanges && save.kind === "saved" && !settingsOpen && !showWhatsapp}
          labels={{ ...tt, skip: tt.updateLater }}
        />
      )}
      {celebrate && live && <LiveCelebration siteId={siteId} name={place.name} url={live.url} onClose={closeCelebration} />}
    </div>
  );
}

/** True at the width where the editor shows the chat or the preview, not both (studio.css, max-width 900px). */
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}
