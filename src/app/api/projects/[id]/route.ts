import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  getProjectDetail,
  updateProject,
} from "@/core/modules/operations/projects.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const project = await withAuthorizedContext(
      { module: "projects", permission: "projects:read" },
      async (ctx) => getProjectDetail(ctx, id),
    );
    return jsonOk({ project });
  } catch (error) {
    return handleRouteError(error, "/api/projects/[id]");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const project = await withAuthorizedContext(
      { module: "projects", permission: "projects:write" },
      async (ctx) => updateProject(ctx, id, body),
    );
    return jsonOk({ project });
  } catch (error) {
    return handleRouteError(error, "/api/projects/[id]");
  }
}
