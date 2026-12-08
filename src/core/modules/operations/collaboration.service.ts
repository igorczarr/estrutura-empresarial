import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";
import {
  CreateCommentSchema,
  RegisterFileAssetSchema,
} from "./projects.schemas";

async function assertEntityBelongsToOrg(
  organizationId: string,
  entityType: "project" | "task" | "client" | "proposal",
  entityId: string,
): Promise<void> {
  if (entityType === "project") {
    const found = await prisma.project.findFirst({
      where: { id: entityId, organizationId },
      select: { id: true },
    });
    if (!found) throw new AppError("NOT_FOUND", "Projeto nao encontrado.");
    return;
  }
  if (entityType === "task") {
    const found = await prisma.task.findFirst({
      where: { id: entityId, organizationId },
      select: { id: true },
    });
    if (!found) throw new AppError("NOT_FOUND", "Tarefa nao encontrada.");
    return;
  }
  if (entityType === "client") {
    const found = await prisma.client.findFirst({
      where: { id: entityId, organizationId },
      select: { id: true },
    });
    if (!found) throw new AppError("NOT_FOUND", "Cliente nao encontrado.");
    return;
  }
  const found = await prisma.proposal.findFirst({
    where: { id: entityId, organizationId },
    select: { id: true },
  });
  if (!found) throw new AppError("NOT_FOUND", "Proposta nao encontrada.");
}

export async function createComment(ctx: AuthContext, rawInput: unknown) {
  const input = CreateCommentSchema.parse(rawInput);

  if (input.projectId) {
    await assertEntityBelongsToOrg(ctx.organizationId, "project", input.projectId);
  }
  if (input.taskId) {
    const task = await prisma.task.findFirst({
      where: { id: input.taskId, organizationId: ctx.organizationId },
      select: { id: true, projectId: true },
    });
    if (!task) throw new AppError("NOT_FOUND", "Tarefa nao encontrada.");
    if (input.projectId && task.projectId && task.projectId !== input.projectId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Tarefa nao pertence ao projeto informado.",
      );
    }
  }

  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        organizationId: ctx.organizationId,
        authorId: ctx.userId,
        projectId: input.projectId ?? null,
        taskId: input.taskId ?? null,
        body: input.body,
        isClientVisible: input.isClientVisible,
      },
      include: { author: { select: { id: true, name: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "comment.created",
      entityType: "Comment",
      entityId: comment.id,
      after: {
        projectId: comment.projectId,
        taskId: comment.taskId,
        isClientVisible: comment.isClientVisible,
      },
    });

    return comment;
  });
}

export async function listEntityFiles(
  organizationId: string,
  entityType: "project" | "task" | "client" | "proposal",
  entityId: string,
) {
  await assertEntityBelongsToOrg(organizationId, entityType, entityId);
  return prisma.fileAsset.findMany({
    where: { organizationId, entityType, entityId },
    orderBy: { createdAt: "desc" },
    include: { uploadedBy: { select: { id: true, name: true } } },
  });
}

export async function registerFileAsset(ctx: AuthContext, rawInput: unknown) {
  const input = RegisterFileAssetSchema.parse(rawInput);
  const expectedPrefix = `org/${ctx.organizationId}/${input.entityType}/${input.entityId}/`;
  if (!input.storageKey.startsWith(expectedPrefix)) {
    throw new AppError(
      "FORBIDDEN",
      "Chave de armazenamento invalida para esta organizacao/entidade.",
    );
  }

  await assertEntityBelongsToOrg(
    ctx.organizationId,
    input.entityType,
    input.entityId,
  );

  return prisma.$transaction(async (tx) => {
    const asset = await tx.fileAsset.create({
      data: {
        organizationId: ctx.organizationId,
        uploadedById: ctx.userId,
        storageKey: input.storageKey,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: BigInt(input.sizeBytes),
        entityType: input.entityType,
        entityId: input.entityId,
        isClientVisible: input.isClientVisible,
      },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });

    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "file.registered",
      entityType: "FileAsset",
      entityId: asset.id,
      after: {
        fileName: asset.fileName,
        entityType: asset.entityType,
        entityId: asset.entityId,
      },
    });

    return asset;
  });
}

export async function deleteFileAsset(ctx: AuthContext, assetId: string) {
  const existing = await prisma.fileAsset.findFirst({
    where: { id: assetId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Arquivo nao encontrado.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.fileAsset.delete({
      where: { id: existing.id, organizationId: ctx.organizationId },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "file.deleted",
      entityType: "FileAsset",
      entityId: existing.id,
    });
  });

  return { deletedId: existing.id };
}
