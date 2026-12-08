import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createContractWithInstallments } from "@/core/modules/finance/finance.service";

export async function GET(): Promise<NextResponse> {
  try {
    const contracts = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:read" },
      async (ctx) =>
        prisma.contract.findMany({
          where: { organizationId: ctx.organizationId },
          orderBy: { createdAt: "desc" },
          include: {
            client: { select: { id: true, name: true } },
            service: { select: { id: true, name: true } },
            _count: { select: { installments: true } },
          },
        }),
    );
    return jsonOk({ contracts });
  } catch (error) {
    return handleRouteError(error, "/api/finance/contracts");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const contract = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:write" },
      async (ctx) => createContractWithInstallments(ctx, body),
    );
    return jsonOk({ contract }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/finance/contracts");
  }
}
