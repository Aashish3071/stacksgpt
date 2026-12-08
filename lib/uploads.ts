import "server-only";

/**
 * Files owners attach in chat. They go straight from the browser to our
 * Vercel Blob store (see app/api/upload), under sites/{siteId}/. Photos can
 * be shown on the site; documents are read once and given to the AI.
 */

import { DOC_TYPES, IMAGE_TYPES, MAX_FILES_PER_MESSAGE, MAX_UPLOAD_BYTES, type Attachment } from "./upload-types";

export { DOC_TYPES, IMAGE_TYPES, MAX_FILES_PER_MESSAGE, MAX_UPLOAD_BYTES, type Attachment };
const MAX_DOC_CHARS = 12_000;


/** True only for a file in our Blob store that belongs to this site. */
export function isOwnUpload(url: unknown, siteId: string): url is string {
  if (typeof url !== "string" || url.length > 500) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.port && !u.username && !u.password &&
      u.hostname.endsWith(".public.blob.vercel-storage.com") && u.pathname.startsWith(`/sites/${siteId}/`);
  } catch {
    return false;
  }
}

export function readAttachments(value: unknown, siteId: string): Attachment[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((a): a is Attachment => Boolean(a) && typeof a === "object" && isOwnUpload((a as Attachment).url, siteId))
    .filter((a) => IMAGE_TYPES.includes(a.contentType) || DOC_TYPES.includes(a.contentType))
    .slice(0, MAX_FILES_PER_MESSAGE)
    .map((a) => ({ url: a.url, name: String(a.name ?? "file").slice(0, 120), contentType: a.contentType }));
}

export const isImage = (a: Attachment) => IMAGE_TYPES.includes(a.contentType);

/** The text of a document, shortened for the AI. Null if it cannot be read. */
export async function documentText(a: Attachment): Promise<string | null> {
  try {
    const res = await fetch(a.url, { signal: AbortSignal.timeout(20_000), cache: "no-store", redirect: "error" });
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_UPLOAD_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = Buffer.concat(chunks, length);
    let text = "";
    if (a.contentType === "application/pdf") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(bytes);
      text = (await extractText(pdf, { mergePages: true })).text as string;
    } else if (a.contentType.includes("wordprocessingml")) {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    } else {
      text = new TextDecoder().decode(bytes);
    }
    text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    return text ? text.slice(0, MAX_DOC_CHARS) : null;
  } catch (error) {
    console.error("Could not read attachment:", error);
    return null;
  }
}
