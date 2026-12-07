import { describe, expect, it } from "vitest";
import { hashIp, ReportSchema } from "@/lib/sites/reports";

describe("site reports", () => {
  const ok = { slug: "smile-park", reason: "misleading", details: "", email: "" };

  it("accepts a plain report", () => {
    expect(ReportSchema.safeParse(ok).success).toBe(true);
  });

  it("rejects an unknown reason, a bad address and a bad email", () => {
    expect(ReportSchema.safeParse({ ...ok, reason: "spam!" }).success).toBe(false);
    expect(ReportSchema.safeParse({ ...ok, slug: "not a slug" }).success).toBe(false);
    expect(ReportSchema.safeParse({ ...ok, email: "nope" }).success).toBe(false);
  });

  it("never keeps the IP address itself", () => {
    const h = hashIp("203.0.113.7");
    expect(h).not.toContain("203");
    expect(h).toHaveLength(32);
    expect(hashIp("203.0.113.7")).toBe(h);
  });
});
