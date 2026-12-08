import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { toHttpErrorResponse } from "@/core/errors/app-error";
import { captureCoreException } from "@/core/infra/telemetry/logger";

export type SerializedJson<T> = T extends bigint
  ? string
  : T extends Date
    ? string
    : T extends Array<infer U>
      ? Array<SerializedJson<U>>
      : T extends object
        ? { [K in keyof T]: SerializedJson<T[K]> }
        : T;

export function serializeJson<T>(value: T): SerializedJson<T> {
  if (value === null || value === undefined) {
    return value as SerializedJson<T>;
  }
  if (typeof value === "bigint") {
    return value.toString() as SerializedJson<T>;
  }
  if (value instanceof Date) {
    return value.toISOString() as SerializedJson<T>;
  }
  if (Array.isArray(value)) {
    return value.map((item) => serializeJson(item)) as SerializedJson<T>;
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = serializeJson(v);
      }
    }
    return out as SerializedJson<T>;
  }
  return value as SerializedJson<T>;
}

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(serializeJson(data), { status });
}

export function handleRouteError(error: unknown, route: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Dados de entrada invalidos.",
          details: {
            issues: error.issues.map((issue) => ({
              path: issue.path.join("."),
              message: issue.message,
            })),
          },
        },
      },
      { status: 400 },
    );
  }

  const mapped = toHttpErrorResponse(error);
  if (mapped.status >= 500) {
    captureCoreException(error, { route });
  }
  return NextResponse.json(mapped.body, { status: mapped.status });
}
