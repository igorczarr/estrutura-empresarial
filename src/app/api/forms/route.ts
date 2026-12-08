import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  countOrganizationForms,
  createForm,
  listForms,
} from "@/core/modules/forms/forms.service";

export async function GET(): Promise<NextResponse> {
  try {
    const data = await withAuthorizedContext(
      { module: "forms", permission: "forms:read" },
      async (ctx) => ({
        forms: await listForms(ctx.organizationId),
        quotaLimit: ctx.quotas.forms,
      }),
    );
    return jsonOk(data);
  } catch (error) {
    return handleRouteError(error, "/api/forms");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const created = await withAuthorizedContext(
      {
        module: "forms",
        permission: "forms:write",
        quotaCheck: { resource: "forms", increment: 1 },
      },
      async (ctx) => createForm(ctx, body),
      countOrganizationForms,
    );
    return jsonOk({ form: created }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/forms");
  }
}
