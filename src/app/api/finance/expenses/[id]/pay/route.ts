import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { payExpense } from "@/core/modules/finance/finance.service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    const expense = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:write" },
      async (ctx) => payExpense(ctx, id, body),
    );
    return jsonOk({ expense });
  } catch (error) {
    return handleRouteError(error, "/api/finance/expenses/[id]/pay");
  }
}
