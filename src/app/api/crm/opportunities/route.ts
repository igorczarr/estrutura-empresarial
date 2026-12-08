import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createOpportunity } from "@/core/modules/crm/crm.service";

export async function GET(): Promise<NextResponse> {
  try {
    const opportunities = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:read" },
      async (ctx) =>
        prisma.opportunity.findMany({
          where: { organizationId: ctx.organizationId },
          orderBy: { updatedAt: "desc" },
          include: {
            stage: { select: { id: true, name: true, isWon: true, isLost: true } },
            lead: { select: { id: true, name: true, companyName: true } },
            client: { select: { id: true, name: true } },
          },
        }),
    );
    return jsonOk({ opportunities });
  } catch (error) {
    return handleRouteError(error, "/api/crm/opportunities");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const opportunity = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:write" },
      async (ctx) => createOpportunity(ctx, body),
    );
    return jsonOk({ opportunity }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/opportunities");
  }
}
