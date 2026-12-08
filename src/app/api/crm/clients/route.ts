import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createClient } from "@/core/modules/crm/crm.service";

export async function GET(): Promise<NextResponse> {
  try {
    const clients = await withAuthorizedContext(
      { module: "clients", permission: "clients:read" },
      async (ctx) =>
        prisma.client.findMany({
          where: { organizationId: ctx.organizationId },
          orderBy: { name: "asc" },
          include: {
            _count: { select: { contracts: true, opportunities: true } },
          },
        }),
    );
    return jsonOk({ clients });
  } catch (error) {
    return handleRouteError(error, "/api/crm/clients");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const client = await withAuthorizedContext(
      { module: "clients", permission: "clients:write" },
      async (ctx) => createClient(ctx, body),
    );
    return jsonOk({ client }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/crm/clients");
  }
}
