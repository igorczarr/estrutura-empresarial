import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { updateForm } from "@/core/modules/forms/forms.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await withAuthorizedContext(
      { module: "forms", permission: "forms:write" },
      async (ctx) => updateForm(ctx, id, body),
    );
    return jsonOk({ form: updated });
  } catch (error) {
    return handleRouteError(error, "/api/forms/[id]");
  }
}
