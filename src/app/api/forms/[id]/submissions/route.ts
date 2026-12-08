import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { listFormSubmissions } from "@/core/modules/forms/forms.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const submissions = await withAuthorizedContext(
      { module: "forms", permission: "forms:read" },
      async (ctx) => listFormSubmissions(ctx.organizationId, id),
    );
    return jsonOk({ submissions });
  } catch (error) {
    return handleRouteError(error, "/api/forms/[id]/submissions");
  }
}
