import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { appPath, isAppHost } from "@/lib/app-host";

describe("Studio links on the app host", () => {
  it("drops the /studio prefix, so a click is not answered with a redirect", () => {
    expect(appPath("/studio", true)).toBe("/");
    expect(appPath("/studio?list=1", true)).toBe("/?list=1");
    expect(appPath("/studio/sites/site_1/home", true)).toBe("/sites/site_1/home");
    expect(appPath("/studio/sign-in?next=%2Fstudio", true)).toBe("/sign-in?next=%2Fstudio");
  });

  it("leaves every other address alone", () => {
    expect(appPath("/studio/account", false)).toBe("/studio/account");
    expect(appPath("/studios", true)).toBe("/studios");
    expect(appPath("/pricing", true)).toBe("/pricing");
    expect(appPath("https://example.com/studio", true)).toBe("https://example.com/studio");
  });

  it("knows the app host", () => {
    expect(isAppHost("app.stacksgpt.com")).toBe(true);
    expect(isAppHost("stacksgpt.com")).toBe(false);
  });

  it("is used by every Studio page and component", () => {
    const files = ["app/studio", "components/studio"].flatMap((dir) =>
      (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join(dir, f)),
    );
    const direct = files.filter((f) => !f.endsWith("StudioLink.tsx") && readFileSync(f, "utf8").includes('from "next/link"'));
    expect(direct).toEqual([]);
  });
});
