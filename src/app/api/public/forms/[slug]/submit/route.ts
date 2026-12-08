import { NextResponse } from "next/server";
import { z } from "zod";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { submitPublicForm } from "@/core/modules/forms/forms.service";

const PublicSubmitBodySchema = z.object({
  data: z.record(z.unknown()),
  originSource: z.string().trim().max(80).optional(),
  utm: z.record(z.string().max(120)).optional(),
  _website: z.string().optional(),
});

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const current = rateBuckets.get(key);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (current.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }
  current.count += 1;
  return false;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<NextResponse> {
  try {
    const { slug } = await context.params;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    if (isRateLimited(`${ip}:${slug}`)) {
      return NextResponse.json(
        {
          error: {
            code: "QUOTA_EXCEEDED",
            message: "Muitas tentativas em sequencia. Aguarde um minuto.",
          },
        },
        { status: 429 },
      );
    }

    const rawBody = await request.json();
    const parsed = PublicSubmitBodySchema.parse(rawBody);

    // Honeypot anti-spam: responde sucesso silencioso sem persistir
    if (parsed._website && parsed._website.trim().length > 0) {
      return jsonOk({ ok: true, ignored: true }, 200);
    }

    const result = await submitPublicForm(slug, parsed.data, {
      originSource: parsed.originSource,
      utm: parsed.utm,
    });

    return jsonOk({ ok: true, ...result }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/public/forms/[slug]/submit");
  }
}
