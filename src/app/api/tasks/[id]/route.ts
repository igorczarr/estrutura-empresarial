import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { deleteTask, updateTask } from "@/core/modules/operations/tasks.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const task = await withAuthorizedContext(
      { module: "tasks_basic", permission: "tasks:write" },
      async (ctx) => updateTask(ctx, id, body),
    );
    return jsonOk({ task });
  } catch (error) {
    return handleRouteError(error, "/api/tasks/[id]");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "tasks_basic", permission: "tasks:write" },
      async (ctx) => deleteTask(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/tasks/[id]");
  }
}
