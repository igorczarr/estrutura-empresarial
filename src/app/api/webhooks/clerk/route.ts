import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { clientManifest } from "@/client";
import { processClerkWebhookEvent, type ClerkWebhookEvent } from "@/core/auth/clerk-sync";
import { getServerEnv } from "@/core/config/env";
import { prisma } from "@/core/db/prisma";
import { captureCoreException, logger } from "@/core/infra/telemetry/logger";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const env = getServerEnv();
    const svixId = request.headers.get("svix-id");
    const svixTimestamp = request.headers.get("svix-timestamp");
    const svixSignature = request.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json(
        { error: "Cabecalhos Svix obrigatorios ausentes." },
        { status: 400 },
      );
    }

    const rawBody = await request.text();
    const wh = new Webhook(env.CLERK_WEBHOOK_SIGNING_SECRET);
    const verified = wh.verify(rawBody, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as ClerkWebhookEvent;

    const result = await processClerkWebhookEvent(
      prisma,
      verified,
      clientManifest.brand.clientSlug,
    );
    logger.info("clerk_webhook_processed", result);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    captureCoreException(error, { route: "/api/webhooks/clerk" });
    return NextResponse.json(
      { error: "Falha ao validar ou processar webhook do Clerk." },
      { status: 400 },
    );
  }
}
