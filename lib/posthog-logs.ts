import "server-only";
import { SeverityNumber, type AnyValueMap } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { after } from "next/server";

/**
 * Log export to PostHog Logs. Only lines written through `logEvent` leave the app:
 * this logger is its own, and the app's console output and other loggers are not
 * attached to it. To export those too, pass their lines through `logEvent`.
 */
type Logger = ReturnType<LoggerProvider["getLogger"]>;

let provider: LoggerProvider | null = null;
let logger: Logger | null = null;
let warned = false;

function getLogger(): Logger | null {
  if (logger) return logger;
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(`${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`);
    }
    return null;
  }
  try {
    // Built from the LoggerProvider itself, not the global logs API, which can stay a no-op.
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "stacksgpt" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host.replace(/\/+$/, "")}/i/v1/logs`,
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            timeoutMillis: 3000,
          }),
        }),
      ],
    });
    logger = provider.getLogger("stacksgpt-posthog");
  } catch {
    provider = null;
    logger = null;
  }
  return logger;
}

/**
 * Emits one purpose-written log line to PostHog Logs. Never throws and never makes the
 * caller wait: the send runs after the response. Attributes must not hold secrets,
 * request bodies or user data.
 */
export function logEvent(body: string, attributes: AnyValueMap = {}, level: "info" | "warn" | "error" = "info"): void {
  try {
    const log = getLogger();
    if (!log || !provider) return;
    log.emit({
      body,
      severityNumber: level === "error" ? SeverityNumber.ERROR : level === "warn" ? SeverityNumber.WARN : SeverityNumber.INFO,
      severityText: level.toUpperCase(),
      attributes,
    });
    const flush = () => provider?.forceFlush().catch(() => {});
    try {
      after(async () => {
        await flush();
      });
    } catch {
      // Outside a request (a job or cron): send without waiting.
      void flush();
    }
  } catch {
    // Logging must never break the request.
  }
}
