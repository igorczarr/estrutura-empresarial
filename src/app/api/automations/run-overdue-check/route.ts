import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { runOverdueInstallmentsCheckForOrg } from "@/core/modules/automations/automation-runner.service";

export async function POST(): Promise<NextResponse> {
  try {
    const result = await withAuthorizedContext(
      { module: "automations", permission: "automations:manage" },
      async (ctx) => runOverdueInstallmentsCheckForOrg(ctx.organizationId),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/automations/run-overdue-check");
  }
}
