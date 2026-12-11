import "server-only";
import { del, list } from "@vercel/blob";
import { after } from "next/server";
import { env, uploadsEnabled } from "@/lib/env";
import { siteFolder } from "@/lib/blob-files";

// Without a token the SDK signs in with Vercel OIDC and BLOB_STORE_ID.
const auth = () => (env.blobToken ? { token: env.blobToken } : {});

/** Deletes stored files by URL. A file that is already gone is not an error. */
export async function deleteFiles(urls: string[]): Promise<void> {
  if (!urls.length || !uploadsEnabled) return;
  await del(urls, auth());
}

/** Deletes everything a site stored: chat photos, documents and AI pictures. */
export async function deleteSiteFiles(siteId: string): Promise<number> {
  const prefix = siteFolder(siteId);
  if (!prefix || !uploadsEnabled) return 0;
  let removed = 0;
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, cursor, limit: 1000, ...auth() });
    if (page.blobs.length) await del(page.blobs.map((b) => b.url), auth());
    removed += page.blobs.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return removed;
}

/**
 * Runs file deletion after the response, so the owner never waits for it.
 * Outside a request (scripts, tests) it starts at once without waiting.
 */
export function deleteLater(task: () => Promise<unknown>, what: string): void {
  const run = () => task().catch((error) => console.error(`Deleting ${what} failed:`, error));
  try {
    after(run);
  } catch {
    void run();
  }
}

/** Deletes the files of several sites that were just deleted. */
export function deleteSitesFilesLater(siteIds: string[]): void {
  if (!siteIds.length) return;
  deleteLater(async () => {
    for (const id of siteIds) await deleteSiteFiles(id);
  }, `files of ${siteIds.length} site(s)`);
}
