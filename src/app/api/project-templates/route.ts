import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  createProjectTemplate,
  listProjectTemplates,
} from "@/core/modules/operations/project-templates.service";

export async function GET(): Promise<NextResponse> {
  try {
    const templates = await withAuthorizedContext(
      { module: "projects", permission: "projects:read" },
      async (ctx) => listProjectTemplates(ctx.organizationId),
    );
    return jsonOk({ templates });
  } catch (error) {
    return handleRouteError(error, "/api/project-templates");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const template = await withAuthorizedContext(
      { module: "projects", permission: "projects:write" },
      async (ctx) => createProjectTemplate(ctx, body),
    );
    return jsonOk({ template }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/project-templates");
  }
}
