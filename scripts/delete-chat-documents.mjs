// Deletes documents (PDF, Word, text, Markdown, CSV) that owners attached in
// the Studio chat before StacksGPT started deleting them after each message.
// Photos and AI pictures are left alone.
//
// Lists only by default. Add --delete to delete.
//   BLOB_READ_WRITE_TOKEN=... node scripts/delete-chat-documents.mjs
//   BLOB_READ_WRITE_TOKEN=... node scripts/delete-chat-documents.mjs --delete
//
// The rule matches lib/blob-files.ts (tests/private-documents.test.ts checks both).

import { del, head, list } from "@vercel/blob";
import { fileURLToPath } from "node:url";

const DOCUMENT_EXTENSIONS = new Set(["pdf", "docx", "txt", "md", "csv"]);
const DOCUMENT_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "text/markdown",
  "text/csv",
]);
const CHAT_UPLOAD = /^sites\/[A-Za-z0-9_-]+\/[a-f0-9-]{36}-attachment(?:\.([a-z0-9]{1,10}))?$/i;

export function isChatDocument(pathname, contentType) {
  const match = CHAT_UPLOAD.exec(pathname);
  if (!match) return false;
  const extension = (match[1] ?? "").toLowerCase();
  if (DOCUMENT_EXTENSIONS.has(extension)) return true;
  if (extension) return false;
  return Boolean(contentType && DOCUMENT_TYPES.has(contentType.split(";")[0].trim().toLowerCase()));
}

async function main() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    console.error("Set BLOB_READ_WRITE_TOKEN (Vercel > Storage > your Blob store > .env.local).");
    process.exit(1);
  }
  const remove = process.argv.includes("--delete");
  const found = [];
  let cursor;
  do {
    const page = await list({ prefix: "sites/", cursor, limit: 1000, token });
    for (const blob of page.blobs) {
      const typed = CHAT_UPLOAD.exec(blob.pathname) && !CHAT_UPLOAD.exec(blob.pathname)[1]
        ? (await head(blob.url, { token })).contentType
        : undefined;
      if (isChatDocument(blob.pathname, typed)) found.push(blob);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const bytes = found.reduce((sum, b) => sum + b.size, 0);
  console.log(`${found.length} chat document(s), ${(bytes / 1024 / 1024).toFixed(1)} MB.`);
  for (const b of found.slice(0, 20)) console.log(`  ${b.pathname}  ${b.uploadedAt.toISOString().slice(0, 10)}`);
  if (found.length > 20) console.log(`  ...and ${found.length - 20} more`);
  if (!remove) {
    console.log("Nothing deleted. Run again with --delete to delete them.");
    return;
  }
  for (let i = 0; i < found.length; i += 500) await del(found.slice(i, i + 500).map((b) => b.url), { token });
  console.log(`Deleted ${found.length}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
