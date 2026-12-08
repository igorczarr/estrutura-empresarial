import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { updateLead } from "@/core/modules/crm/crm.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const lead = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:write" },
      async (ctx) => updateLead(ctx, id, body),
    );
    return jsonOk({ lead });
  } catch (error) {
    return handleRouteError(error, "/api/crm/leads/[id]");
  }
}
