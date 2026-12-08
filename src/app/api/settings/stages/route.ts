import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createPipelineStage } from "@/core/modules/settings/settings.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const stage = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => createPipelineStage(ctx, body),
    );
    return jsonOk({ stage }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/settings/stages");
  }
}
