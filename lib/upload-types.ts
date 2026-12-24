/** Limits for files owners attach in chat; shared by the browser and the server. */

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const DOC_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/csv",
];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
/**
 * Guests (no account yet) get a smaller limit. The browser shrinks their
 * photos to fit before sending (lib/shrink-photo.ts).
 */
export const GUEST_MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
export const MAX_FILES_PER_MESSAGE = 6;
export type Attachment = { url: string; name: string; contentType: string };

const BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
};

/** The file's type, from the browser or else its extension. Null when we do not take it. */
export function uploadType(name: string, browserType: string): string | null {
  const type = browserType.split(";")[0].trim().toLowerCase();
  if (IMAGE_TYPES.includes(type) || DOC_TYPES.includes(type)) return type;
  return BY_EXTENSION[name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}
