import { describe, expect, it } from "vitest";
import { keepOwnPhotos } from "@/lib/sites/chat";
import type { SiteContent } from "@/lib/sites/content";
import { uploadType } from "@/lib/upload-types";
import { isOwnUpload, readAttachments } from "@/lib/uploads";

const SITE = "site_abc";
const OWN = `https://x1y2.public.blob.vercel-storage.com/sites/${SITE}/menu-Ab12.pdf`;

describe("isOwnUpload", () => {
  it("accepts this site's files in our Blob store", () => {
    expect(isOwnUpload(OWN, SITE)).toBe(true);
  });
  it("rejects other sites, other hosts and plain http", () => {
    expect(isOwnUpload(OWN.replace(SITE, "site_other"), SITE)).toBe(false);
    expect(isOwnUpload(`https://evil.com/sites/${SITE}/a.png`, SITE)).toBe(false);
    expect(isOwnUpload(`https://evil.com/.public.blob.vercel-storage.com/sites/${SITE}/a.png`, SITE)).toBe(false);
    expect(isOwnUpload(OWN.replace("https:", "http:"), SITE)).toBe(false);
    expect(isOwnUpload(42, SITE)).toBe(false);
  });
});

describe("readAttachments", () => {
  it("keeps only known types from this site, at most six", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ url: OWN.replace("menu", `p${i}`), name: `p${i}.png`, contentType: "image/png" }));
    expect(readAttachments(many, SITE)).toHaveLength(6);
    expect(readAttachments([{ url: OWN, name: "x.exe", contentType: "application/x-msdownload" }], SITE)).toEqual([]);
    expect(readAttachments("nope", SITE)).toEqual([]);
    expect(readAttachments([{ url: OWN, name: "menu.pdf", contentType: "application/pdf" }], SITE)).toHaveLength(1);
  });
});

describe("uploadType", () => {
  it("uses the browser type, else the extension", () => {
    expect(uploadType("a.png", "image/png")).toBe("image/png");
    expect(uploadType("notes.md", "")).toBe("text/markdown");
    expect(uploadType("Menu.DOCX", "")).toContain("wordprocessingml");
    expect(uploadType("clip.mov", "video/quicktime")).toBeNull();
  });
});

describe("keepOwnPhotos", () => {
  const base = { photos: [{ url: "https://a/1.png" }, { url: "https://a/2.png" }] } as unknown as SiteContent;
  it("keeps the photos when the reply leaves them out", () => {
    expect(keepOwnPhotos(base, {} as SiteContent).photos).toEqual(base.photos);
  });
  it("drops photos the owner did not upload, and duplicates", () => {
    const after = { photos: [{ url: "https://a/2.png", alt: "Shop front" }, { url: "https://evil/x.png" }, { url: "https://a/2.png" }] } as unknown as SiteContent;
    expect(keepOwnPhotos(base, after).photos).toEqual([{ url: "https://a/2.png", alt: "Shop front" }]);
  });
});
