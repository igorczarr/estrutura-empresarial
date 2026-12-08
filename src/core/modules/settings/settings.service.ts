import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { recordAuditLog } from "@/core/audit/audit.service";
import type { AuthContext } from "@/core/auth/context";
import { prisma } from "@/core/db/prisma";
import { AppError } from "@/core/errors/app-error";

export const UpdateOrgSettingsSchema = z.object({
  timezone: z.string().trim().min(3).max(64),
  leadNotificationEmails: z.array(z.string().trim().email()).max(10),
});

export const CreateStageSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(2)
    .max(60),
  position: z.coerce.number().int().min(1).max(100),
  isWon: z.boolean().default(false),
  isLost: z.boolean().default(false),
});

export const UpdateStageSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  position: z.coerce.number().int().min(1).max(100).optional(),
  isWon: z.boolean().optional(),
  isLost: z.boolean().optional(),
});

export const CreateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .min(2)
    .max(60),
  type: z.enum(["INCOME", "EXPENSE"]),
});

export async function getSettingsOverview(organizationId: string) {
  const [settings, stages, categories] = await Promise.all([
    prisma.organizationSettings.findUnique({ where: { organizationId } }),
    prisma.pipelineStage.findMany({
      where: { organizationId },
      orderBy: { position: "asc" },
      include: { _count: { select: { opportunities: true } } },
    }),
    prisma.financialCategory.findMany({
      where: { organizationId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
  ]);

  const rawMeta =
    settings?.metadataJson && typeof settings.metadataJson === "object"
      ? (settings.metadataJson as Record<string, unknown>)
      : {};
  const leadNotificationEmails = Array.isArray(rawMeta.leadNotificationEmails)
    ? rawMeta.leadNotificationEmails.filter(
        (v): v is string => typeof v === "string",
      )
    : [];

  return {
    timezone: settings?.timezone ?? "America/Sao_Paulo",
    leadNotificationEmails,
    stages,
    categories,
  };
}

export async function updateOrganizationSettings(
  ctx: AuthContext,
  rawInput: unknown,
) {
  const input = UpdateOrgSettingsSchema.parse(rawInput);
  const current = await prisma.organizationSettings.findUnique({
    where: { organizationId: ctx.organizationId },
  });
  const baseMeta =
    current?.metadataJson && typeof current.metadataJson === "object"
      ? (current.metadataJson as Record<string, unknown>)
      : {};

  const nextMeta = {
    ...baseMeta,
    leadNotificationEmails: Array.from(new Set(input.leadNotificationEmails)),
  };

  return prisma.$transaction(async (tx) => {
    const saved = await tx.organizationSettings.upsert({
      where: { organizationId: ctx.organizationId },
      update: {
        timezone: input.timezone,
        metadataJson: nextMeta as Prisma.InputJsonValue,
      },
      create: {
        organizationId: ctx.organizationId,
        timezone: input.timezone,
        currency: "BRL",
        metadataJson: nextMeta as Prisma.InputJsonValue,
      },
    });
    await recordAuditLog(tx, {
      organizationId: ctx.organizationId,
      actorUserId: ctx.userId,
      action: "settings.updated",
      entityType: "OrganizationSettings",
      entityId: saved.id,
      after: {
        timezone: saved.timezone,
        leadNotificationEmails: nextMeta.leadNotificationEmails,
      },
    });
    return saved;
  });
}

export async function createPipelineStage(ctx: AuthContext, rawInput: unknown) {
  const input = CreateStageSchema.parse(rawInput);
  if (input.isWon && input.isLost) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Um estagio nao pode ser Ganho e Perdido simultaneamente.",
    );
  }
  const existing = await prisma.pipelineStage.findUnique({
    where: {
      organizationId_slug: {
        organizationId: ctx.organizationId,
        slug: input.slug,
      },
    },
  });
  if (existing) {
    throw new AppError("CONFLICT", `Ja existe estagio com slug '${input.slug}'.`);
  }
  return prisma.pipelineStage.create({
    data: {
      organizationId: ctx.organizationId,
      name: input.name,
      slug: input.slug,
      position: input.position,
      isWon: input.isWon,
      isLost: input.isLost,
    },
  });
}

export async function updatePipelineStage(
  ctx: AuthContext,
  stageId: string,
  rawInput: unknown,
) {
  const input = UpdateStageSchema.parse(rawInput);
  const existing = await prisma.pipelineStage.findFirst({
    where: { id: stageId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Estagio do funil nao encontrado.");
  }
  const nextWon = input.isWon ?? existing.isWon;
  const nextLost = input.isLost ?? existing.isLost;
  if (nextWon && nextLost) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Um estagio nao pode ser Ganho e Perdido simultaneamente.",
    );
  }
  return prisma.pipelineStage.update({
    where: { id: existing.id, organizationId: ctx.organizationId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
      ...(input.isWon !== undefined ? { isWon: input.isWon } : {}),
      ...(input.isLost !== undefined ? { isLost: input.isLost } : {}),
    },
  });
}

export async function deletePipelineStage(ctx: AuthContext, stageId: string) {
  const existing = await prisma.pipelineStage.findFirst({
    where: { id: stageId, organizationId: ctx.organizationId },
    include: { _count: { select: { opportunities: true } } },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Estagio do funil nao encontrado.");
  }
  if (existing._count.opportunities > 0) {
    throw new AppError(
      "CONFLICT",
      "Mova as oportunidades deste estagio antes de exclui-lo.",
    );
  }
  await prisma.pipelineStage.delete({
    where: { id: existing.id, organizationId: ctx.organizationId },
  });
  return { deletedId: existing.id };
}

export async function createFinancialCategory(
  ctx: AuthContext,
  rawInput: unknown,
) {
  const input = CreateCategorySchema.parse(rawInput);
  const existing = await prisma.financialCategory.findUnique({
    where: {
      organizationId_slug: {
        organizationId: ctx.organizationId,
        slug: input.slug,
      },
    },
  });
  if (existing) {
    throw new AppError(
      "CONFLICT",
      `Ja existe categoria com slug '${input.slug}'.`,
    );
  }
  return prisma.financialCategory.create({
    data: {
      organizationId: ctx.organizationId,
      name: input.name,
      slug: input.slug,
      type: input.type,
    },
  });
}

export async function deleteFinancialCategory(
  ctx: AuthContext,
  categoryId: string,
) {
  const existing = await prisma.financialCategory.findFirst({
    where: { id: categoryId, organizationId: ctx.organizationId },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Categoria financeira nao encontrada.");
  }
  await prisma.financialCategory.delete({
    where: { id: existing.id, organizationId: ctx.organizationId },
  });
  return { deletedId: existing.id };
}
