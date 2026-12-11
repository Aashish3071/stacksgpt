import { beforeEach, describe, expect, it, vi } from "vitest";
import { isChatDocument, needsTypeCheck, siteFolder } from "@/lib/blob-files";
import { isChatDocument as scriptRule } from "../scripts/delete-chat-documents.mjs";

const blob = vi.hoisted(() => ({ list: vi.fn(), del: vi.fn() }));
vi.mock("@vercel/blob", () => blob);
vi.mock("@/lib/env", () => ({ env: { blobToken: "token" }, uploadsEnabled: true }));

const id = "0b5c7c1e-8f3a-4d2b-9a61-1c2d3e4f5a6b";
const cases: [string, string | undefined, boolean][] = [
  [`sites/site_abc123/${id}-attachment.pdf`, undefined, true],
  [`sites/site_abc123/${id}-attachment.DOCX`, undefined, true],
  [`sites/site_abc123/${id}-attachment.csv`, undefined, true],
  [`sites/site_abc123/${id}-attachment.png`, "application/pdf", false],
  [`sites/site_abc123/${id}-attachment.jpeg`, undefined, false],
  [`sites/site_abc123/${id}-attachment`, "image/png", false],
  [`sites/site_abc123/${id}-attachment`, undefined, false],
  [`sites/site_abc123/${id}-attachment`, "application/pdf", true],
  [`sites/site_abc123/${id}-photo.pdf`, undefined, false],
  [`sites/site_abc123/ai-hero.png`, undefined, false],
  [`other/site_abc123/${id}-attachment.pdf`, undefined, false],
  [`sites/a/b/${id}-attachment.pdf`, undefined, false],
];

describe("which stored files are chat documents", () => {
  it.each(cases)("%s (%s) -> %s", (path, type, expected) => {
    expect(isChatDocument(path, type)).toBe(expected);
  });

  it("the cleanup script uses the same rule", () => {
    for (const [path, type, expected] of cases) expect(scriptRule(path, type)).toBe(expected);
  });

  it("only files without an extension need their type read", () => {
    expect(needsTypeCheck(`sites/s_1/${id}-attachment`)).toBe(true);
    expect(needsTypeCheck(`sites/s_1/${id}-attachment.pdf`)).toBe(false);
  });

  it("never builds a folder that could reach other sites", () => {
    expect(siteFolder("site_Ab-c_12")).toBe("sites/site_Ab-c_12/");
    for (const bad of ["", "site", "../site_abc", "site/abc", "site abc"]) expect(siteFolder(bad)).toBeNull();
  });
});

describe("deleting a site's files", () => {
  beforeEach(() => {
    blob.list.mockReset();
    blob.del.mockReset();
  });

  it("lists the site's folder page by page and deletes each page", async () => {
    const { deleteSiteFiles } = await import("@/lib/blob-cleanup");
    blob.list
      .mockResolvedValueOnce({ blobs: [{ url: "https://x/a" }, { url: "https://x/b" }], hasMore: true, cursor: "c1" })
      .mockResolvedValueOnce({ blobs: [{ url: "https://x/c" }], hasMore: false });
    expect(await deleteSiteFiles("site_abc123")).toBe(3);
    expect(blob.list.mock.calls[0][0]).toMatchObject({ prefix: "sites/site_abc123/", token: "token" });
    expect(blob.list.mock.calls[1][0]).toMatchObject({ cursor: "c1" });
    expect(blob.del.mock.calls.map((c) => c[0])).toEqual([["https://x/a", "https://x/b"], ["https://x/c"]]);
  });

  it("touches nothing for an id that is not a site id", async () => {
    const { deleteSiteFiles } = await import("@/lib/blob-cleanup");
    expect(await deleteSiteFiles("../")).toBe(0);
    expect(blob.list).not.toHaveBeenCalled();
  });

  it("outside a request, deletion starts at once and a failure is only logged", async () => {
    const { deleteLater } = await import("@/lib/blob-cleanup");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    let ran = false;
    deleteLater(async () => {
      ran = true;
      throw new Error("store down");
    }, "test files");
    await new Promise((r) => setTimeout(r, 0));
    expect(ran).toBe(true);
    expect(errors).toHaveBeenCalled();
    errors.mockRestore();
  });
});
