import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { revokeTeamInvitation } from "@/core/modules/team/team.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "team", permission: "team:manage" },
      async (ctx) => revokeTeamInvitation(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/team/invitations/[id]");
  }
}
