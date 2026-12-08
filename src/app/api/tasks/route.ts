import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { createTask, listTasks } from "@/core/modules/operations/tasks.service";

export async function GET(): Promise<NextResponse> {
  try {
    const tasks = await withAuthorizedContext(
      { module: "tasks_basic", permission: "tasks:read_assigned" },
      async (ctx) => listTasks(ctx),
    );
    return jsonOk({ tasks });
  } catch (error) {
    return handleRouteError(error, "/api/tasks");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const task = await withAuthorizedContext(
      { module: "tasks_basic", permission: "tasks:write" },
      async (ctx) => createTask(ctx, body),
    );
    return jsonOk({ task }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/tasks");
  }
}
