import { NextResponse } from "next/server";
import { clientManifest } from "@/client";
import { CORE_VERSION } from "@/core/config/env";
import { resolveActivePlan } from "@/core/config/plans";
import { prisma } from "@/core/db/prisma";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  let database: "ok" | "unavailable" = "unavailable";

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "ok";
  } catch {
    database = "unavailable";
  }

  const plan = resolveActivePlan(
    clientManifest.plan,
    process.env.CLIENT_PLAN_OVERRIDE,
  );

  return NextResponse.json(
    {
      status: database === "ok" ? "ok" : "degraded",
      coreVersion: CORE_VERSION,
      clientSlug: clientManifest.brand.clientSlug,
      plan,
      presetId: clientManifest.presetId,
      database,
      timestamp: new Date().toISOString(),
    },
    { status: database === "ok" ? 200 : 503 },
  );
}
