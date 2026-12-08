import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createLead } from "@/core/modules/crm/crm.service";

export async function GET(): Promise<NextResponse> {
  try {
    const leads = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:read" },
      async (ctx) =>
        prisma.lead.findMany({
          where: { organizationId: ctx.organizationId },
          orderBy: { createdAt: "desc" },
          include: { convertedClient: { select: { id: true, name: true } } },
        }),
    );
    return jsonOk({ leads });
  } catch (error) {
    return handleRouteError(error, "/api/crm/leads");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const lead = await withAuthorizedContext(
      { module: "crm_basic", permission: "crm:write" },
      async (ctx) => createLead(ctx, body),
    );
    return jsonOk({ lead }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/leads");
  }
}
