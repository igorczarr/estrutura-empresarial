import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createComment } from "@/core/modules/operations/collaboration.service";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const comment = await withAuthorizedContext(
      { module: "projects", permission: "tasks:write" },
      async (ctx) => createComment(ctx, body),
    );
    return jsonOk({ comment }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/comments");
  }
}
