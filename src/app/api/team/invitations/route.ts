import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { inviteTeamMember } from "@/core/modules/team/team.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const invitation = await withAuthorizedContext(
      {
        module: "team",
        permission: "team:manage",
      },
      async (ctx) => inviteTeamMember(ctx, body),
    );
    return jsonOk({ invitation }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/team/invitations");
  }
}
