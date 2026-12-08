import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createExpense } from "@/core/modules/finance/finance.service";

export async function GET(): Promise<NextResponse> {
  try {
    const expenses = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:read" },
      async (ctx) =>
        prisma.payableExpense.findMany({
          where: { organizationId: ctx.organizationId },
          orderBy: { dueDate: "asc" },
          include: { category: { select: { id: true, name: true } } },
        }),
    );
    return jsonOk({ expenses });
  } catch (error) {
    return handleRouteError(error, "/api/finance/expenses");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const expense = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:write" },
      async (ctx) => createExpense(ctx, body),
    );
    return jsonOk({ expense }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/finance/expenses");
  }
}
