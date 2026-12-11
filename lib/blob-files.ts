/**
 * Which stored files are chat documents. Shared by the server and the
 * one-off cleanup script, so both agree on what may be deleted.
 *
 * Chat uploads are stored as sites/{siteId}/{uuid}-attachment{.ext}
 * (components/studio/ChatPanel.tsx, checked in app/api/upload). Photos are
 * kept, since they can be on the public website; documents (PDF, Word, text,
 * Markdown, CSV) are only read once by the AI.
 */

const DOCUMENT_EXTENSIONS = new Set(["pdf", "docx", "txt", "md", "csv"]);
const DOCUMENT_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/csv",
]);

const CHAT_UPLOAD = /^sites\/[A-Za-z0-9_-]+\/[a-f0-9-]{36}-attachment(?:\.([a-z0-9]{1,10}))?$/i;

/**
 * True for a chat document. The extension decides; a file with no extension
 * counts only when its stored type is a document type, so a pasted photo
 * with no name is never taken for one.
 */
export function isChatDocument(pathname: string, contentType?: string): boolean {
  const match = CHAT_UPLOAD.exec(pathname);
  if (!match) return false;
  const extension = (match[1] ?? "").toLowerCase();
  if (DOCUMENT_EXTENSIONS.has(extension)) return true;
  if (extension) return false;
  return Boolean(contentType && DOCUMENT_TYPES.has(contentType.split(";")[0].trim().toLowerCase()));
}

/** True for a chat upload with no extension, whose stored type must be read to tell. */
export function needsTypeCheck(pathname: string): boolean {
  const match = CHAT_UPLOAD.exec(pathname);
  return Boolean(match && !match[1]);
}

/** The folder of one site's files, or null for an id that could reach other sites. */
export function siteFolder(siteId: string): string | null {
  return /^[A-Za-z0-9_-]{6,64}$/.test(siteId) ? `sites/${siteId}/` : null;
}
