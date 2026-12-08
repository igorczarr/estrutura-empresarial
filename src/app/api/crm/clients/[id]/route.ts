import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { updateClient } from "@/core/modules/crm/crm.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const client = await withAuthorizedContext(
      { module: "clients", permission: "clients:write" },
      async (ctx) => updateClient(ctx, id, body),
    );
    return jsonOk({ client });
  } catch (error) {
    return handleRouteError(error, "/api/crm/clients/[id]");
  }
}
