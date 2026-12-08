import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { decidePortalProjectApproval } from "@/core/modules/portal/portal.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const project = await withAuthorizedContext(
      { module: "client_portal", permission: "portal:write" },
      async (ctx) => decidePortalProjectApproval(ctx, id, body),
    );
    return jsonOk({ project });
  } catch (error) {
    return handleRouteError(error, "/api/portal/projects/[id]/approval");
  }
}
