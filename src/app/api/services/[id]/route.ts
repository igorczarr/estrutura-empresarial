import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { updateService } from "@/core/modules/operations/services.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const service = await withAuthorizedContext(
      { module: "services", permission: "services:write" },
      async (ctx) => updateService(ctx, id, body),
    );
    return jsonOk({ service });
  } catch (error) {
    return handleRouteError(error, "/api/services/[id]");
  }
}
