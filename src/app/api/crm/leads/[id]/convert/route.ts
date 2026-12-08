import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { convertLeadToClient } from "@/core/modules/crm/crm.service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "clients", permission: "clients:write" },
      async (ctx) => convertLeadToClient(ctx, id),
    );
    return jsonOk(result, result.alreadyConverted ? 200 : 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/leads/[id]/convert");
  }
}
