import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { updateTeamMembership } from "@/core/modules/team/team.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const member = await withAuthorizedContext(
      { module: "team", permission: "team:manage" },
      async (ctx) => updateTeamMembership(ctx, id, body),
    );
    return jsonOk({ member });
  } catch (error) {
    return handleRouteError(error, "/api/team/members/[id]");
  }
}
