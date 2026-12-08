import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { handleRouteError, jsonOk } from "@/core/http/json";
import {
  listEntityFiles,
  registerFileAsset,
} from "@/core/modules/operations/collaboration.service";
import { FileEntityTypeSchema } from "@/core/modules/operations/projects.schemas";

const RegisterSizeBodySchema = z.object({
  sizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const url = new URL(request.url);
    const entityType = FileEntityTypeSchema.parse(
      url.searchParams.get("entityType"),
    );
    const entityId = z.string().min(1).parse(url.searchParams.get("entityId"));

    const files = await withAuthorizedContext(
      { module: "dashboard", permission: "files:read" },
      async (ctx) => listEntityFiles(ctx.organizationId, entityType, entityId),
    );
    return jsonOk({ files });
  } catch (error) {
    return handleRouteError(error, "/api/files");
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const { sizeBytes } = RegisterSizeBodySchema.parse(body);
    const incrementMb = Math.max(1, Math.ceil(sizeBytes / (1024 * 1024)));

    const file = await withAuthorizedContext(
      {
        module: "dashboard",
        permission: "files:upload",
        quotaCheck: { resource: "storageMb", increment: incrementMb },
      },
      async (ctx) => registerFileAsset(ctx, body),
      async (organizationId) => {
        const agg = await prisma.fileAsset.aggregate({
          where: { organizationId },
          _sum: { sizeBytes: true },
        });
        const totalBytes = Number(agg._sum.sizeBytes ?? 0n);
        return Math.ceil(totalBytes / (1024 * 1024));
      },
    );

    return jsonOk({ file }, 201);
  } catch (error) {
    return handleRouteError(error, "/api/files");
  }
}
