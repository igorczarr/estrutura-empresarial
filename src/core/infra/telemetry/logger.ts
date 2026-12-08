import * as Sentry from "@sentry/nextjs";
import { clientManifest } from "@/client";

const REDACTED_KEY_PATTERN =
  /token|secret|password|authorization|cookie|apikey|api_key|key/i;

function sanitizeObject(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(sanitizeObject);
  if (typeof value !== "object") return value;

  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (REDACTED_KEY_PATTERN.test(k)) {
      result[k] = "[REDACTED]";
    } else {
      result[k] = sanitizeObject(v);
    }
  }
  return result;
}

function log(
  level: "info" | "warn" | "error",
  event: string,
  meta?: Record<string, unknown>,
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    event,
    clientSlug: clientManifest.brand.clientSlug,
    plan: clientManifest.plan.plan,
    ...(meta ? { meta: sanitizeObject(meta) } : {}),
  };
  const serialized = JSON.stringify(entry);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else {
    console.info(serialized);
  }
}

export const logger = {
  info: (event: string, meta?: Record<string, unknown>) => log("info", event, meta),
  warn: (event: string, meta?: Record<string, unknown>) => log("warn", event, meta),
  error: (event: string, meta?: Record<string, unknown>) => log("error", event, meta),
};

export function captureCoreException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  const safeContext = context ? (sanitizeObject(context) as Record<string, unknown>) : undefined;
  logger.error("captured_exception", {
    message: error instanceof Error ? error.message : String(error),
    ...safeContext,
  });

  Sentry.withScope((scope) => {
    scope.setTag("clientSlug", clientManifest.brand.clientSlug);
    scope.setTag("plan", clientManifest.plan.plan);
    if (safeContext) {
      scope.setContext("coreContext", safeContext);
    }
    Sentry.captureException(error);
  });
}
