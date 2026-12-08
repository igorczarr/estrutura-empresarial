import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  getProposalById,
  updateProposal,
} from "@/core/modules/crm/proposals.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const proposal = await withAuthorizedContext(
      { module: "crm_full", permission: "crm:read" },
      async (ctx) => getProposalById(ctx.organizationId, id),
    );
    return jsonOk({ proposal });
  } catch (error) {
    return handleRouteError(error, "/api/crm/proposals/[id]");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const result = await withAuthorizedContext(
      { module: "crm_full", permission: "crm:write" },
      async (ctx) => updateProposal(ctx, id, body),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/crm/proposals/[id]");
  }
}
