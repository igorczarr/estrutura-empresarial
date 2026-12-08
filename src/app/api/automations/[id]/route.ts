import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  deleteAutomationRule,
  updateAutomationRule,
} from "@/core/modules/automations/automations.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const rule = await withAuthorizedContext(
      { module: "automations", permission: "automations:manage" },
      async (ctx) => updateAutomationRule(ctx, id, body),
    );
    return jsonOk({ rule });
  } catch (error) {
    return handleRouteError(error, "/api/automations/[id]");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "automations", permission: "automations:manage" },
      async (ctx) => deleteAutomationRule(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/automations/[id]");
  }
}
