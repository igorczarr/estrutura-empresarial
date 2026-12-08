import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { handleInstallmentAction } from "@/core/modules/finance/finance.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const installment = await withAuthorizedContext(
      { module: "finance_basic", permission: "finance:write" },
      async (ctx) => handleInstallmentAction(ctx, id, body),
    );
    return jsonOk({ installment });
  } catch (error) {
    return handleRouteError(error, "/api/finance/installments/[id]");
  }
}
