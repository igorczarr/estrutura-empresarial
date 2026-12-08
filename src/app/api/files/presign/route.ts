import { NextResponse } from "next/server";
import { z } from "zod";
import { withAuthorizedContext } from "@/core/auth/guard";
import { prisma } from "@/core/db/prisma";
import { toHttpErrorResponse } from "@/core/errors/app-error";
import {
  buildOrganizationStorageKey,
  createPresignedDownloadUrl,
  createPresignedUploadUrl,
} from "@/core/infra/storage/r2.adapter";
import { assertFileDownloadAllowed } from "@/core/modules/portal/portal-file-guard";

const PresignUploadSchema = z.object({
  mode: z.literal("upload"),
  entityType: z.enum(["project", "task", "client", "proposal"]),
  entityId: z.string().min(1),
  fileName: z.string().min(1),
  contentType: z.string().min(3),
  sizeBytes: z.number().int().positive().max(50 * 1024 * 1024),
});

const PresignDownloadSchema = z.object({
  mode: z.literal("download"),
  assetId: z.string().min(1),
});

const PresignRequestSchema = z.discriminatedUnion("mode", [
  PresignUploadSchema,
  PresignDownloadSchema,
]);

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const rawBody = await request.json();
    const parsed = PresignRequestSchema.parse(rawBody);

    if (parsed.mode === "upload") {
      const incrementMb = Math.max(1, Math.ceil(parsed.sizeBytes / (1024 * 1024)));
      const result = await withAuthorizedContext(
        {
          module: "dashboard",
          permission: "files:upload",
          quotaCheck: { resource: "storageMb", increment: incrementMb },
        },
        async (ctx) => {
          const storageKey = buildOrganizationStorageKey({
            organizationId: ctx.organizationId,
            entityType: parsed.entityType,
            entityId: parsed.entityId,
            fileName: parsed.fileName,
          });
          const uploadUrl = await createPresignedUploadUrl({
            storageKey,
            contentType: parsed.contentType,
          });
          return { uploadUrl, storageKey };
        },
        async (organizationId) => {
          const agg = await prisma.fileAsset.aggregate({
            where: { organizationId },
            _sum: { sizeBytes: true },
          });
          const totalBytes = Number(agg._sum.sizeBytes ?? 0n);
          return Math.ceil(totalBytes / (1024 * 1024));
        },
      );
      return NextResponse.json(result);
    }

    const result = await withAuthorizedContext(
      { module: "dashboard", permission: "files:read" },
      async (ctx) => {
        const asset = await prisma.fileAsset.findFirst({
          where: { id: parsed.assetId, organizationId: ctx.organizationId },
        });
        if (!asset) {
          return null;
        }
        await assertFileDownloadAllowed(ctx, asset);
        const downloadUrl = await createPresignedDownloadUrl({
          storageKey: asset.storageKey,
          organizationId: ctx.organizationId,
        });
        return { downloadUrl, fileName: asset.fileName };
      },
    );

    if (!result) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Arquivo nao encontrado." } },
        { status: 404 },
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    const mapped = toHttpErrorResponse(error);
    return NextResponse.json(mapped.body, { status: mapped.status });
  }
}
