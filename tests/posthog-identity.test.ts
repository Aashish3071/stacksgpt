import { describe, expect, it } from "vitest";
import { browserDistinctId } from "@/lib/posthog-server";

describe("browserDistinctId", () => {
  it("reads the distinct id from PostHog's cookie", () => {
    const raw = encodeURIComponent(JSON.stringify({ distinct_id: "0193abcd-1234", $sesid: [1, "x", 2] }));
    expect(browserDistinctId(raw)).toBe("0193abcd-1234");
  });

  it("ignores a missing, broken or odd cookie", () => {
    expect(browserDistinctId(undefined)).toBeNull();
    expect(browserDistinctId("not json")).toBeNull();
    expect(browserDistinctId(encodeURIComponent(JSON.stringify({ distinct_id: 42 })))).toBeNull();
    expect(browserDistinctId(encodeURIComponent(JSON.stringify({ distinct_id: "x".repeat(300) })))).toBeNull();
  });
});
