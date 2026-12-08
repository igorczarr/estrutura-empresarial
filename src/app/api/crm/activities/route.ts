import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createCrmActivity } from "@/core/modules/crm/crm.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const activity = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:write" },
      async (ctx) => createCrmActivity(ctx, body),
    );
    return jsonOk({ activity }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/activities");
  }
}
