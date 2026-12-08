import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createFinancialCategory } from "@/core/modules/settings/settings.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const category = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => createFinancialCategory(ctx, body),
    );
    return jsonOk({ category }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/settings/categories");
  }
}
