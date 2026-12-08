import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  createProposal,
  listProposals,
} from "@/core/modules/crm/proposals.service";

export async function GET(): Promise<NextResponse> {
  try {
    const proposals = await withAuthorizedContext(
      { module: "crm_full", permission: "crm:read" },
      async (ctx) => listProposals(ctx.organizationId),
    );
    return jsonOk({ proposals });
  } catch (error) {
    return handleRouteError(error, "/api/crm/proposals");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const proposal = await withAuthorizedContext(
      { module: "crm_full", permission: "crm:write" },
      async (ctx) => createProposal(ctx, body),
    );
    return jsonOk({ proposal }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/proposals");
  }
}
