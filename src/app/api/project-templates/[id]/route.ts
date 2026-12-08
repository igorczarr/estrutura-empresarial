import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  deleteProjectTemplate,
  updateProjectTemplate,
} from "@/core/modules/operations/project-templates.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const template = await withAuthorizedContext(
      { module: "projects", permission: "projects:write" },
      async (ctx) => updateProjectTemplate(ctx, id, body),
    );
    return jsonOk({ template });
  } catch (error) {
    return handleRouteError(error, "/api/project-templates/[id]");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "projects", permission: "projects:write" },
      async (ctx) => deleteProjectTemplate(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/project-templates/[id]");
  }
}
