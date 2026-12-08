import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  deletePipelineStage,
  updatePipelineStage,
} from "@/core/modules/settings/settings.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const stage = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => updatePipelineStage(ctx, id, body),
    );
    return jsonOk({ stage });
  } catch (error) {
    return handleRouteError(error, "/api/settings/stages/[id]");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => deletePipelineStage(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/settings/stages/[id]");
  }
}
