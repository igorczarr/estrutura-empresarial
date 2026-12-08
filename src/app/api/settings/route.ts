import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  getSettingsOverview,
  updateOrganizationSettings,
} from "@/core/modules/settings/settings.service";

export async function GET(): Promise<NextResponse> {
  try {
    const data = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => getSettingsOverview(ctx.organizationId),
    );
    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error, "/api/settings");
  }
}

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const settings = await withAuthorizedContext(
      { module: "dashboard", permission: "settings:manage" },
      async (ctx) => updateOrganizationSettings(ctx, body),
    );
    return jsonOk({ settings });
  } catch (error) {
    return handleRouteError(error, "/api/settings");
  }
}
