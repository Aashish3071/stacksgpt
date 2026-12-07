import { describe, expect, it } from "vitest";
import { buildEnvelope, parseDsn } from "@/lib/monitoring/sentry";

describe("Sentry reporter", () => {
  it("does nothing without a valid DSN", () => {
    expect(parseDsn(undefined)).toBeNull();
    expect(parseDsn("not a url")).toBeNull();
  });

  it("builds the envelope endpoint and auth header from a DSN", () => {
    const dsn = parseDsn("https://abc123@o42.ingest.sentry.io/4505")!;
    expect(dsn.endpoint).toBe("https://o42.ingest.sentry.io/api/4505/envelope/");
    expect(dsn.auth).toContain("sentry_key=abc123");
  });

  it("sends the error, not request details", () => {
    const dsn = parseDsn("https://abc123@o42.ingest.sentry.io/4505")!;
    const [head, item, body] = buildEnvelope(dsn, new Error("Boom"), { platform: "node", url: "/studio" }).split("\n");
    expect(JSON.parse(head).dsn).toContain("abc123");
    expect(JSON.parse(item).type).toBe("event");
    const event = JSON.parse(body);
    expect(event.exception.values[0]).toMatchObject({ type: "Error", value: "Boom" });
    expect(event.request).toEqual({ url: "/studio" });
    expect(event.user).toBeUndefined();
  });
});
