import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  createProject,
  listProjects,
} from "@/core/modules/operations/projects.service";

export async function GET(): Promise<NextResponse> {
  try {
    const projects = await withAuthorizedContext(
      { module: "projects", permission: "projects:read" },
      async (ctx) => listProjects(ctx),
    );
    return jsonOk({ projects });
  } catch (error) {
    return handleRouteError(error, "/api/projects");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const project = await withAuthorizedContext(
      { module: "projects", permission: "projects:write" },
      async (ctx) => createProject(ctx, body),
    );
    return jsonOk({ project }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/projects");
  }
}
