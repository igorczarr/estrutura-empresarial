import { NextResponse } from "next/server";
import { withAuthorizedContext } from "@/core/auth/guard";
import { handleRouteError, jsonOk } from "@/core/http/json";
import { deleteFileAsset } from "@/core/modules/operations/collaboration.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const result = await withAuthorizedContext(
      { module: "dashboard", permission: "files:upload" },
      async (ctx) => deleteFileAsset(ctx, id),
    );
    return jsonOk(result);
  } catch (error) {
    return handleRouteError(error, "/api/files/[id]");
  }
}
