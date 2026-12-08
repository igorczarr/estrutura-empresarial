import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  createService,
  listServices,
} from "@/core/modules/operations/services.service";

export async function GET(): Promise<NextResponse> {
  try {
    const services = await withAuthorizedContext(
      { module: "services", permission: "services:read" },
      async (ctx) => listServices(ctx.organizationId),
    );
    return jsonOk({ services });
  } catch (error) {
    return handleRouteError(error, "/api/services");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const service = await withAuthorizedContext(
      { module: "services", permission: "services:write" },
      async (ctx) => createService(ctx, body),
    );
    return jsonOk({ service }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/services");
  }
}
