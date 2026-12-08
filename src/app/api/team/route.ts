import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { getTeamOverview } from "@/core/modules/team/team.service";

export async function GET(): Promise<NextResponse> {
  try {
    const overview = await withAuthorizedContext(
      { module: "team", permission: "team:read" },
      async (ctx) =>
        getTeamOverview(ctx.organizationId, ctx.clerkOrgId, ctx.quotas.users),
    );
    return jsonOk(overview);
  } catch (error) {
    return handleRouteError(error, "/api/team");
  }
}
