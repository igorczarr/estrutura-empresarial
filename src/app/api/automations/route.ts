import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  createAutomationRule,
  listAutomationsOverview,
} from "@/core/modules/automations/automations.service";

export async function GET(): Promise<NextResponse> {
  try {
    const overview = await withAuthorizedContext(
      { module: "automations", permission: "automations:manage" },
      async (ctx) =>
        listAutomationsOverview(
          ctx.organizationId,
          ctx.quotas.activeAutomations,
        ),
    );
    return jsonOk(overview);
  } catch (error) {
    return handleRouteError(error, "/api/automations");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const isActive =
      typeof body === "object" &&
      body !== null &&
      "isActive" in body &&
      body.isActive === false
        ? false
        : true;

    const rule = await withAuthorizedContext(
      {
        module: "automations",
        permission: "automations:manage",
        ...(isActive
          ? { quotaCheck: { resource: "activeAutomations" as const, increment: 1 } }
          : {}),
      },
      async (ctx) => createAutomationRule(ctx, body),
      async (organizationId) =>
        prisma.automationRule.count({
          where: { organizationId, isActive: true },
        }),
    );

    return jsonOk({ rule }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/automations");
  }
}
