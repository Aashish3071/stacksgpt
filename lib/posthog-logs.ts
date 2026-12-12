import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { after } from "next/server";

/**
 * PostHog Logs, server side. Only lines written with logInfo / logWarn below
 * are exported: this logger is not attached to console or any other logger.
 * (To send the app's other logs too, route them through `logInfo` / `logWarn`.)
 */
let provider: LoggerProvider | null = null;
let logger: Logger | null = null;
let warned = false;

function getLogger(): Logger | null {
  if (logger) return logger;
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim().replace(/\/+$/, "");
  if (!token || !host) {
    if (!warned && process.env.NODE_ENV !== "production") {
      warned = true;
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`,
      );
    }
    return null;
  }
  provider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "stacksgpt" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host}/i/v1/logs`,
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          timeoutMillis: 2000,
        }),
      }),
    ],
  });
  // From the provider built here, not the global `logs` API, which can stay a no-op.
  logger = provider.getLogger("stacksgpt-posthog");
  return logger;
}

function emit(severity: SeverityNumber, severityText: string, body: string, attributes: Record<string, string | number | boolean>) {
  try {
    const l = getLogger();
    if (!l || !provider) return;
    l.emit({ body, severityNumber: severity, severityText, attributes });
    // Send after the response, so a slow PostHog host never holds up the request.
    const p = provider;
    after(() => p.forceFlush().catch(() => {}));
  } catch {
    // Logging must never break the request.
  }
}

export function logInfo(body: string, attributes: Record<string, string | number | boolean> = {}) {
  emit(SeverityNumber.INFO, "INFO", body, attributes);
}

export function logWarn(body: string, attributes: Record<string, string | number | boolean> = {}) {
  emit(SeverityNumber.WARN, "WARN", body, attributes);
}
